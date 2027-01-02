"""Run with python3 scripts/test_cursor_checkout_sql.py (no live database)."""

import sqlite3
import unittest
from pathlib import Path


REPORT = Path(__file__).with_name("cursor_checkout.sql").read_text(encoding="utf-8")


class CursorCheckoutReport(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.executescript("""
            CREATE TABLE wallet_orders (
                order_no TEXT PRIMARY KEY, user_id INTEGER, amount_cny REAL,
                created_at TEXT, payment_method TEXT, status TEXT, product TEXT
            );
            CREATE TABLE wechat_intents (
                order_no TEXT PRIMARY KEY, user_id INTEGER, amount_fen INTEGER,
                reference TEXT, environment TEXT
            );
            CREATE TABLE alipay_intents (
                order_no TEXT PRIMARY KEY, user_id INTEGER, amount_fen INTEGER,
                reference TEXT, environment TEXT
            );
        """)

    def order(self, reference, *, channel="wechat", status="paid", fen=100,
              created="2026-12-31T12:00:00+00:00", environment="production",
              wallet_user=1, wallet_amount=None, wallet_method=None, product="points_topup"):
        self.db.execute(
            f"INSERT INTO {channel}_intents VALUES (?, 1, ?, ?, ?)",
            (reference, fen, reference, environment),
        )
        self.db.execute(
            "INSERT INTO wallet_orders VALUES (?, ?, ?, ?, ?, ?, ?)",
            (reference, wallet_user, fen / 100 if wallet_amount is None else wallet_amount,
             created, wallet_method or channel, status, product),
        )

    def report(self):
        self.db.execute("PRAGMA query_only = ON")
        return self.db.execute(REPORT).fetchall()

    def test_sources_and_channels(self):
        self.order("cur_wx_hok_1")
        self.order("cur_ap_hok_2", channel="alipay", fen=500)
        self.order("cur_wx_ai_3")
        self.order("cur_ap_bundle_4", channel="alipay", fen=1000)
        self.order("cur_wx_market_5")
        self.order("cur_ap_abc123_6", channel="alipay")
        self.assertEqual(self.report(), [
            ("2026-12-31", "ai", "wechat", 1, 1, 100.0, 1.0),
            ("2026-12-31", "bundle", "alipay", 1, 1, 100.0, 10.0),
            ("2026-12-31", "hok", "alipay", 1, 1, 100.0, 5.0),
            ("2026-12-31", "hok", "wechat", 1, 1, 100.0, 1.0),
            ("2026-12-31", "legacy", "alipay", 1, 1, 100.0, 1.0),
            ("2026-12-31", "market", "wechat", 1, 1, 100.0, 1.0),
        ])

    def test_china_midnight_by_order_creation(self):
        self.order("cur_wx_ai_a", created="2026-12-31T15:59:59+00:00")
        self.order("cur_wx_ai_b", created="2026-12-31T16:00:00+00:00", status="pending")
        self.assertEqual(self.report(), [
            ("2027-01-01", "ai", "wechat", 1, 0, 0.0, 0.0),
            ("2026-12-31", "ai", "wechat", 1, 1, 100.0, 1.0),
        ])

    def test_pending_and_refunded_only_count_toward_created(self):
        self.order("cur_ap_ai_a", channel="alipay", fen=500)
        self.order("cur_ap_ai_b", channel="alipay", status="pending")
        self.order("cur_ap_ai_c", channel="alipay", status="refunded", fen=1000)
        self.assertEqual(self.report(), [
            ("2026-12-31", "ai", "alipay", 3, 1, 33.33, 5.0),
        ])

    def test_excludes_sandbox_unrelated_and_mismatched_orders(self):
        self.order("cur_wx_hok_a", environment="sandbox")
        self.order("cur_ap_hok_b", channel="alipay", environment="sandbox")
        self.order("cur_wx_hok_c", wallet_user=2)
        self.order("cur_ap_hok_d", channel="alipay", wallet_amount=1.01)
        self.order("cur_wx_hok_e", wallet_method="alipay")
        self.order("cur_wx_hok_f", product="subscription")
        self.order("cur_ap_market_g", channel="wechat")
        self.order("other_wx_hok_h")
        self.assertEqual(self.report(), [])

    def test_empty_wallet_has_no_conversion_rows(self):
        self.assertEqual(self.report(), [])


if __name__ == "__main__":
    unittest.main()
