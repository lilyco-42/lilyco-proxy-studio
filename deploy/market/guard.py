"""Risk checks shared by the marketplace API and the reconciliation timer."""

import hashlib
import json
import os
import secrets
import sqlite3
import time
from collections import OrderedDict, deque
from pathlib import Path
from threading import Lock

from fastapi import HTTPException
from fastapi.responses import JSONResponse

SCHEMA = """
CREATE TABLE IF NOT EXISTS market_challenges(
 digest BLOB PRIMARY KEY, uid INTEGER NOT NULL, context TEXT NOT NULL,
 previous TEXT NOT NULL, deadline INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS market_challenge_user ON market_challenges(uid,deadline);
CREATE TABLE IF NOT EXISTS market_checks(
 singleton INTEGER PRIMARY KEY CHECK(singleton=1), checked INTEGER NOT NULL,
 failed INTEGER NOT NULL, details TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS market_buyer_time ON market_orders(buyer,created);
CREATE INDEX IF NOT EXISTS market_sender_time ON market_chat(sender,created);
"""
STEP_UP = 1000
DAILY = 3000
windows = OrderedDict()
lock = Lock()


def throttle(key, limit, seconds=60):
    now = time.monotonic()
    with lock:
        events = windows.setdefault(key, deque())
        windows.move_to_end(key)
        if len(windows) > 16384:
            windows.popitem(last=False)
        while events and events[0] <= now - seconds:
            events.popleft()
        if len(events) >= limit:
            raise HTTPException(
                429,
                "操作频繁，请稍后再试",
                headers={
                    "Retry-After": str(max(1, int(seconds + events[0] - now) + 1))
                },
            )
        events.append(now)


async def ingress(req, call_next):
    write = req.method == "POST"
    if write or not req.url.path.startswith("/api/photo/"):
        # Caddy always replaces this header. Never trust a browser-supplied XFF.
        peer = req.headers.get("x-market-peer") or "local"
        try:
            throttle(("ip", write, peer), 100 if write else 360)
        except HTTPException as e:
            return JSONResponse(
                {"detail": e.detail}, status_code=e.status_code, headers=e.headers
            )
    if write:
        size = req.headers.get("content-length", "")
        if (
            not size.isdecimal()
            or len(size) > 9
            or int(size) > (9000000 if req.url.path == "/api/publish" else 32768)
        ):
            return JSONResponse({"detail": "请求大小无效"}, status_code=413)
    return await call_next(req)


def account(uid, path):
    throttle(("account", uid), 60)
    end = path.rsplit("/", 1)[-1]
    if end in ("buy", "confirm", "refund", "send", "reveal", "publish", "edit"):
        throttle((end, uid), 12 if end != "reveal" else 20)


def healthy(c, *users):
    flag = c.execute("SELECT failed FROM market_checks WHERE singleton=1").fetchone()
    if flag and flag[0]:
        raise HTTPException(503, "账本核查中，暂缓扣款与结算")
    for uid in set(users):
        good = c.execute(
            """SELECT 1 FROM users WHERE id=? AND enabled=1
          AND NOT EXISTS(SELECT 1 FROM account_holds WHERE user_id=users.id)""",
            (uid,),
        ).fetchone()
        if not good:
            raise HTTPException(409, "交易账号暂不可用")
        row = c.execute(
            "SELECT balance,paid_balance,bonus_balance FROM points_accounts WHERE user_id=?",
            (uid,),
        ).fetchone()
        amount = c.execute(
            "SELECT coalesce(sum(delta),0) FROM points_ledger WHERE user_id=?", (uid,)
        ).fetchone()[0]
        if (
            row and (min(row) < 0 or row[0] != row[1] + row[2] or row[0] != amount)
        ) or (not row and amount):
            raise HTTPException(409, "积分账本需要核对，请联系平台")


def password_alert(c, u):
    # The existing password backend keeps recent failed attempts by login alias.
    return (
        c.execute(
            """SELECT count(*) FROM auth_failures WHERE at>=? AND bucket IN (
      SELECT 'pw-account:'||lower(username) FROM account_credentials WHERE user_id=?
      UNION SELECT 'pw-account:'||lower(email) FROM account_credentials WHERE user_id=? AND email<>''
    )""",
            (int(time.time()) - 3600, u, u),
        ).fetchone()[0]
        >= 5
    )


