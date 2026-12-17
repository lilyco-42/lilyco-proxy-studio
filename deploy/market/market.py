"""Lilyco secondhand exchange. All order and point changes commit together."""

import base64
import hashlib
import io
import os
import re
import secrets
import sqlite3
import threading
import time
from contextlib import asynccontextmanager, contextmanager
from pathlib import Path

import points
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse
from PIL import Image, ImageOps

import digital
import guard

DB = Path(os.environ["MARKET_DB"]).resolve()
MEDIA = Path(os.environ["MARKET_MEDIA"])
SITE = "https://lilyco42.top"
CATEGORIES = ["数码", "家电", "家居", "服饰", "书籍", "运动", "潮玩", "其他"]
SCHEMA = """
CREATE TABLE IF NOT EXISTS market_items(
 id INTEGER PRIMARY KEY, seller INTEGER NOT NULL REFERENCES users(id),
 title TEXT NOT NULL, description TEXT NOT NULL, category TEXT NOT NULL,
 quality TEXT NOT NULL, city TEXT NOT NULL, delivery TEXT NOT NULL,
 price INTEGER NOT NULL CHECK(price BETWEEN 5 AND 100000 AND price%5=0),
 state TEXT NOT NULL DEFAULT 'live' CHECK(state IN ('live','held','sold','hidden')),
 created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS market_seller ON market_items(seller,id);
CREATE TABLE IF NOT EXISTS market_photos(
 item INTEGER NOT NULL REFERENCES market_items, pos INTEGER NOT NULL,
 filename TEXT UNIQUE NOT NULL, PRIMARY KEY(item,pos));
CREATE TABLE IF NOT EXISTS market_favs(
 item INTEGER REFERENCES market_items, uid INTEGER REFERENCES users(id),
 PRIMARY KEY(item,uid));
CREATE TABLE IF NOT EXISTS market_chat(
 id INTEGER PRIMARY KEY, item INTEGER NOT NULL REFERENCES market_items,
 buyer INTEGER NOT NULL REFERENCES users(id), sender INTEGER NOT NULL REFERENCES users(id),
 body TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS market_thread ON market_chat(item,buyer,id);
CREATE TABLE IF NOT EXISTS market_orders(
 id INTEGER PRIMARY KEY, item INTEGER NOT NULL REFERENCES market_items,
 buyer INTEGER NOT NULL REFERENCES users(id), price INTEGER NOT NULL,
 fee INTEGER NOT NULL CHECK(fee*5=price),
 status TEXT NOT NULL CHECK(status IN ('paid','sent','dispute','done','refund')),
 created INTEGER NOT NULL, updated INTEGER NOT NULL, restore INTEGER NOT NULL,
 reference TEXT UNIQUE NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS market_one ON market_orders(item) WHERE status!='refund';
CREATE TABLE IF NOT EXISTS market_fees(
 order_id INTEGER PRIMARY KEY REFERENCES market_orders,
 amount INTEGER NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS market_reviews(
 id INTEGER PRIMARY KEY, order_id INTEGER UNIQUE NOT NULL REFERENCES market_orders,
 result TEXT NOT NULL CHECK(result IN ('done','refund')), reason TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS market_reports(
 item INTEGER REFERENCES market_items, uid INTEGER REFERENCES users(id),
 reason TEXT NOT NULL,created INTEGER NOT NULL, PRIMARY KEY(item,uid));
"""


def require(ok, msg="请求无效", code=400):
    if not ok:
        raise HTTPException(code, msg)


def field(data, key, maximum, options=None):
    value = data.get(key)
    require(
        isinstance(value, str) and 0 < len(value.strip()) <= maximum,
        "请检查必填项和字数",
    )
    value = value.strip()
    require(not options or value in options)
    return value


def now():
    return int(time.time())


