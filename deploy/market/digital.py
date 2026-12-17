"""Delivery secrets are never fields of a public listing or chat message."""

import os
import re
import secrets
import time
import unicodedata
from pathlib import Path

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from fastapi import HTTPException

SCHEMA = """
CREATE TABLE IF NOT EXISTS market_terms(
 item INTEGER PRIMARY KEY REFERENCES market_items, revision INTEGER NOT NULL,
 kind TEXT NOT NULL, validity TEXT NOT NULL, support TEXT NOT NULL,
 approved INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS market_secrets(
 item INTEGER PRIMARY KEY REFERENCES market_items, payload BLOB NOT NULL);
CREATE TABLE IF NOT EXISTS market_deliveries(
 order_id INTEGER PRIMARY KEY REFERENCES market_orders, payload BLOB NOT NULL,
 delivered INTEGER NOT NULL, viewed INTEGER);
CREATE TABLE IF NOT EXISTS market_approvals(
 item INTEGER NOT NULL REFERENCES market_items, revision INTEGER NOT NULL, reason TEXT NOT NULL,
 created INTEGER NOT NULL, PRIMARY KEY(item,revision));
"""
AUTO = ("虚拟卡密", "软件授权", "数字资源")
KINDS = (*AUTO, "数字服务", "技术服务")


def key():
    return AESGCM(
        (Path(os.environ["CREDENTIALS_DIRECTORY"]) / "delivery.key").read_bytes()
    )


def seal(value, context):
    iv = secrets.token_bytes(12)
    return iv + key().encrypt(iv, value.encode(), context.encode())


def unseal(blob, context):
    try:
        return key().decrypt(blob[:12], blob[12:], context.encode()).decode()
    except (InvalidTag, OSError, ValueError) as exc:
        raise HTTPException(503, "交付内容校验失败，请联系平台") from exc


def normalized(value):
    return re.sub(r"[\W_]+", "", unicodedata.normalize("NFKC", value).casefold())


def sensitive(row):
    return any(
        x in normalized(row["title"] + row["description"])
        for x in ("代充", "代续", "代开", "代登", "代付")
    )


def safe(value):
    if re.search(
        r"(提供|发送|索取|交出|需要|发我|告诉我|提交|给我).{0,8}(密码|验证码|cookie|会话令牌|登录凭证)",
        normalized(value),
    ):
        raise HTTPException(400, "不得索取账号密码、验证码、Cookie 或会话凭证")
    return value


def terms(c, row):
    info = c.execute("SELECT * FROM market_terms WHERE item=?", (row["id"],)).fetchone()
    return {
        "kind": info["kind"] if info else "实物",
        "revision": info["revision"] if info else 0,
        "validity": info["validity"] if info else "",
        "support": info["support"] if info else "",
        "pending": bool(sensitive(row) and not (info and info["approved"])),
    }


def save(c, i, data, kind, field):
    validity = field(data, "validity", 70) if kind != "实物" else ""
    support = field(data, "support", 200) if kind != "实物" else ""
    safe(validity + " " + support)
    c.execute(
        """INSERT INTO market_terms VALUES(?,1,?,?,?,0)
        ON CONFLICT(item) DO UPDATE SET revision=revision+1,kind=excluded.kind,validity=excluded.validity,
        support=excluded.support,approved=0""",
        (i, kind, validity, support),
    )
    c.execute("DELETE FROM market_secrets WHERE item=?", (i,))
    if kind in AUTO:
        value = field(data, "secret", 2000)
        if kind == "数字资源" and not re.match(r"^https://[^/\s]+/", value):
            raise HTTPException(400, "资源请填写 HTTPS 下载链接")
        if value in data["title"] or value in data["description"]:
            raise HTTPException(400, "请从公开描述中移除交付内容")
        c.execute(
            "INSERT INTO market_secrets VALUES(?,?)", (i, seal(value, "item:" + str(i)))
        )


def deliver(c, oid, i, value=None):
    if value is None:
        secret = c.execute(
            "SELECT payload FROM market_secrets WHERE item=?", (i,)
        ).fetchone()
        if not secret:
            raise HTTPException(409, "请卖家重新补充库存")
        value = unseal(secret[0], "item:" + str(i))
        c.execute("DELETE FROM market_secrets WHERE item=?", (i,))
    c.execute(
        "INSERT INTO market_deliveries VALUES(?,?,?,NULL)",
        (oid, seal(value, "order:" + str(oid)), int(time.time())),
    )


def reveal(c, o, u):
    if u != o["buyer"] or o["status"] not in ("sent", "dispute", "done"):
        raise HTTPException(403, "仅限有效订单的买家查看")
    row = c.execute(
        "SELECT payload FROM market_deliveries WHERE order_id=?", (o["id"],)
    ).fetchone()
    if not row:
        raise HTTPException(404, "暂无数字交付记录")
    c.execute(
        "UPDATE market_deliveries SET viewed=coalesce(viewed,?) WHERE order_id=?",
        (int(time.time()), o["id"]),
    )
    return {"content": unseal(row[0], "order:" + str(o["id"]))}
