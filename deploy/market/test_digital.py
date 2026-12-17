"""Synthetic accounts only, never opens a production database."""

import hashlib
import secrets
import time
from pathlib import Path

import points
from fastapi.testclient import TestClient

import guard
import test_market as base

m = base.m


def tests():
    import review

    base.seed()
    m.init()
    with m.tx(True) as c:
        c.execute("INSERT INTO account_credentials VALUES('tester2','',2)")
        c.executemany(
            "INSERT INTO auth_failures VALUES('pw-account:tester2',?)",
            [(int(time.time()),)] * 5,
        )
        assert guard.password_alert(c, 2) and not guard.password_alert(c, 3)
        assert guard.step_up(c, None, 2, "test", 5, None)["reauth"]
        c.execute("DELETE FROM auth_failures")
        c.execute("DELETE FROM market_challenges")

    with TestClient(m.app) as client:

        def call(path, u=1, data=None, status=200):
            r = client.request(
                "POST" if data is not None else "GET",
                "/api/" + path,
                headers={
                    "cookie": "__Host-lilyco_account=" + base.tokens[u],
                    "origin": m.SITE,
                    "x-market-user": str(u),
                    "x-lilyco-market": "1",
                },
                json=data,
            )
            assert r.status_code == status, (path, r.status_code)
            return r.json()

        secret = secrets.token_urlsafe(22)
        sku = {
            **base.product,
            "title": "授权码",
            "kind": "软件授权",
            "secret": secret,
            "validity": "30 天",
            "support": "失效可退",
        }
        call("publish", 1, sku)
        for u in (1, 2, 3):
            assert secret not in str(call("home", u))
            assert secret not in str(call("mine", u))
        call("item/1/buy", 2, {"price": 100, "revision": 1})
        assert secret.encode() not in Path(m.DB).read_bytes()
        assert call("mine", 1)["orders"][0]["status"] == "sent"
        call("order/1/confirm", 2, {}, 409)
        call("order/1/reveal", 1, {}, 403)
        call("order/1/reveal", 3, {}, 404)
        assert call("order/1/reveal", 2, {})["content"] == secret
        call("order/1/refund", 1, {})
        call("order/1/reveal", 2, {}, 403)
        call("item/1/show", 1, {}, 409)
        svc = {**sku, "title": "授权代充", "kind": "数字服务", "revision": 1}
        call("item/1/edit", 3, svc, 403)
        call("item/1/edit", 1, svc)
        call("item/1/show", 1, {})
        call("item/1/buy", 2, {"price": 100, "revision": 2}, 409)
        review.approve(1, 2, "模拟授权核实")
        call("item/1/buy", 2, {"price": 100, "revision": 1}, 409)
        call("item/1/buy", 2, {"price": 100, "revision": 2})
        call("order/2/send", 1, {"note": "请提供密码"}, 400)
        call("order/2/send", 1, {"note": "已完成授权"})
        assert call("order/2/reveal", 2, {})["content"] == "已完成授权"
        call("order/2/confirm", 2, {})
        assert call("mine", 1)["wallet"]["income"] == 80
        with m.tx(True) as c:
            points.adjust_points(c, 2, 3000, "test", manage_transaction=False)
            assert not any(guard.record(c).values())
        call("publish", 1, {**sku, "price": 1000})
        args = {"price": 1000, "revision": 1}
        proof = call("item/2/buy", 2, args)["reauth"]
        assert call("home", 2)["balance"] == 3400
        args["proof"] = proof
        call("item/2/buy", 2, args, 403)
        base.tokens[2] = secrets.token_urlsafe(32)
        with m.tx(True) as c:
            c.execute(
                "INSERT INTO resource_sessions VALUES(?,?,?)",
                (
                    hashlib.sha256(base.tokens[2].encode()).digest(),
                    2,
                    int(time.time() + 3600),
                ),
            )
        call("item/2/buy", 2, args)
        assert call("home", 2)["balance"] == 2400
        with m.tx(True) as c:
            assert not c.execute("select count(*) from market_challenges").fetchone()[0]
            assert not any(guard.record(c).values())
            c.execute("UPDATE points_accounts SET balance=balance+1 WHERE user_id=3")
            assert guard.record(c)["ledger"] == 1
        call("publish", 1, base.product)
        call("item/3/buy", 2, {"price": 100}, 503)
        guard.windows.clear()
        for _ in range(12):
            call("item/3/buy", 2, {"price": 100}, 503)
        call("item/3/buy", 2, {"price": 100}, 429)
        print(
            "PASS encrypted delivery, approval, edit, refund, large purchase verification, audit, abuse limits"
        )


if __name__ == "__main__":
    tests()
