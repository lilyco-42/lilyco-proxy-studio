"""Offline funnel fixtures. Run python3 -B scripts/test_cursor_funnel.py."""

import json
import sys
import sqlite3
import unittest
from pathlib import Path


SQL = Path(__file__).with_name("cursor_funnel.sql").read_text(encoding="utf-8")


def reference(n, channel="wx"):
    return f"cur_{channel}_market_00000000-0000-4000-8000-{n:012x}"


class CursorFunnel(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.executescript("""
            CREATE TEMP TABLE cursor_events (visit TEXT, seq INTEGER, stage TEXT, ref TEXT);
            CREATE TABLE wallet_orders (
                order_no TEXT PRIMARY KEY, user_id INTEGER, payment_method TEXT,
                status TEXT, product TEXT, amount_cny REAL
            );
            CREATE TABLE wechat_intents (
                order_no TEXT PRIMARY KEY, user_id INTEGER, reference TEXT,
                environment TEXT, amount_fen INTEGER, UNIQUE(user_id, reference)
            );
            CREATE TABLE alipay_intents (
                order_no TEXT PRIMARY KEY, user_id INTEGER, reference TEXT,
                environment TEXT, amount_fen INTEGER, UNIQUE(user_id, reference)
            );
        """)

    def event(self, visit, seq, stage, ref=None):
        self.db.execute("INSERT INTO cursor_events VALUES (?, ?, ?, ?)", (visit, seq, stage, ref))

    def path(self, visit, ref):
        for seq, stage in enumerate(("store", "preview", "unlock", "topup"), 1):
            self.event(visit, seq, stage)
        self.event(visit, 5, "intent", ref)

    def order(self, ref, *, channel="wechat", user=1, status="paid", fen=100,
              environment="production", method=None, product="points_topup",
              wallet_amount=None, wallet_user=None):
        number = f"{channel}-{user}-{ref}"
        self.db.execute(
            f"INSERT INTO {channel}_intents VALUES (?, ?, ?, ?, ?)",
            (number, user, ref, environment, fen),
        )
        self.db.execute(
            "INSERT INTO wallet_orders VALUES (?, ?, ?, ?, ?, ?)",
            (number, wallet_user or user, method or channel, status, product,
             fen / 100 if wallet_amount is None else wallet_amount),
        )

    def check_report(self, expected):
        self.db.execute("PRAGMA query_only = ON")
        result = self.db.execute(SQL)
        self.assertEqual([c[0] for c in result.description], [
            "store_visits", "preview_visits", "unlock_visits", "topup_visits",
            "intent_visits", "paid_visits", "paid_visit_pct", "paid_cny",
        ])
        self.assertEqual(result.fetchall(), [expected])

    def test_no_store_has_null_rate(self):
        self.path("", reference(1))
        self.path(None, reference(2))
        self.event("orphan", 1, "preview")
        self.check_report((0, 0, 0, 0, 0, 0, None, 0.0))

    def test_strict_sequences_retries_and_order_of_insertion(self):
        self.event("a", 2, "store")
        self.event("a", 2, "preview")  # simultaneous, not later
        self.event("b", 1, "store")
        self.event("b", 2, "unlock")  # out of order
        self.event("b", 3, "preview")
        self.event("b", 4, "topup")
        self.event("c", 1, "store")
        self.event("c", 2, "preview")
        self.event("c", 3, "unlock")
        self.event("d", 4, "intent", reference(1))  # simultaneous with topup
        self.order(reference(1))
        for seq, stage in [(4, "topup"), (1, "store"), (3, "unlock"), (2, "preview")]:
            self.event("d", seq, stage)
        self.event("e", 0, "preview")  # an early event must not invalidate a later retry
        self.path("e", reference(2))
        self.order(reference(2))
        self.check_report((5, 4, 3, 2, 1, 1, 20.0, 1.0))

    def test_repeated_events_multiple_paid_orders_and_channels(self):
        self.path("a", reference(1))
        self.path("a", reference(1))
        self.event("a", 6, "intent", reference(2, "ap"))
        self.path("b", reference(3))
        self.path("c", reference(4))
        self.order(reference(1))
        self.order(reference(2, "ap"), channel="alipay", fen=500)
        self.order(reference(3))  # distinct order with same price
        self.order(reference(4), status="pending")
        self.check_report((3, 3, 3, 3, 3, 2, 66.67, 7.0))

    def test_ambiguous_visits_and_ambiguous_wallet_owners(self):
        self.path("a", reference(1))
        self.path("b", reference(1))
        self.order(reference(1))
        self.path("c", reference(2))
        self.event("orphan", 5, "intent", reference(2))
        self.order(reference(2))
        self.path("d", reference(3))
        self.order(reference(3))
        self.order(reference(3), user=2)
        self.check_report((4, 4, 4, 4, 4, 0, 0.0, 0.0))

    def test_only_valid_market_intents(self):
        for i, ref in enumerate([None, "", "cur_wx_market_", "cur_ap_market_bad",
                                 reference(1)[:-1] + "z", reference(2, "xx"),
                                 reference(3).replace("market", "ai")]):
            self.path(str(i), ref)
        self.check_report((7, 7, 7, 7, 0, 0, 0.0, 0.0))

    def test_only_verified_paid_matches(self):
        cases = [
            dict(status="pending"), dict(status="refunded"), dict(status="closed"),
            dict(environment="sandbox"), dict(wallet_amount=1.01), dict(wallet_user=2),
            dict(product="subscription"), dict(method="alipay"), dict(channel="alipay"),
        ]
        for i, kwargs in enumerate(cases):
            self.path(str(i), reference(i))
            self.order(reference(i), **kwargs)
        self.path("unverified", reference(10))
        self.event("unverified", 6, "paid", reference(10))  # never trust browser payment claims
        self.order(reference(11))  # no matching event
        self.check_report((10, 10, 10, 10, 10, 0, 0.0, 0.0))


def check_browser_fixture():
    """Replay a single isolated Playwright trace. No production DB or network."""
    data = json.load(sys.stdin)
    case = CursorFunnel()
    case.setUp()
    try:
        for seq, step in enumerate(data["events"], 1):
            case.event("fixture", seq, step["stage"], step.get("ref"))
        case.order(data["reference"], channel=data["channel"], fen=data["amount_fen"],
                   status=data["status"])
        case.check_report((1, 1, 1, 1, 1, 1, 100.0, 5.0))
    finally:
        case.doCleanups()


if __name__ == "__main__":
    if sys.argv[1:] == ["--browser-fixture"]:
        check_browser_fixture()
    else:
        unittest.main()
