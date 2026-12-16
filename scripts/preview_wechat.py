# /// script
# dependencies = ["fastapi", "uvicorn", "httpx"]
# ///
"""Run with uv run scripts/preview_wechat.py after cargo build and pnpm --dir web build."""
import os
import secrets
import sqlite3
import subprocess
import sys
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path

import httpx
import uvicorn
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse, Response
from fastapi.staticfiles import StaticFiles

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "web/dist"
sys.path.insert(0, str(ROOT / "deploy/wallet-app"))
from test_wechat_native import FakeStore, points, wx

ORIGIN = "http://127.0.0.1:49382"
TOKEN = secrets.token_hex(24)


class PreviewStore(FakeStore):
    def __init__(self, path):
        super().__init__()
        self.path = path
        db = self.db()
        with db:
            self.uid = db.execute(
                "INSERT INTO users(username,email,uuid,sub_token,created_at) VALUES('体验账号','preview@example.test','preview',?,?)",
                (TOKEN, int(time.time())),
            ).lastrowid
            for (sql,) in self._conn.execute(
                "SELECT sql FROM sqlite_master WHERE name IN ('wallet_orders','wallet_payment_events','wallet_audit','wallet_schema_meta')"
            ):
                db.execute(sql)
            points.ensure_schema(db)
        db.close()
        self._conn.close()

    def db(self):
        conn = sqlite3.connect(self.path)
        conn.row_factory = sqlite3.Row
        return conn

    def auth(self, authorization):
        if authorization != "Bearer " + TOKEN:
            raise HTTPException(401)
        return {"id": self.uid}

    @staticmethod
    def now():
        return datetime.now(timezone.utc).isoformat(timespec="seconds")


# This HTML is only served by the local test runner. No simulation endpoint
# or mock controls are included in the shipped application.
PANEL = """
<script>
localStorage.setItem("lilyco42_wallet_session", "TOKEN_VALUE");
if (!location.hash) location.hash = "/wallet";
window.open = () => null;
document.addEventListener("click", e => {
  const a = e.target.closest("a");
  if (a && a.origin !== location.origin) {
    e.preventDefault();
    alert("本地测试凭证只用于验证兑换扣款，不可在正式站激活。");
  }
}, true);
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector("#root");
  const watch = new MutationObserver(() => {
    const code = root.querySelector("svg:has(title) + code");
    if (!code || !/^WX[A-F0-9]{24}$/.test(code.textContent)) return;
    const button = document.createElement("button");
    button.textContent = "模拟付款成功";
    button.style.cssText = "background:#047857;color:white;border-radius:12px;padding:14px 28px;font-weight:700;cursor:pointer";
    code.previousElementSibling.replaceWith(button);
    const note = root.querySelector('select[aria-label="微信充值档位"]').parentNode.parentNode.querySelector('[role=status]');
    if (note) note.textContent = "测试订单，不用扫码。点击绿色按钮模拟微信回调。";
    button.onclick = async () => {
      button.disabled = true;
      try {
        const res = await fetch("/simulate/" + code.textContent, {method:"POST",headers:{Authorization:"Bearer TOKEN_VALUE"}});
        if (!res.ok) throw Error();
        button.textContent = "已模拟付款，等待自动查询";
      } catch {
        button.disabled = false;
        button.textContent = "重试模拟付款";
      }
    };
  });
  watch.observe(root,{childList:true,subtree:true});
});
</script>
<div style="padding:12px 16px;background:#ffdf9b;color:#231e16;text-align:center;font:600 15px/1.6 system-ui">
本地微信支付演练 · 无真实扣费 · 请勿输入正式账号<br>
选择 ¥20 → 生成微信支付二维码 → 模拟付款成功 → 查看积分明细
</div>
"""


