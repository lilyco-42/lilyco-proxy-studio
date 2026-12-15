"""Offline unit tests for the WeChat Native provider (no merchant keys needed).

Run:  python3 -m unittest discover -s deploy/wallet-app -p 'test_wechat_native.py' -v
"""

import base64
import sqlite3
import sys
import types
import unittest
from pathlib import Path

# --- stub fastapi / points so the provider imports outside the wallet venv ---
if "fastapi" not in sys.modules:
    fastapi = types.ModuleType("fastapi")
    class HTTPException(Exception):
        def __init__(self, status, detail=""):
            super().__init__(detail); self.status_code = status; self.detail = detail
    fastapi.HTTPException = HTTPException
    fastapi.Header = lambda *a, **k: None
    fastapi.Request = object
    sys.modules["fastapi"] = fastapi
    responses = types.ModuleType("fastapi.responses")
    class PlainTextResponse:
        def __init__(self, text, status_code=200):
            self.text, self.status_code = text, status_code
    responses.PlainTextResponse = PlainTextResponse
    sys.modules["fastapi.responses"] = responses
if "points" not in sys.modules:
    points = types.ModuleType("points")
    def adjust_points(db, user_id, delta, _label, reference, meta=None, manage_transaction=False):
        db.execute("INSERT OR IGNORE INTO points_accounts(user_id,balance,paid_balance,bonus_balance) VALUES(?,0,0,0)", (user_id,))
        db.execute("UPDATE points_accounts SET balance=balance+?, paid_balance=paid_balance+? WHERE user_id=?",
                   (delta, delta if delta > 0 else 0, user_id))
    points.adjust_points = adjust_points
    sys.modules["points"] = points

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wechat_native as wx  # noqa: E402