@contextmanager
def tx(write=False):
    c = sqlite3.connect(DB.as_uri() + "?mode=rw", uri=True, timeout=6)
    c.row_factory = sqlite3.Row
    try:
        c.execute("PRAGMA foreign_keys=ON")
        with c:
            c.execute("BEGIN IMMEDIATE" if write else "BEGIN")
            yield c
    except points.PointsError as e:
        raise HTTPException(409, "积分操作失败，请检查余额或联系站点客服") from e
    except sqlite3.OperationalError as e:
        raise HTTPException(503, "集市暂时繁忙，请稍后重试") from e
    finally:
        c.close()


def init():
    MEDIA.mkdir(exist_ok=True, parents=True)
    with tx(True) as c:
        for table in (
            "resource_sessions",
            "resource_identities",
            "points_accounts",
            "points_ledger",
            "account_holds",
        ):
            c.execute("SELECT 1 FROM " + table + " LIMIT 0")
        c.executescript(
            "BEGIN IMMEDIATE;" + SCHEMA + digital.SCHEMA + guard.SCHEMA + "COMMIT;"
        )


@asynccontextmanager
async def lifespan(app):
    init()
    yield


app = FastAPI(lifespan=lifespan, openapi_url=None, docs_url=None, redoc_url=None)


app.middleware("http")(guard.ingress)


def identity(c, req, needed=True):
    if req.method == "POST":
        require(
            req.headers.get("origin") == SITE
            and req.headers.get("x-lilyco-market") == "1",
            "请从集市页面重试",
            403,
        )
    cookies = [
        p.strip().partition("=")[2]
        for line in req.headers.getlist("cookie")
        for p in line.split(";")
        if p.strip().startswith("__Host-lilyco_account=")
    ]
    uid = None
    if len(cookies) == 1 and re.fullmatch(r"[A-Za-z0-9_-]{43}", cookies[0]):
        row = c.execute(
            """SELECT u.id FROM resource_sessions s JOIN users u ON s.user_id=u.id
          JOIN resource_identities i ON u.id=i.user_id
          WHERE token_hash=? AND s.expires_at>? AND u.enabled=1
          AND NOT EXISTS(SELECT 1 FROM account_holds WHERE user_id=u.id)
          AND NOT (u.username='demo' AND u.email='demo@lilyco.dev')""",
            (hashlib.sha256(cookies[0].encode()).digest(), now()),
        ).fetchone()
        if row:
            uid = row[0]
            req.state.session_hex = hashlib.sha256(cookies[0].encode()).hexdigest()
    require(uid or not needed, "请使用 Lilyco 账号登录", 401)
    if req.method == "POST":
        require(
            req.headers.get("x-market-user") == str(uid),
            "登录账号已改变，请刷新后再操作",
            409,
        )
        if not getattr(req.state, "counted", False):
            guard.account(uid, req.url.path)
            req.state.counted = True
    return uid


def balance(c, uid):
    row = c.execute(
        "SELECT paid_balance FROM points_accounts WHERE user_id=?", (uid,)
    ).fetchone()
    return row[0] if row else 0


def item(c, i):
    row = c.execute("SELECT * FROM market_items WHERE id=?", (i,)).fetchone()
    require(row, "物品不存在", 404)
    return row


def card(c, row, uid):
    data = dict(row)
    data.update(digital.terms(c, row))
    data["photos"] = [
        r[0]
        for r in c.execute(
            "SELECT filename FROM market_photos WHERE item=? ORDER BY pos", (row["id"],)
        )
    ]
    data["likes"], data["liked"] = c.execute(
        "SELECT count(*),coalesce(max(uid=?),0) FROM market_favs WHERE item=?",
        (uid, row["id"]),
    ).fetchone()
    return data


