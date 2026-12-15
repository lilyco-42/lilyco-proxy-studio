"""Test signed WeChat callbacks end-to-end (V3 signature + AES-GCM), offline."""
import base64, json, os, sqlite3, sys, tempfile, time, types, unittest
from pathlib import Path

# same stubs as the other test file
if 'fastapi' not in sys.modules:
    f = types.ModuleType('fastapi')
    class HTTPException(Exception):
        def __init__(self, s, d=''):
            super().__init__(d); self.status_code = s; self.detail = d
    f.HTTPException = HTTPException; f.Header = lambda *a, **k: None; f.Request = object
    sys.modules['fastapi'] = f
    r = types.ModuleType('fastapi.responses')
    class PlainTextResponse:
        def __init__(self, t, status_code=200): self.text, self.status_code = t, status_code
    r.PlainTextResponse = PlainTextResponse; sys.modules['fastapi.responses'] = r
if 'points' not in sys.modules:
    p = types.ModuleType('points')
    def adjust_points(db, uid, delta, *_a, **_k):
        db.execute('INSERT OR IGNORE INTO points_accounts(user_id,balance,paid_balance,bonus_balance) VALUES(?,0,0,0)',(uid,))
        db.execute('UPDATE points_accounts SET balance=balance+?, paid_balance=paid_balance+? WHERE user_id=?',(delta,delta if delta>0 else 0,uid))
    p.adjust_points = adjust_points; sys.modules['points'] = p

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wechat_native as wx
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from test_wechat_native import FakeStore, FakeConn


class SignedCallbackTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        d = Path(self.tmp.name)
        self.key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        self.priv = d/'key.pem'; self.priv.write_bytes(self.key.private_bytes(
            serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))
        pub_pem = self.key.public_key().public_bytes(serialization.Encoding.PEM,
                                                      serialization.PublicFormat.SubjectPublicKeyInfo)
        self.cert = d/'cert.pem'; self.cert.write_bytes(pub_pem)
        self.api3 = b'0123456789abcdef0123456789abcdef'
        self.cfg = d/'wechat.json'
        self.cfg.write_text(json.dumps({
            'enabled': True, 'environment': 'production', 'mch_id': '1112214792',
            'appid': 'wxTEST', 'api_v3_key': self.api3.decode(),
            'certificate_serial_no': 'MERCHANT-SERIAL', 'private_key_path': str(self.priv),
            'platform_cert_path': str(self.cert), 'platform_serial_no': 'PLATFORM-SERIAL',
            'notify_url': 'https://lilyco42.top/wallet-api/api/payments/wechat/notify',
        }))
        os.chmod(self.cfg, 0o600)
        self.store = FakeStore()
        self.provider = wx.WechatNative(self.store, self.cfg, mock=False)

    def tearDown(self):
        self.tmp.cleanup()

    def _signed_headers(self, body: bytes):
        ts = str(int(time.time())); nonce = 'nonce1234567890'
        msg = f"{ts}\n{nonce}\n{body.decode()}\n".encode()
        sig = self.key.sign(msg, padding.PKCS1v15(), hashes.SHA256())
        return {'wechatpay-serial': 'PLATFORM-SERIAL', 'wechatpay-timestamp': ts,
                'wechatpay-nonce': nonce, 'wechatpay-signature': base64.b64encode(sig).decode()}

    def _callback(self, order, total=1000, txn='4200001234202612150000000077', mchid='1112214792'):
        detail = {"out_trade_no": order, "transaction_id": txn, "mchid": mchid,
                  "trade_state": "SUCCESS", "amount": {"total": total, "currency": "CNY"}}
        plain = json.dumps(detail, separators=(',', ':')).encode()
        nonce, aad = b'abcdefghijkl', b'transaction'
        sealed = AESGCM(self.api3).encrypt(nonce, plain, aad)
        resource = {"algorithm": "AEAD_AES_256_GCM", "nonce": base64.b64encode(nonce).decode(),
                    "associated_data": aad.decode(), "ciphertext": base64.b64encode(sealed).decode()}
        body = json.dumps({"id": "evt-1", "event_type": "TRANSACTION.SUCCESS", "resource": resource},
                          separators=(',', ':')).encode()
        return body, self._signed_headers(body)

    def _make_order(self, amount_fen, reference):
        """Insert a pending intent directly (non-mock create() would call the real API)."""
        import secrets
        wx.ensure_schema(self.store.db())
        conn = self.store.db()
        order = 'WX' + secrets.token_hex(12).upper()
        conn.execute("INSERT INTO wechat_intents(order_no,user_id,reference,product,amount_fen,mch_id,environment,created_at) "
                     "VALUES(?,?,?,?,?,?,?,?)",
                     (order, 1, reference, 'points_topup', amount_fen, '1112214792', 'production', self.store.now()))
        conn.execute("INSERT INTO wallet_orders(order_no,user_id,product,amount_usdt,amount_cny,status,created_at,payment_method,points_delta) "
                     "VALUES(?,?,?,0,?,'pending',?,'wechat',?)",
                     (order, 1, 'points_topup', amount_fen / 100, self.store.now(), amount_fen // 100 * 10))
        conn.commit(); conn.close()
        return order

    def test_valid_signed_callback_settles(self):
        order = self._make_order(1000, 'signed-ref-001')
        body, headers = self._callback(order)
        event, detail = self.provider.verify_notify(headers, body)
        self.assertEqual(event, 'TRANSACTION.SUCCESS')
        self.provider.accept(event, detail)
        status = self.store._conn.execute('SELECT status FROM wallet_orders WHERE order_no=?', (order,)).fetchone()[0]
        bal = self.store._conn.execute('SELECT balance FROM points_accounts WHERE user_id=1').fetchone()[0]
        self.assertEqual(status, 'paid'); self.assertEqual(bal, 100)

    def test_bad_signature_rejected(self):
        order = self._make_order(500, 'badsig-ref-001')
        body, headers = self._callback(order)
        headers['wechatpay-signature'] = base64.b64encode(b'x'*64).decode()
        with self.assertRaises(ValueError):
            self.provider.verify_notify(headers, body)

    def test_wrong_api3_key_rejected(self):
        order = self._make_order(500, 'badkey-ref-001')
        body, headers = self._callback(order)
        self.cfg.write_text(self.cfg.read_text().replace(self.api3.decode(), 'x'*32))
        with self.assertRaises(Exception):
            self.provider.verify_notify(headers, body)

    def test_public_key_mode_callback_and_request_header(self):
        cfg = dict(self.provider.config())
        cfg['platform_serial_no'] = 'PUB_KEY_ID_0111122147922026121500211840001600'
        # Outgoing requests carry the WeChat Pay public key ID in public-key mode.
        headers = self.provider._request_headers(cfg, 'POST', wx.NATIVE_PATH, '{}')
        self.assertEqual(headers.get('Wechatpay-Serial'), cfg['platform_serial_no'])
        self.assertIn('WECHATPAY2-SHA256-RSA2048', headers['Authorization'])
        # Platform-certificate mode does not add the header.
        cfg['platform_serial_no'] = 'PLATFORM-SERIAL'
        self.assertNotIn('Wechatpay-Serial', self.provider._request_headers(cfg, 'POST', wx.NATIVE_PATH, '{}'))
        # Callback signed with the same public key and serial verifies.
        order = self._make_order(1000, 'pubkey-ref-001')
        self.cfg.write_text(json.dumps({**self.provider.config(),
                                        'platform_serial_no': 'PUB_KEY_ID_0111122147922026121500211840001600'}))
        body, cb_headers = self._callback(order)
        cb_headers['wechatpay-serial'] = 'PUB_KEY_ID_0111122147922026121500211840001600'
        event, detail = self.provider.verify_notify(cb_headers, body)
        self.assertEqual(event, 'TRANSACTION.SUCCESS')
        self.assertEqual(detail['out_trade_no'], order)


if __name__ == '__main__':
    unittest.main(verbosity=2)
