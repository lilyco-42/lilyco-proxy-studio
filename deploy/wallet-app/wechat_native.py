"""WeChat Pay APIv3 Native payment provider for the Lilyco42 wallet.

The production wallet venv ships PyCryptodome (Crypto); local unit tests use
``cryptography``.  All cryptographic operations are isolated in _crypto so the
provider works with either installed backend.  No merchant secret is read in
mock mode, which lets the full order flow be exercised offline.
"""

import base64
import hashlib
import json
import logging
import os
import re
import secrets
import sys
import time
from pathlib import Path
from urllib.request import Request, urlopen

from fastapi import Header, HTTPException, Request as HttpRequest
from fastapi.responses import PlainTextResponse

from points import adjust_points

MCH_API = "https://api.mch.weixin.qq.com"
NATIVE_PATH = "/v3/pay/transactions/native"
QUERY_PATH = "/v3/pay/transactions/out-trade-no/{order_no}"
NOTIFY = "https://lilyco42.top/wallet-api/api/payments/wechat/notify"
TOPUP_TIERS_FEN = (100, 500, 1000, 2000, 3000, 5000, 8800, 10000, 20000, 30000)
POINTS_PER_CNY = 10
SCHEMA_VERSION = "wechat-v1"
LOGGER = logging.getLogger("lilyco42.wallet.wechat")


# --------------------------------------------------------------------------
# Crypto backend: PyCryptodome (server) or cryptography (local tests).
# --------------------------------------------------------------------------
def _load_private_key(pem: bytes):
    try:  # Production wallet venv
        from Crypto.PublicKey import RSA
        return ("pycrypto", RSA.import_key(pem))
    except ImportError:
        from cryptography.hazmat.primitives.serialization import load_pem_private_key
        return ("cryptography", load_pem_private_key(pem, password=None))


def _sign_sha256_rsa(pem: bytes, message: bytes) -> bytes:
    backend, key = _load_private_key(pem)
    if backend == "pycrypto":
        from Crypto.Signature import pkcs1_15
        from Crypto.Hash import SHA256
        h = SHA256.new(message)
        return pkcs1_15.new(key).sign(h)
    from cryptography.hazmat.primitives.asymmetric import padding
    return key.sign(message, padding.PKCS1v15(), __import__("cryptography").hazmat.primitives.hashes.SHA256())


def _verify_sha256_rsa(public_der: bytes, message: bytes, signature: bytes) -> bool:
    try:  # PyCryptodome: DER SubjectPublicKeyInfo -> RSA key
        from Crypto.PublicKey import RSA
        key = RSA.import_key(public_der)
        from Crypto.Signature import pkcs1_15
        from Crypto.Hash import SHA256
        pkcs1_15.new(key).verify(SHA256.new(message), signature)
        return True
    except ImportError:
        try:  # cryptography accepts DER SubjectPublicKeyInfo
            from cryptography.hazmat.primitives import hashes, serialization
            from cryptography.hazmat.primitives.asymmetric import padding
            key = serialization.load_der_public_key(public_der)
            key.verify(signature, message, padding.PKCS1v15(), hashes.SHA256())
            return True
        except Exception:
            return False
    except Exception:
        return False


def _aes_gcm_decrypt(key: bytes, nonce: bytes, ciphertext: bytes, tag: bytes, aad: bytes) -> bytes:
    try:
        from Crypto.Cipher import AES
        cipher = AES.new(key, AES.MODE_GCM, nonce=nonce)
        cipher.update(aad)
        return cipher.decrypt_and_verify(ciphertext, tag)
    except ImportError:
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM
        return AESGCM(key).decrypt(nonce, ciphertext + tag, aad)


def _b64decode(value: str) -> bytes:
    return base64.b64decode(value)