@app.get("/api/home")
def home(
    req: Request,
    q: str = "",
    category: str = "",
    city: str = "",
    sort: str = "",
    offset: int = 0,
    fav: bool = False,
):
    require(len(q) <= 80 and len(city) <= 40 and 0 <= offset <= 1000000)
    with tx() as c:
        u = identity(c, req, False)
        order = {"low": "price,id DESC", "high": "price DESC,id DESC"}.get(
            sort, "id DESC"
        )
        rows = c.execute(
            """SELECT * FROM market_items m WHERE state='live'
            AND EXISTS(SELECT 1 FROM users WHERE id=m.seller AND enabled=1)
            AND NOT EXISTS(SELECT 1 FROM account_holds WHERE user_id=m.seller)
            AND (?='' OR category=?) AND instr(lower(city),lower(?))
            AND instr(lower(title||' '||description),lower(?))
            AND (?=0 OR EXISTS(SELECT 1 FROM market_favs WHERE item=m.id AND uid=?))
            ORDER BY """
            + order
            + " LIMIT 25 OFFSET ?",
            (category, category, city, q, int(fav), u, offset),
        ).fetchall()
        return {
            "uid": u,
            "balance": balance(c, u),
            "items": [card(c, r, u) for r in rows[:24]],
            "more": len(rows) > 24,
        }


@app.get("/api/photo/{name}")
def photo(name: str):
    require(
        re.fullmatch(r"[a-f0-9]{32}\.webp", name) and (MEDIA / name).is_file(),
        "图片不存在",
        404,
    )
    return FileResponse(
        MEDIA / name,
        media_type="image/webp",
        headers={"Cache-Control": "public,max-age=86400"},
    )


LIMIT = threading.BoundedSemaphore(2)


def convert(raw):
    require(isinstance(raw, str) and len(raw) <= 1600000, "每张照片请控制在 1 MB 内")
    try:
        with Image.open(
            io.BytesIO(base64.b64decode(raw, validate=True)),
            formats=["JPEG", "PNG", "WEBP"],
        ) as img:
            require(
                img.width * img.height <= 5000000 and min(img.size) >= 80,
                "图片尺寸不合适",
            )
            clean = ImageOps.exif_transpose(img).convert("RGB")
            clean.thumbnail((1300, 1300))
            clean.info.clear()
            buf = io.BytesIO()
            clean.save(buf, "WEBP", quality=83)
            return buf.getvalue()
    except (OSError, ValueError, Image.DecompressionBombError) as e:
        raise HTTPException(400, "照片格式无效") from e


def listing(d):
    price = d.get("price")
    require(
        type(price) == int and 5 <= price <= 100000 and price % 5 == 0,
        "售价需为 5 至 100000 的整数，且为 5 的倍数",
    )
    kind = d.get("kind", "实物")
    require(kind in ("实物", *digital.KINDS), "不支持此类商品")
    title = field(d, "title", 52)
    desc = field(d, "description", 1200)
    digital.safe(title + " " + desc)
    if kind == "实物":
        extra = [
            field(d, "category", 8, CATEGORIES),
            field(d, "quality", 8, ["全新", "几乎全新", "轻微使用", "明显使用"]),
            field(d, "city", 24),
            field(d, "delivery", 8, ["面交", "包邮", "面交或包邮"]),
        ]
    else:
        extra = [
            "虚拟商品" if kind in digital.AUTO else "数字服务",
            kind,
            "线上",
            "自动交付" if kind in digital.AUTO else "人工交付",
        ]
    return price, [title, desc, *extra], kind


@app.post("/api/publish")
def publish(req: Request, d: dict):
    with tx() as c:
        owner = identity(c, req)
    price, fields, kind = listing(d)
    files = d.get("photos")
    require(isinstance(files, list) and 1 <= len(files) <= 5, "请上传 1 至 5 张照片")
    require(LIMIT.acquire(blocking=False), "照片处理繁忙，请稍后重试", 429)
    try:
        encoded = [convert(raw) for raw in files]
    finally:
        LIMIT.release()
    paths = []
    try:
        with tx(True) as c:
            require(identity(c, req) == owner, "请重新登录", 401)
            n = c.execute(
                "SELECT count(*) FROM market_items WHERE seller=? AND created>?",
                (owner, now() - 86400),
            ).fetchone()[0]
            require(n < 10, "每天最多发布 10 件物品", 429)
            i = c.execute(
                """INSERT INTO market_items(seller,title,description,category,quality,city,delivery,price,created)
             VALUES(?,?,?,?,?,?,?,?,?)""",
                (owner, *fields, price, now()),
            ).lastrowid
            digital.save(c, i, d, kind, field)
            for pos, b in enumerate(encoded):
                path = MEDIA / (secrets.token_hex(16) + ".webp")
                with path.open("xb") as f:
                    paths.append(path)
                    f.write(b)
                c.execute(
                    "INSERT INTO market_photos VALUES(?,?,?)", (i, pos, path.name)
                )
            return {"id": i}
    except Exception:
        for p in paths:
            p.unlink(missing_ok=True)
        raise