class FakeStore:
    def __init__(self):
        self.db_path = ":memory:"
        self._conn = sqlite3.connect(self.db_path, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._conn.execute("PRAGMA foreign_keys=OFF")
        self._conn.executescript("""
          CREATE TABLE users(id INTEGER PRIMARY KEY, sub_token TEXT);
          INSERT INTO users(id,sub_token) VALUES(1,'tok-1');
          CREATE TABLE wallet_orders(order_no TEXT PRIMARY KEY,user_id INTEGER,product TEXT,
            amount_usdt REAL,amount_cny REAL,status TEXT,created_at TEXT,payment_method TEXT,points_delta INTEGER,paid_at TEXT);
          CREATE TABLE wallet_payment_events(provider TEXT,event_id TEXT,order_no TEXT,created_at TEXT,PRIMARY KEY(provider,event_id));
          CREATE TABLE wallet_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,action TEXT,reference TEXT,created_at TEXT);
          CREATE TABLE points_accounts(user_id INTEGER PRIMARY KEY,balance INTEGER,paid_balance INTEGER,bonus_balance INTEGER);
          CREATE TABLE wallet_schema_meta(name TEXT PRIMARY KEY,version TEXT);
        """)
        self._conn.commit()

    def db(self):
        return FakeConn(self._conn)

    @staticmethod
    def now():
        return "2026-12-15T00:00:00+00:00"

    def auth(self, authorization):
        if authorization != "Bearer tok-1":
            raise wx.HTTPException(401, "bad token")
        return {"id": 1}

    def audit(self, db, action, reference, *_args, **_kwargs):
        db.execute("INSERT INTO wallet_audit(action,reference,created_at) VALUES(?,?,?)",
                   (action, reference, self.now()))


class FakeConn:
    def __init__(self, conn): self.conn = conn
    def execute(self, *a, **k): return self.conn.execute(*a, **k)
    def executescript(self, *a, **k): return self.conn.executescript(*a, **k)
    def commit(self): self.conn.commit()
    def rollback(self): self.conn.rollback()
    def close(self): pass  # shared in-memory DB


class WechatNativeTests(unittest.TestCase):
    def setUp(self):
        self.store = FakeStore()
        self.provider = wx.WechatNative(self.store, "/tmp/nonexistent-wechat.json", mock=True)

    def test_catalog_mock(self):
        cat = self.provider.catalog()
        self.assertEqual(len(cat), len(wx.TOPUP_TIERS_FEN))
        self.assertEqual(cat[0]["price_fen"], 100)
        self.assertEqual(cat[0]["points_credit"], 10)

    def test_create_order_mock(self):
        result = self.provider.create(1, {"product": "points_topup", "amount_fen": 1000, "reference": "test-ref-0001"})
        self.assertTrue(result["ok"])
        self.assertTrue(result["code_url"].startswith("weixin://wxpay/bizpayurl"))
        self.assertEqual(result["points_credit"], 100)
        row = self.store._conn.execute("SELECT status,payment_method,amount_cny FROM wallet_orders WHERE order_no=?",
                                       (result["order_no"],)).fetchone()
        self.assertEqual(tuple(row), ("pending", "wechat", 10.0))

    def test_idempotent_reference(self):
        body = {"product": "points_topup", "amount_fen": 500, "reference": "idem-ref-0001"}
        first = self.provider.create(1, body)["order_no"]
        second = self.provider.create(1, body)["order_no"]
        self.assertEqual(first, second)
        with self.assertRaises(wx.HTTPException):
            self.provider.create(1, {**body, "amount_fen": 1000})

    def test_invalid_amount_and_reference(self):
        with self.assertRaises(wx.HTTPException):
            self.provider.create(1, {"amount_fen": 777, "reference": "good-ref-0001"})
        with self.assertRaises(wx.HTTPException):
            self.provider.create(1, {"amount_fen": 500, "reference": "!!"})

    def test_accept_credits_points_once(self):
        order = self.provider.create(1, {"amount_fen": 1000, "reference": "pay-ref-0001"})["order_no"]
        detail = {"out_trade_no": order, "transaction_id": "4200001234202612150000000001",
                  "mchid": "mock", "trade_state": "SUCCESS",
                  "amount": {"total": 1000, "currency": "CNY"}}
        self.provider.accept("TRANSACTION.SUCCESS", detail)
        bal = self.store._conn.execute("SELECT balance,paid_balance FROM points_accounts WHERE user_id=1").fetchone()
        self.assertEqual(tuple(bal), (100, 100))
        status = self.store._conn.execute("SELECT status FROM wallet_orders WHERE order_no=?", (order,)).fetchone()[0]
        self.assertEqual(status, "paid")
        # duplicate callback must not double-credit
        self.provider.accept("TRANSACTION.SUCCESS", detail)
        bal = self.store._conn.execute("SELECT balance,paid_balance FROM points_accounts WHERE user_id=1").fetchone()
        self.assertEqual(tuple(bal), (100, 100))

    def test_accept_rejects_fraud(self):
        order = self.provider.create(1, {"amount_fen": 1000, "reference": "fraud-ref-001"})["order_no"]
        base = {"out_trade_no": order, "transaction_id": "4200001234202612150000000002",
                "mchid": "mock", "trade_state": "SUCCESS", "amount": {"total": 1000, "currency": "CNY"}}
        for mutate in (
            {"mchid": "ATTACKER1"},
            {"amount": {"total": 1, "currency": "CNY"}},
            {"transaction_id": "42000012342026121500000000XX"},
            {"out_trade_no": "WXFAKE000000000000"},
        ):
            detail = {**base, **mutate}
            with self.assertRaises(ValueError, msg=str(mutate)):
                self.provider.accept("TRANSACTION.SUCCESS", detail)
        bal = self.store._conn.execute("SELECT balance FROM points_accounts WHERE user_id=1").fetchone()
        self.assertIsNone(bal)

    def test_accept_ignores_non_success(self):
        order = self.provider.create(1, {"amount_fen": 500, "reference": "note-ref-0001"})["order_no"]
        result = self.provider.accept("TRANSACTION.NOTPAY", {"trade_state": "NOTPAY", "out_trade_no": order})
        self.assertTrue(result["ignored"])
        status = self.store._conn.execute("SELECT status FROM wallet_orders WHERE order_no=?", (order,)).fetchone()[0]
        self.assertEqual(status, "pending")

    def test_signing_and_verification_roundtrip(self):
        from cryptography.hazmat.primitives import hashes, serialization
        from cryptography.hazmat.primitives.asymmetric import rsa, padding
        key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        pem = key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                                serialization.NoEncryption())
        msg = b"GET\n/v3/pay/x\n1700000000\nnonce\n\n"
        sig = wx._sign_sha256_rsa(pem, msg)
        der = key.public_key().public_bytes(serialization.Encoding.DER,
                                            serialization.PublicFormat.SubjectPublicKeyInfo)
        self.assertTrue(wx._verify_sha256_rsa(der, msg, sig))
        self.assertFalse(wx._verify_sha256_rsa(der, msg + b"x", sig))

    def test_aes_gcm_roundtrip(self):
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM
        key = b"0123456789abcdef0123456789abcdef"
        nonce, aad, plain = b"123456789012", b"transaction", b'{"out_trade_no":"WX1"}'
        sealed = AESGCM(key).encrypt(nonce, plain, aad)
        ct, tag = sealed[:-16], sealed[-16:]
        self.assertEqual(wx._aes_gcm_decrypt(key, nonce, ct, tag, aad), plain)
        with self.assertRaises(Exception):
            wx._aes_gcm_decrypt(key, nonce, ct, tag, b"wrong-aad")

    def test_mock_authorization_header(self):
        cfg = self.provider.config()
        header = self.provider._authorization(cfg, "POST", wx.NATIVE_PATH, "{}")
        self.assertIn("mock=1", header)


if __name__ == "__main__":
    unittest.main(verbosity=2)