def step_up(c, req, u, context, price, proof):
    now = int(time.time())
    total, count = c.execute(
        "SELECT coalesce(sum(price),0),count(*) FROM market_orders WHERE buyer=? AND created>=?",
        (u, now - 86400),
    ).fetchone()
    if (
        price < STEP_UP
        and total + price < DAILY
        and count < 10
        and not proof
        and not password_alert(c, u)
    ):
        return None
    c.execute("DELETE FROM market_challenges WHERE deadline<=?", (now,))
    if proof:
        if not isinstance(proof, str) or len(proof) > 80:
            raise HTTPException(400, "验证无效")
        digest = hashlib.sha256(proof.encode()).digest()
        row = c.execute(
            "SELECT previous FROM market_challenges WHERE digest=? AND uid=? AND context=? AND deadline>?",
            (digest, u, context, now),
        ).fetchone()
        if not row:
            raise HTTPException(409, "验证已过期或交易已变化，请重新下单")
        if req.state.session_hex in json.loads(row[0]):
            raise HTTPException(403, "请在账号中心重新登录同一个账号，再回来确认")
        c.execute("DELETE FROM market_challenges WHERE digest=?", (digest,))
        return None
    previous = [
        r[0].hex()
        for r in c.execute(
            "SELECT token_hash FROM resource_sessions WHERE user_id=? AND expires_at>?",
            (u, now),
        )
    ]
    nonce = secrets.token_urlsafe(32)
    c.execute(
        "INSERT INTO market_challenges VALUES(?,?,?,?,?)",
        (
            hashlib.sha256(nonce.encode()).digest(),
            u,
            context,
            json.dumps(previous),
            now + 300,
        ),
    )
    return {"reauth": nonce, "price": price}


def audit(c):
    checks = {
        "pools": """SELECT count(*) FROM points_accounts WHERE balance<>paid_balance+bonus_balance OR min(balance,paid_balance,bonus_balance)<0""",
        "ledger": """WITH totals AS (SELECT user_id,sum(delta) net FROM points_ledger GROUP BY user_id)
          SELECT count(*) FROM points_accounts a FULL JOIN totals t USING(user_id)
          WHERE coalesce(a.balance,0)<>coalesce(t.net,0)""",
        "duplicates": """SELECT count(*) FROM (SELECT 1 FROM points_ledger WHERE coalesce(reference,'')<>'' GROUP BY user_id,reference HAVING count(*)>1)""",
        "settlements": """SELECT count(*) FROM market_orders o JOIN market_items m ON m.id=o.item
          LEFT JOIN market_fees f ON f.order_id=o.id
          LEFT JOIN points_ledger b ON b.user_id=o.buyer AND b.reference='market-buy:'||o.reference
          LEFT JOIN points_ledger s ON s.user_id=m.seller AND s.reference='market-sale:'||o.reference
          LEFT JOIN points_ledger r ON r.user_id=o.buyer AND r.reference='market-refund:'||o.reference
          WHERE coalesce(b.delta,0)<>-o.price OR o.fee*5<>o.price
          OR coalesce(f.amount,0)<>CASE WHEN o.status='done' THEN o.fee ELSE 0 END
          OR coalesce(s.delta,0)<>CASE WHEN o.status='done' THEN o.price-o.fee ELSE 0 END
          OR coalesce(r.delta,0)<>CASE WHEN o.status='refund' THEN o.price ELSE 0 END""",
    }
    return {k: c.execute(sql).fetchone()[0] for k, sql in checks.items()}


def record(c):
    results = audit(c)
    c.execute(
        "INSERT OR REPLACE INTO market_checks VALUES(1,?,?,?)",
        (int(time.time()), int(any(results.values())), json.dumps(results)),
    )
    return results


if __name__ == "__main__":
    with sqlite3.connect(
        Path(os.environ["MARKET_DB"]).as_uri() + "?mode=rw", uri=True, timeout=6
    ) as conn:
        conn.execute("BEGIN IMMEDIATE")
        report = record(conn)
    print("Lilyco reconciliation", report)
    if any(report.values()):
        raise SystemExit(1)