def wallet_info(c, u):
    row = c.execute(
        "SELECT paid_balance,bonus_balance FROM points_accounts WHERE user_id=?", (u,)
    ).fetchone()
    held = c.execute(
        "SELECT coalesce(sum(price),0) FROM market_orders WHERE buyer=? AND status IN ('paid','sent','dispute')",
        (u,),
    ).fetchone()[0]
    income = c.execute(
        "SELECT coalesce(sum(o.price-o.fee),0) FROM market_orders o JOIN market_items m ON o.item=m.id WHERE m.seller=? AND o.status='done'",
        (u,),
    ).fetchone()[0]
    return {
        "paid": row[0] if row else 0,
        "bonus": row[1] if row else 0,
        "held": held,
        "income": income,
        "security_alert": guard.password_alert(c, u),
        "check": dict(check)
        if (
            check := c.execute(
                "SELECT checked,failed FROM market_checks WHERE singleton=1"
            ).fetchone()
        )
        else None,
    }


@app.get("/api/mine")
def mine(req: Request):
    with tx() as c:
        u = identity(c, req)
        listings = c.execute(
            "SELECT * FROM market_items WHERE seller=? ORDER BY id DESC LIMIT 200", (u,)
        ).fetchall()
        orders = c.execute(
            """SELECT o.id,o.item,o.buyer,o.price,o.fee,o.status,o.created,o.updated,m.seller,m.title,m.delivery,
        EXISTS(SELECT 1 FROM market_deliveries WHERE order_id=o.id) AS delivered FROM market_orders o JOIN market_items m ON m.id=o.item
        WHERE m.seller=? OR o.buyer=? ORDER BY (status IN ('done','refund')),o.updated DESC,o.id DESC LIMIT 200""",
            (u, u),
        )
        chats = c.execute(
            """SELECT h.item,h.buyer,h.body,m.title,m.seller,max(h.id) last FROM market_chat h
            JOIN market_items m ON m.id=h.item WHERE h.buyer=? OR m.seller=? GROUP BY h.item,h.buyer ORDER BY last DESC LIMIT 200""",
            (u, u),
        )
        return {
            "items": [card(c, r, u) for r in listings],
            "wallet": wallet_info(c, u),
            "orders": list(map(dict, orders)),
            "chats": list(map(dict, chats)),
        }


def participant(r, u, b):
    require(b > 0 and b != r["seller"] and u in (b, r["seller"]), "无权查看该会话", 403)


@app.get("/api/chat/{i}/{b}")
def chat(req: Request, i: int, b: int):
    with tx() as c:
        u = identity(c, req)
        participant(item(c, i), u, b)
        return list(
            map(
                dict,
                c.execute(
                    "SELECT sender,body,created FROM market_chat WHERE item=? AND buyer=? ORDER BY id DESC LIMIT 120",
                    (i, b),
                ),
            )
        )[::-1]


def adjust(c, u, amount, reason, reference, restricted=0):
    points.adjust_points(
        c,
        u,
        amount,
        reason,
        reference,
        meta={
            "source": "market",
            "explicit_paid": True,
            "bonus_credit": 0,
            "non_withdrawable_credit": restricted,
        },
        manage_transaction=False,
    )