# --------------------------------------------------------------------------
# Merchant config
# --------------------------------------------------------------------------
def migrate(conn):
    conn.execute("""
      CREATE TABLE IF NOT EXISTS wechat_intents (
        order_no TEXT PRIMARY KEY, user_id INTEGER NOT NULL, reference TEXT NOT NULL,
        product TEXT NOT NULL, amount_fen INTEGER NOT NULL, mch_id TEXT NOT NULL,
        environment TEXT NOT NULL, created_at TEXT NOT NULL, transaction_id TEXT UNIQUE,
        last_check INTEGER NOT NULL DEFAULT 0,
        UNIQUE(user_id, reference));
    """)


def _schema_version(db) -> str:
    try:
        row = db.execute(
            "SELECT version FROM wallet_schema_meta WHERE name='wechat_native'"
        ).fetchone()
        return row["version"] if row else ""
    except Exception:
        return ""


def ensure_schema_store(store):
    """Create the wechat_intents table on the production wallet store."""
    conn = store.db()
    try:
        ensure_schema(conn)
        conn.commit()
    finally:
        conn.close()


def ensure_schema(db):
    version = _schema_version(db)
    if version == SCHEMA_VERSION:
        return
    migrate(db)
    db.execute(
        "CREATE TABLE IF NOT EXISTS wallet_schema_meta(name TEXT PRIMARY KEY, version TEXT NOT NULL)"
    )
    db.execute(
        "INSERT INTO wallet_schema_meta(name,version) VALUES('wechat_native',?) "
        "ON CONFLICT(name) DO UPDATE SET version=excluded.version",
        (SCHEMA_VERSION,),
    )


