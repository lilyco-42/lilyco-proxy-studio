import base64
import hashlib
import io
import os
import secrets
import sqlite3
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import points
from fastapi.testclient import TestClient
from PIL import Image

tmp = tempfile.TemporaryDirectory()
os.environ.update(MARKET_DB=tmp.name + "/test.db", MARKET_MEDIA=tmp.name + "/media")
os.environ["CREDENTIALS_DIRECTORY"] = tmp.name
(Path(tmp.name) / "delivery.key").write_bytes(secrets.token_bytes(32))
import market as m

tokens = [secrets.token_urlsafe(32) for _ in range(4)]


def seed():
    if m.DB != Path(tmp.name, "test.db"):
        raise RuntimeError("Refusing a non-test database")
    with sqlite3.connect(m.DB) as c:
        c.executescript("""CREATE TABLE users(id INTEGER PRIMARY KEY,username TEXT,email TEXT,enabled INTEGER);
        CREATE TABLE resource_sessions(token_hash BLOB,user_id INTEGER,expires_at INTEGER);
        CREATE TABLE auth_failures(bucket TEXT, at INTEGER);
        CREATE TABLE account_credentials(username TEXT,email TEXT,user_id INTEGER);
        CREATE TABLE account_holds(user_id INTEGER PRIMARY KEY);
        CREATE TABLE resource_identities(user_id INTEGER);""")
        points.ensure_schema(c)
        for i in range(1, 4):
            c.execute("INSERT INTO users VALUES(?,?,'',1)", (i, "tester" + str(i)))
            c.execute("INSERT INTO resource_identities VALUES(?)", (i,))
            c.execute(
                "INSERT INTO resource_sessions VALUES(?,?,?)",
                (
                    hashlib.sha256(tokens[i].encode()).digest(),
                    i,
                    int(time.time() + 900),
                ),
            )
        c.commit()
        for i in (2, 3):
            points.adjust_points(c, i, 500, "test")
            points.adjust_points(c, i, 500, "gift", meta={"bonus_credit": 500})


def picture():
    img = io.BytesIO()
    Image.new("RGB", (160, 120), "orange").save(img, "PNG")
    return base64.b64encode(img.getvalue()).decode()


product = {
    "photos": [picture()],
    "title": "旧相机",
    "description": "功能正常",
    "price": 100,
    "category": "数码",
    "quality": "轻微使用",
    "city": "南京",
    "delivery": "面交",
}


def tests():
    seed()
    with TestClient(m.app) as client:

        def api(path, u=1, data=None, status=200):
            headers = {
                "origin": m.SITE,
                "x-lilyco-market": "1",
                "x-market-user": str(u),
                "cookie": "__Host-lilyco_account=" + tokens[u],
            }
            r = client.request(
                "GET" if data is None else "POST",
                "/api/" + path,
                headers=headers,
                json=data,
            )
            assert r.status_code == status, (path, r.status_code, r.text[:110])
            return r.json()

        assert client.post("/api/publish", json=product).status_code == 403
        api("publish", 0, product, 401)
        api("publish", 1, dict(product, price=101), 400)
        api("publish", 1, product)
        api("item/1/fav", 2, {"liked": True})
        assert len(api("home?fav=true", 2)["items"]) == 1
        api("item/1/message", 2, {"buyer": 2, "body": "还在吗"})
        api("chat/1/2", 3, status=403)
        assert api("chat/1/2")[0]["body"] == "还在吗"
        api("item/1/buy", 1, {"price": 100}, 400)

        def race(u):
            return client.post(
                "/api/item/1/buy",
                headers={
                    "origin": m.SITE,
                    "x-lilyco-market": "1",
                    "x-market-user": str(u),
                    "cookie": "__Host-lilyco_account=" + tokens[u],
                },
                json={"price": 100},
            ).status_code

        codes = list(ThreadPoolExecutor(2).map(race, [2, 3]))
        assert sorted(codes) == [200, 409]
        u = 2 + codes.index(200)
        assert api("home", u)["balance"] == 400
        api("order/1/refund", u, {})
        assert api("home", u)["balance"] == 500
        api("item/1/show", 1, {})
        api("item/1/buy", u, {"price": 100})
        api("order/2/send", 1, {"note": "已交付"})
        api("order/2/confirm", 1, {}, 409)
        api("order/2/dispute", u, {"reason": "检查中"})
        api("order/2/confirm", u, {})
        api("order/2/confirm", u, {}, 409)
        api("order/2/refund", 1, {}, 409)
        assert api("home", 1)["balance"] == 80 and api("home", u)["balance"] == 400
        api("publish", 1, dict(product, price=600))
        api("item/2/buy", u, {"price": 600}, 409)
        with m.tx() as c:
            assert c.execute("SELECT sum(amount) FROM market_fees").fetchone()[0] == 20
            assert (
                c.execute(
                    "SELECT bonus_balance FROM points_accounts WHERE user_id=?", (u,)
                ).fetchone()[0]
                == 500
            )
        import review

        api("publish", 1, product)
        api("item/3/buy", u, {"price": 100})
        api("order/3/send", 1, {"note": "测试交付"})
        api("order/3/dispute", u, {"reason": "未收到"})
        review.resolve(3, "refund", "测试退款", 100)
        assert api("home", u)["balance"] == 400
        try:
            review.resolve(3, "done", "重复请求", 100)
            raise AssertionError("double settlement")
        except m.HTTPException as err:
            assert err.status_code == 409
        with m.tx() as c:
            assert c.execute("SELECT count(*) FROM market_reviews").fetchone()[0] == 1
            assert c.execute("SELECT sum(amount) FROM market_fees").fetchone()[0] == 20
        print(
            "PASS authorization, publish, private messages, favorites, concurrent purchase, refund, dispute, 80/20, bonus isolation"
        )


if __name__ == "__main__":
    tests()