@app.post("/api/item/{i}/{action}")
def update(req: Request, i: int, action: str, d: dict):
    with tx(True) as c:
        u = identity(c, req)
        r = item(c, i)
        seller = r["seller"]
        terms = digital.terms(c, r)
        if action == "edit":
            require(u == seller, "仅卖家可编辑", 403)
            require(
                r["state"] in ("live", "hidden")
                and terms["revision"] == d.get("revision"),
                "商品状态已改变，请刷新",
                409,
            )
            price, fields, kind = listing(d)
            c.execute(
                "UPDATE market_items SET title=?,description=?,category=?,quality=?,city=?,delivery=?,price=? WHERE id=?",
                (*fields, price, i),
            )
            digital.save(c, i, d, kind, field)
        elif action == "message":
            b = d.get("buyer")
            require(type(b) == int and 0 < b < 2**63)
            participant(r, u, b)
            if u == seller or r["state"] != "live":
                require(
                    c.execute(
                        "SELECT 1 FROM market_chat WHERE item=? AND buyer=? UNION SELECT 1 FROM market_orders WHERE item=? AND buyer=?",
                        (i, b, i, b),
                    ).fetchone(),
                    "会话不存在",
                    404,
                )
            require(
                c.execute(
                    "SELECT count(*) FROM market_chat WHERE sender=? AND created>?",
                    (u, now() - 60),
                ).fetchone()[0]
                < 20,
                "发送太频繁",
                429,
            )
            c.execute(
                "INSERT INTO market_chat(item,buyer,sender,body,created) VALUES(?,?,?,?,?)",
                (i, b, u, digital.safe(field(d, "body", 600)), now()),
            )
        elif action == "report":
            c.execute(
                "INSERT OR REPLACE INTO market_reports VALUES(?,?,?,?)",
                (i, u, field(d, "reason", 300), now()),
            )
        elif action == "fav":
            require(r["state"] == "live", "已下架", 409)
            c.execute(
                "INSERT OR IGNORE INTO market_favs VALUES(?,?)"
                if d.get("liked") is True
                else "DELETE FROM market_favs WHERE item=? AND uid=?",
                (i, u),
            )
        elif action in ("hide", "show"):
            if action == "show" and terms["kind"] in digital.AUTO:
                require(
                    c.execute(
                        "SELECT 1 FROM market_secrets WHERE item=?", (i,)
                    ).fetchone(),
                    "请先编辑商品，补充新的交付内容",
                    409,
                )
            require(seller == u, "仅卖家可操作", 403)
            require(
                r["state"] == ("live" if action == "hide" else "hidden"),
                "当前不可操作",
                409,
            )
            c.execute(
                "UPDATE market_items SET state=? WHERE id=?",
                ("hidden" if action == "hide" else "live", i),
            )
        elif action == "buy":
            require(u != seller, "不能购买自己的物品")
            require(not terms["pending"], "代充类商品等待平台审核", 409)
            require(
                terms["revision"]
                == d.get("revision", 1 if terms["kind"] == "实物" else None),
                "商品内容已更新，请刷新核对",
                409,
            )
            guard.healthy(c, u, seller)
            require(
                r["state"] == "live" and d.get("price") == r["price"],
                "物品已被拍下或价格变化",
                409,
            )
            require(
                c.execute(
                    "SELECT 1 FROM users WHERE id=? AND enabled=1 AND NOT EXISTS(SELECT 1 FROM account_holds WHERE user_id=users.id)",
                    (seller,),
                ).fetchone(),
                "卖家暂不可交易",
                409,
            )
            price = r["price"]
            require(balance(c, u) >= price, "可用实付积分不足，请先充值", 409)
            verify = guard.step_up(
                c,
                req,
                u,
                f"buy:{i}:{seller}:{price}:{terms['revision']}",
                price,
                d.get("proof"),
            )
            if verify:
                return verify
            ref = secrets.token_hex(16)
            restore = min(
                price,
                c.execute(
                    "SELECT non_withdrawable FROM points_accounts WHERE user_id=?", (u,)
                ).fetchone()[0],
            )
            adjust(c, u, -price, "集市拍下 · " + r["title"], "market-buy:" + ref)
            cur = c.execute(
                "INSERT INTO market_orders(item,buyer,price,fee,status,created,updated,restore,reference) VALUES(?,?,?,?,'paid',?,?,?,?)",
                (i, u, price, price // 5, now(), now(), restore, ref),
            )
            oid = cur.lastrowid
            if terms["kind"] in digital.AUTO:
                digital.deliver(c, oid, i)
                c.execute("UPDATE market_orders SET status='sent' WHERE id=?", (oid,))
            c.execute("UPDATE market_items SET state='held' WHERE id=?", (i,))
        else:
            raise HTTPException(404)
        return {"ok": True}


def settle(c, o, result):
    """Caller holds a write transaction and authorizes the terminal transition."""
    require(
        result in ("done", "refund") and o["status"] in ("paid", "sent", "dispute"),
        "不可重复结算",
        409,
    )
    price, ref, oid = o["price"], o["reference"], o["id"]
    if result == "done":
        guard.healthy(c, o["buyer"], o["seller"])
        income = price - o["fee"]
        adjust(
            c,
            o["seller"],
            income,
            "集市售出 · " + o["title"],
            "market-sale:" + ref,
            income,
        )
        c.execute("INSERT INTO market_fees VALUES(?,?,?)", (oid, o["fee"], now()))
    else:
        adjust(
            c,
            o["buyer"],
            price,
            "集市退款 · " + o["title"],
            "market-refund:" + ref,
            o["restore"],
        )
    c.execute(
        "UPDATE market_items SET state=? WHERE id=?",
        ("sold" if result == "done" else "hidden", o["item"]),
    )
    c.execute(
        "UPDATE market_orders SET status=?,updated=? WHERE id=?", (result, now(), oid)
    )


def find_order(c, oid):
    return c.execute(
        "SELECT o.*,m.seller,m.title,m.delivery FROM market_orders o JOIN market_items m ON m.id=o.item WHERE o.id=?",
        (oid,),
    ).fetchone()


@app.post("/api/order/{oid}/{action}")
def order(req: Request, oid: int, action: str, d: dict):
    with tx(True) as c:
        u = identity(c, req)
        o = find_order(c, oid)
        require(o and u in (o["buyer"], o["seller"]), "订单不存在", 404)
        buyer = u == o["buyer"]
        status = o["status"]
        if action == "reveal":
            return digital.reveal(c, o, u)
        if (
            action == "send"
            and not buyer
            and status == "paid"
            and o["delivery"] == "人工交付"
        ):
            digital.deliver(c, oid, o["item"], digital.safe(field(d, "note", 1600)))
            status = "sent"
        elif action == "send" and not buyer and status == "paid":
            status = "sent"
            c.execute(
                "INSERT INTO market_chat(item,buyer,sender,body,created) VALUES(?,?,?,?,?)",
                (
                    o["item"],
                    o["buyer"],
                    u,
                    "交付信息 · " + field(d, "note", 180),
                    now(),
                ),
            )
        elif action == "dispute" and buyer and status == "sent":
            status = "dispute"
            c.execute(
                "INSERT OR REPLACE INTO market_reports VALUES(?,?,?,?)",
                (
                    o["item"],
                    u,
                    "订单 #" + str(oid) + " · " + field(d, "reason", 240),
                    now(),
                ),
            )
        elif action == "confirm" and buyer and status in ("sent", "dispute"):
            if o["delivery"] in ("自动交付", "人工交付"):
                require(
                    c.execute(
                        "SELECT viewed FROM market_deliveries WHERE order_id=? AND viewed IS NOT NULL",
                        (oid,),
                    ).fetchone(),
                    "请先查看并验收交付内容",
                    409,
                )
            status = "done"
        elif action == "refund" and (
            status == "paid" or (not buyer and status in ("sent", "dispute"))
        ):
            status = "refund"
        else:
            raise HTTPException(409, "无权操作或订单状态已更新")
        if status in ("done", "refund"):
            settle(c, o, status)
        else:
            c.execute(
                "UPDATE market_orders SET status=?,updated=? WHERE id=?",
                (status, now(), oid),
            )
        return {"ok": True}