def preview(store, port):
    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    wallet = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    provider = wx.WechatNative(store, "", mock=True)
    wx.ensure_schema_store(store)
    provider.install(wallet)
    app.mount("/wallet-api", wallet)
    app.mount("/assets", StaticFiles(directory=DIST / "assets"))

    @app.middleware("http")
    async def local_only(req: Request, next_handler):
        if req.headers.get("host") != ORIGIN.split("//")[1] or (
            req.method == "POST" and req.headers.get("origin") != ORIGIN
        ):
            return Response(status_code=403)
        res = await next_handler(req)
        res.headers["Cache-Control"] = "no-store"
        res.headers["Content-Security-Policy"] = "connect-src 'self'; frame-ancestors 'none'; form-action 'self'"
        return res

    @app.get("/")
    def home():
        html = (DIST / "index.html").read_text()
        return HTMLResponse(html.replace("<body>", "<body>" + PANEL.replace("TOKEN_VALUE", TOKEN)))

    @wallet.get("/status")
    def status():
        return dict(ok=True, mode="test", wechat=True, stripe=False, alipay=False, usdt=False, afdian=False)

    @wallet.get("/balance")
    def balance(req: Request):
        store.auth(req.headers.get("authorization"))
        db = store.db()
        try:
            row = db.execute("SELECT balance, paid_balance, bonus_balance FROM points_accounts WHERE user_id=?", (store.uid,)).fetchone()
            return dict(ok=True, data=dict(row) if row else dict(balance=0, paid_balance=0, bonus_balance=0))
        finally:
            db.close()

    @app.post("/simulate/{order}")
    def simulate(order: str, req: Request):
        store.auth(req.headers.get("authorization"))
        intent = provider.owned(order, store.uid)
        return provider.accept("TRANSACTION.SUCCESS", {
            "out_trade_no": order, "transaction_id": str(int(order[2:], 16)).zfill(30),
            "appid": "wxmock", "mchid": "mock", "trade_state": "SUCCESS",
            "amount": {"total": intent["amount_fen"], "currency": "CNY"},
        })

    @app.api_route("/api/v1/{route:path}", methods=["GET", "POST"])
    async def studio(route: str, req: Request):
        allowed = ["plans", "nodes", "announcements", "me/" + TOKEN, "ecosystem/catalog",
                   "ecosystem/wallet", "ecosystem/orders", "ecosystem/redeem"]
        if route not in allowed or (req.method == "POST") != (route == "ecosystem/redeem"):
            raise HTTPException(404)
        async with httpx.AsyncClient(trust_env=False) as client:
            response = await client.request(req.method, f"http://127.0.0.1:{port}/api/v1/{route}",
                content=await req.body(), headers={"Authorization": "Bearer " + TOKEN, "Content-Type": "application/json"})
        return Response(response.content, status_code=response.status_code, media_type="application/json")

    uvicorn.run(app, host="127.0.0.1", port=49382, access_log=False)


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="lilyco-preview-") as tmp:
        path = Path(tmp) / "preview.sqlite"
        port = 49381
        env = dict(PROXY_STUDIO_DB=str(path), PROXY_STUDIO_BIND=f"127.0.0.1:{port}",
                   LILYCO_RECEIPT_SECRET=secrets.token_hex(32), PROXY_STUDIO_ADMIN_TOKEN=secrets.token_hex(32))
        with subprocess.Popen([ROOT / "target/debug/lilyco-proxy-studio"], env=env, cwd=tmp,
                              stdout=subprocess.DEVNULL) as server:
            try:
                for _ in range(100):
                    if server.poll() is not None:
                        raise RuntimeError("Studio startup failed")
                    if path.exists():
                        try:
                            with httpx.Client(trust_env=False) as client:
                                if client.get(f"http://127.0.0.1:{port}/api/v1/ecosystem/catalog").is_success:
                                    break
                        except httpx.ConnectError:
                            pass
                    time.sleep(.05)
                else:
                    raise RuntimeError("Studio not ready")
                preview(PreviewStore(path), port)
            finally:
                server.terminate()