class WechatNative:
    def __init__(self, store, config_path, *, mock=False):
        self.store = store
        self.config_path = Path(config_path)
        self.mock = bool(mock)

    def config(self):
        if self.mock:
            return {"enabled": True, "environment": "sandbox", "mch_id": "mock", "appid": "wxmock", "mock": True}
        try:
            if os.name != "nt" and self.config_path.stat().st_mode & 0o077:
                return {}
            cfg = json.loads(self.config_path.read_text())
            if not isinstance(cfg, dict) or cfg.get("enabled") is not True:
                return {}
            if cfg.get("environment") not in ("production", "sandbox"):
                return {}
            if not re.fullmatch(r"\d{10,20}", str(cfg.get("mch_id", ""))):
                return {}
            for key in ("appid", "api_v3_key", "certificate_serial_no", "private_key_path",
                        "platform_serial_no", "platform_cert_path"):
                if not isinstance(cfg.get(key), str) or not cfg[key].strip():
                    return {}
            if len(cfg["api_v3_key"].encode()) != 32:
                return {}
            if not all(Path(cfg[key]).is_file() for key in ("private_key_path", "platform_cert_path")):
                return {}
            cfg["mch_id"] = str(cfg["mch_id"])
            return cfg
        except (OSError, ValueError, TypeError):
            return {}

    def availability(self):
        return bool(self.config())

    def catalog(self):
        if not self.config():
            return []
        return [
            {"product": "points_topup", "name": f"{fen // 100} 元 = {fen // 100 * POINTS_PER_CNY} 积分",
             "price_fen": fen, "points_credit": fen // 100 * POINTS_PER_CNY}
            for fen in TOPUP_TIERS_FEN
        ]

    # -- request signing --------------------------------------------------
    def _authorization(self, cfg, method, path, body):
        if self.mock:
            return "WECHATPAY2-SHA256-RSA2048 mock=1"
        timestamp = str(int(time.time()))
        nonce = secrets.token_hex(16)
        message = f"{method}\n{path}\n{timestamp}\n{nonce}\n{body}\n".encode()
        key = Path(cfg["private_key_path"]).read_bytes()
        signature = base64.b64encode(_sign_sha256_rsa(key, message)).decode()
        return (
            'WECHATPAY2-SHA256-RSA2048 '
            f'mchid="{cfg["mch_id"]}",nonce_str="{nonce}",'
            f'signature="{signature}",timestamp="{timestamp}",'
            f'serial_no="{cfg["certificate_serial_no"]}"'
        )

    def _request_headers(self, cfg, method, path, body):
        headers = {
            "Accept": "application/json",
            "Content-Type": "application/json",
            "Authorization": self._authorization(cfg, method, path, body),
            "User-Agent": "lilyco42-wechat-native/1.0",
        }
        serial = str(cfg.get("platform_serial_no", ""))
        if serial.startswith("PUB_KEY_ID_"):
            # 微信支付公钥模式：请求需携带公钥 ID，供应答验签/敏感信息加密使用。
            headers["Wechatpay-Serial"] = serial
        return headers

    def _api(self, cfg, method, path, payload=None):
        if self.mock:
            out_trade_no = (payload or {}).get("out_trade_no", "mock")
            return {"code_url": f"weixin://wxpay/bizpayurl?mock=1&out_trade_no={out_trade_no}"} \
                if path == NATIVE_PATH else {"trade_state": "NOTPAY", "appid": cfg["appid"], "mchid": cfg["mch_id"],
                                                "out_trade_no": path.split("?")[0].split("/")[-1]}
        body = json.dumps(payload, separators=(",", ":"), ensure_ascii=False) if payload is not None else ""
        base = cfg.get("api_base") if cfg.get("environment") == "sandbox" else MCH_API
        if not base or not base.startswith("https://"):
            base = MCH_API
        url = base + path
        headers = self._request_headers(cfg, method, path, body)
        request = Request(url, data=body.encode() if body else None, headers=headers, method=method)
        with urlopen(request, timeout=12) as response:
            raw = response.read(1024 * 1024)
            self._verify_signature(cfg, response.headers, raw)
            result = json.loads(raw)
        if isinstance(result.get("code"), str) and result["code"].upper() != "SUCCESS":
            raise ValueError(f"wechat api error: {result.get('code')} {result.get('message', '')}")
        return result

    # -- order lifecycle --------------------------------------------------
    def owned(self, order_no, user_id):
        conn = self.store.db()
        try:
            row = conn.execute(
                "SELECT * FROM wechat_intents WHERE order_no=? AND user_id=?", (order_no, user_id)
            ).fetchone()
            if not row:
                raise HTTPException(404, "订单不存在")
            return dict(row)
        finally:
            conn.close()

    def create(self, user_id, body):
        cfg = self.config()
        if not cfg:
            raise HTTPException(503, "微信商户尚未配置，暂不支持自动收款")
        if not isinstance(body, dict):
            raise HTTPException(400, "请求体必须是对象")
        product, ref = body.get("product", "points_topup"), body.get("reference", "")
        amount_fen = body.get("amount_fen")
        if product != "points_topup":
            raise HTTPException(400, "请先充值积分，再在商城使用积分兑换商品")
        if type(amount_fen) is not int or amount_fen not in TOPUP_TIERS_FEN:
            raise HTTPException(400, "请选择有效的人民币充值档位")
        if not isinstance(ref, str) or not re.fullmatch(r"[A-Za-z0-9:_-]{8,120}", ref):
            raise HTTPException(400, "充值参考号无效")
        conn = self.store.db()
        try:
            conn.execute("BEGIN IMMEDIATE")
            ensure_schema(conn)
            row = conn.execute(
                "SELECT * FROM wechat_intents WHERE user_id=? AND reference=?", (user_id, ref)
            ).fetchone()
            if row:
                if row["mch_id"] != cfg["mch_id"] or row["environment"] != cfg["environment"]:
                    raise HTTPException(409, "订单所属商户已变更")
                if row["product"] != product or row["amount_fen"] != amount_fen:
                    raise HTTPException(409, "参考号已用于其他充值金额")
            else:
                count = conn.execute(
                    "SELECT COUNT(*) FROM wallet_orders WHERE user_id=? "
                    "AND payment_method='wechat' AND status='pending'", (user_id,)
                ).fetchone()[0]
                if count >= 20:
                    raise HTTPException(429, "待支付订单过多，请核对已有订单")
                number = "WX" + secrets.token_hex(12).upper()
                credit = amount_fen // 100 * POINTS_PER_CNY
                conn.execute(
                    "INSERT INTO wechat_intents(order_no,user_id,reference,product,amount_fen,mch_id,environment,created_at) "
                    "VALUES(?,?,?,?,?,?,?,?)",
                    (number, user_id, ref, product, amount_fen, cfg["mch_id"], cfg["environment"], self.store.now()),
                )
                conn.execute(
                    "INSERT INTO wallet_orders(order_no,user_id,product,amount_usdt,amount_cny,status,created_at,payment_method,points_delta) "
                    "VALUES(?,?,?,0,?,'pending',?,'wechat',?)",
                    (number, user_id, product, amount_fen / 100, self.store.now(), credit),
                )
                row = conn.execute("SELECT * FROM wechat_intents WHERE order_no=?", (number,)).fetchone()
            order = conn.execute(
                "SELECT status FROM wallet_orders WHERE order_no=?", (row["order_no"],)
            ).fetchone()
            if order["status"] != "pending":
                raise HTTPException(409, "订单已付款或已关闭，请查看我的账户")
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()
        try:
            result = self._api(cfg, "POST", NATIVE_PATH, {
                "appid": cfg["appid"], "mchid": cfg["mch_id"],
                "description": f"LYCO 积分充值 {amount_fen // 100 * POINTS_PER_CNY} 积分",
                "out_trade_no": row["order_no"],
                "notify_url": cfg.get("notify_url", NOTIFY),
                "amount": {"total": amount_fen, "currency": "CNY"},
            })
        except Exception:
            raise HTTPException(502, "支付入口暂不可用，可在账户查看待付款订单") from None
        code_url = result.get("code_url", "")
        if not isinstance(code_url, str) or not code_url.startswith("weixin://wxpay/bizpayurl?"):
            raise HTTPException(502, "微信支付二维码无效，请勿付款")
        return {"ok": True, "order_no": row["order_no"], "code_url": code_url,
                "amount_fen": amount_fen, "points_credit": amount_fen // 100 * POINTS_PER_CNY}

    def _verify_signature(self, cfg, headers, raw):
        serial = headers.get("wechatpay-serial")
        timestamp = headers.get("wechatpay-timestamp", "")
        nonce = headers.get("wechatpay-nonce", "")
        signature = headers.get("wechatpay-signature", "")
        if not all([serial, timestamp, nonce, signature]):
            raise ValueError("missing signature headers")
        if abs(int(timestamp) - int(time.time())) > 300:
            raise ValueError("stale notification")
        platform = self._platform_cert(cfg, serial)
        message = f"{timestamp}\n{nonce}\n{raw.decode('utf-8')}\n".encode()
        if not _verify_sha256_rsa(platform, message, _b64decode(signature)):
            raise ValueError("bad signature")

    def verify_notify(self, headers, raw):
        cfg = self.config()
        if not cfg:
            raise ValueError("merchant not configured")
        self._verify_signature(cfg, headers, raw)
        body = json.loads(raw)
        resource = body.get("resource", {})
        if resource.get("algorithm") != "AEAD_AES_256_GCM":
            raise ValueError("unsupported encryption")
        # WeChat APIv3 notifications carry AES-GCM tag appended to ciphertext
        # (no separate "tag" field), unlike some older samples.
        sealed = _b64decode(resource["ciphertext"])
        if len(sealed) <= 16:
            raise ValueError("invalid ciphertext")
        plaintext = _aes_gcm_decrypt(
            cfg["api_v3_key"].encode(), resource["nonce"].encode(),
            sealed[:-16], sealed[-16:],
            resource["associated_data"].encode(),
        )
        return body.get("event_type", ""), json.loads(plaintext)

    def _platform_cert(self, cfg, serial):
        path = Path(cfg.get("platform_cert_path", ""))
        if serial != cfg.get("platform_serial_no") or not path.is_file():
            raise ValueError("unknown platform certificate")
        pem = path.read_bytes()
        try:  # PyCryptodome accepts PEM public keys and certificates
            from Crypto.PublicKey import RSA
            return RSA.import_key(pem).publickey().export_key("DER")
        except ImportError:
            from cryptography.hazmat.primitives import serialization
            from cryptography import x509
            try:
                key = serialization.load_pem_public_key(pem)
            except ValueError:
                try:
                    key = serialization.load_der_public_key(pem)
                except ValueError:
                    key = x509.load_pem_x509_certificate(pem).public_key()
            return key.public_bytes(
                serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo
            )

    def accept(self, event_type, detail):
        if event_type != "TRANSACTION.SUCCESS" or detail.get("trade_state") != "SUCCESS":
            return {"ok": True, "ignored": True}
        order_no = detail.get("out_trade_no", "")
        transaction_id = detail.get("transaction_id", "")
        if not re.fullmatch(r"[A-Z0-9]{12,64}", order_no) or not re.fullmatch(r"\d{10,64}", transaction_id):
            raise ValueError("invalid transaction identity")
        amount = detail.get("amount", {})
        cfg = self.config()
        if not cfg or detail.get("appid") != cfg.get("appid") or detail.get("mchid") != cfg["mch_id"]:
            raise ValueError("merchant identity mismatch")
        if type(amount.get("total")) is not int or amount.get("currency") != "CNY":
            raise ValueError("currency mismatch")
        conn = self.store.db()
        try:
            conn.execute("BEGIN IMMEDIATE")
            ensure_schema(conn)
            intent = conn.execute("SELECT * FROM wechat_intents WHERE order_no=?", (order_no,)).fetchone()
            if not intent:
                raise ValueError("unknown order")
            if intent["environment"] != cfg["environment"] or intent["mch_id"] != detail.get("mchid"):
                raise ValueError("merchant mismatch")
            if amount.get("total") != intent["amount_fen"]:
                raise ValueError("amount mismatch")
            if intent["transaction_id"] and intent["transaction_id"] != transaction_id:
                raise ValueError("transaction mismatch")
            conn.execute("INSERT OR IGNORE INTO wallet_payment_events(provider,event_id,order_no,created_at) "
                         "VALUES('wechat',?,?,?)", (transaction_id, order_no, self.store.now()))
            event = conn.execute("SELECT order_no FROM wallet_payment_events WHERE provider='wechat' AND event_id=?",
                                 (transaction_id,)).fetchone()
            if event["order_no"] != order_no:
                raise ValueError("transaction already used")
            order = conn.execute(
                "SELECT status,points_delta FROM wallet_orders WHERE order_no=? AND user_id=? "
                "AND product=? AND payment_method='wechat'",
                (order_no, intent["user_id"], intent["product"]),
            ).fetchone()
            if not order or order["status"] not in ("pending", "paid"):
                raise ValueError("order unavailable")
            conn.execute("UPDATE wechat_intents SET transaction_id=? WHERE order_no=?", (transaction_id, order_no))
            if order["status"] == "pending":
                credit = order["points_delta"]
                if credit <= 0 or credit * 100 != amount["total"] * POINTS_PER_CNY:
                    raise ValueError("points credit mismatch")
                adjust_points(conn, intent["user_id"], credit, "微信支付充值积分",
                              reference="wechat:topup:" + order_no,
                              meta={"source": "wechat", "order_no": order_no, "paid_credit": credit},
                              manage_transaction=False)
                conn.execute("UPDATE wallet_orders SET status='paid',paid_at=? WHERE order_no=?",
                             (self.store.now(), order_no))
                self.store.audit(conn, "payment.wechat", order_no, "微信核验到账",
                                 {"user_id": intent["user_id"], "amount_fen": amount["total"]}, actor="provider")
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()
        return {"ok": True, "order_no": order_no, "status": "paid"}

    def query(self, intent):
        cfg = self.config()
        if not cfg:
            raise HTTPException(503, "微信商户尚未配置")
        try:
            result = self._api(cfg, "GET", QUERY_PATH.format(order_no=intent["order_no"]) + "?mchid=" + cfg["mch_id"])
            if (result.get("out_trade_no") != intent["order_no"]
                    or result.get("mchid") != intent["mch_id"]
                    or result.get("appid") != cfg["appid"]):
                raise ValueError("query identity mismatch")
            if result.get("trade_state") == "SUCCESS":
                self.accept("TRANSACTION.SUCCESS", result)
            elif result.get("trade_state") in ("CLOSED", "PAYERROR"):
                conn = self.store.db()
                try:
                    conn.execute("UPDATE wallet_orders SET status='closed' WHERE order_no=? AND status='pending'",
                                 (intent["order_no"],))
                    conn.commit()
                finally:
                    conn.close()
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(502, "付款结果暂未确认，请稍后查询，不要重复付款") from None
        conn = self.store.db()
        try:
            row = conn.execute("SELECT status FROM wallet_orders WHERE order_no=?", (intent["order_no"],)).fetchone()
            return {"ok": True, "order_no": intent["order_no"], "status": row["status"]}
        finally:
            conn.close()

    # -- HTTP surface -----------------------------------------------------
    def install(self, app):
        @app.get("/api/payments/wechat")
        def status():
            configured = self.availability()
            return {"ok": True, "configured": configured, "mode": "mock" if self.mock else "production",
                    "products": ["points_topup"] if configured else [], "points_per_cny": POINTS_PER_CNY,
                    "topup_tiers_fen": list(TOPUP_TIERS_FEN) if configured else []}

        @app.post("/api/payments/wechat/intents")
        async def create(req: HttpRequest, authorization: str | None = Header(None)):
            user = self.store.auth(authorization)
            body = await req.json()
            return self.create(user["id"], body)

        @app.post("/api/payments/wechat/orders/{order_no}/check")
        def check(order_no: str, authorization: str | None = Header(None)):
            user = self.store.auth(authorization)
            intent = self.owned(order_no, user["id"])
            conn = self.store.db()
            try:
                conn.execute("BEGIN IMMEDIATE")
                order = conn.execute("SELECT status FROM wallet_orders WHERE order_no=?", (order_no,)).fetchone()
                row = conn.execute("SELECT last_check FROM wechat_intents WHERE order_no=?", (order_no,)).fetchone()
                if order["status"] != "pending" or row["last_check"] > int(time.time()) - 15:
                    conn.commit()
                    return {"ok": True, "order_no": order_no, "status": order["status"]}
                conn.execute("UPDATE wechat_intents SET last_check=? WHERE order_no=?", (int(time.time()), order_no))
                conn.commit()
            finally:
                conn.close()
            return self.query(intent)

        @app.post("/api/payments/wechat/notify")
        async def notify(req: HttpRequest):
            raw = b""
            try:
                async for chunk in req.stream():
                    raw += chunk
                    if len(raw) > 65536:
                        raise ValueError("too large")
                event_type, detail = self.verify_notify(req.headers, raw)
                result = self.accept(event_type, detail)
                LOGGER.info("wechat notify accepted event=%s order=%s status=%s",
                            event_type, detail.get("out_trade_no", ""), result.get("status", "ignored"))
                return {"ok": True, **result}
            except Exception as exc:
                LOGGER.warning("wechat notify rejected serial=%s error=%s: %s",
                               req.headers.get("wechatpay-serial", ""), type(exc).__name__, exc)
                return PlainTextResponse("fail", status_code=400)
