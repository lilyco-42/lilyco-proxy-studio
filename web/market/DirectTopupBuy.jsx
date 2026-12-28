import React, { useCallback, useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";

async function walletCall(path, body) {
  const res = await fetch("/wallet-api" + path, {
    method: body ? "POST" : "GET",
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || data?.ok !== true) {
    throw new Error(data?.message || `支付请求失败（${res.status}）`);
  }
  return data;
}

export function DirectTopupBuy({ item, balance, onPaid, onCancel }) {
  const shortfall = Math.max(1, Number(item.price) - Number(balance || 0));
  const payFen = Math.max(100, shortfall * 10);
  const payYuan = Number((payFen / 100).toFixed(2));
  const overCap = payFen > 2000000;

  const [status, setStatus] = useState(null);
  const [channel, setChannel] = useState("wechat");
  const [wxIntent, setWxIntent] = useState(null);
  const [aliOrder, setAliOrder] = useState("");
  const [aliUrl, setAliUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [note, setNote] = useState("正在准备扫码直购…");

  const wxRef = useRef("");
  const aliRef = useRef("");
  const checking = useRef(false);
  const done = useRef(false);
  const startedWx = useRef(false);

  useEffect(() => {
    let active = true;
    walletCall("/status")
      .then((s) => {
        if (!active) return;
        setStatus(s);
        if (!s.wechat && s.alipay) setChannel("alipay");
      })
      .catch(() => {
        if (active) setNote("支付通道暂时不可用，请前往钱包充值。");
      });
    return () => {
      active = false;
    };
  }, []);

  const finishPurchase = useCallback(async () => {
    if (done.current) return;
    done.current = true;
    setCompleting(true);
    setNote("付款已确认，正在自动为您拍下商品…");
    try {
      await onPaid();
    } catch (err) {
      done.current = false;
      setCompleting(false);
      setNote(
        (err instanceof Error ? err.message : "自动拍下失败") +
          "（积分已到账，请勿重复付款）",
      );
    }
  }, [onPaid]);

  const startWechat = useCallback(async () => {
    if (overCap || done.current) return;
    setBusy(true);
    setNote("正在生成微信支付二维码…");
    try {
      if (!wxRef.current) wxRef.current = crypto.randomUUID();
      const res = await walletCall("/api/payments/wechat/intents", {
        product: "points_topup",
        amount_fen: payFen,
        mode: "exact",
        plan_name: String(item.title || "闲置集市商品").slice(0, 24),
        reference: wxRef.current,
      });
      setWxIntent(res);
      setNote("请用微信扫一扫补差，付款成功后自动完成拍下。");
    } catch (err) {
      setNote(err instanceof Error ? err.message : "微信下单失败");
    } finally {
      setBusy(false);
    }
  }, [item.title, overCap, payFen]);

  useEffect(() => {
    if (
      status?.wechat &&
      channel === "wechat" &&
      !wxIntent &&
      !startedWx.current &&
      !overCap
    ) {
      startedWx.current = true;
      void startWechat();
    }
  }, [channel, overCap, startWechat, status, wxIntent]);

  const checkWechat = useCallback(
    async (manual = false) => {
      if (!wxIntent || checking.current || done.current) return;
      checking.current = true;
      if (manual) setBusy(true);
      try {
        const res = await walletCall(
          `/api/payments/wechat/orders/${encodeURIComponent(wxIntent.order_no)}/check`,
          {},
        );
        if (res.status === "paid") {
          await finishPurchase();
          return;
        }
        if (res.status === "closed") {
          wxRef.current = "";
          setWxIntent(null);
          setNote("微信订单已关闭，请重新生成二维码。");
          return;
        }
        if (manual) setNote("尚未收到微信付款确认，请稍后再试，切勿重复付款。");
      } catch {
        if (manual) setNote("暂时无法核验到账，请稍后重试。");
      } finally {
        checking.current = false;
        if (manual) setBusy(false);
      }
    },
    [finishPurchase, wxIntent],
  );

  useEffect(() => {
    if (!wxIntent || done.current) return;
    const deadline = Date.now() + 10 * 60_000;
    const poll = () => {
      if (!document.hidden && Date.now() < deadline) void checkWechat(false);
    };
    const timer = window.setInterval(poll, 4_000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [wxIntent, checkWechat]);

  const startAlipay = async () => {
    if (overCap || done.current) return;
    setBusy(true);
    try {
      if (!aliRef.current) aliRef.current = crypto.randomUUID();
      const res = await walletCall("/api/payments/alipay/intents", {
        product: "points_topup",
        amount_cny: payYuan,
        amount_fen: payFen,
        mode: "exact",
        plan_name: String(item.title || "闲置集市商品").slice(0, 24),
        reference: aliRef.current,
      });
      const link = new URL(res.payment_url);
      if (link.protocol !== "https:" || link.hostname !== "openapi.alipay.com") {
        throw new Error("支付宝收银台地址无效");
      }
      setAliOrder(res.order_no);
      setAliUrl(link.href);
      window.open(link.href, "_blank", "noopener,noreferrer");
      setNote("已在新标签页打开支付宝收银台，付完后本页自动拍下。");
    } catch (err) {
      setNote(err instanceof Error ? err.message : "支付宝下单失败");
    } finally {
      setBusy(false);
    }
  };

  const checkAlipay = useCallback(
    async (manual = false) => {
      if (!aliOrder || checking.current || done.current) return;
      checking.current = true;
      if (manual) setBusy(true);
      try {
        const res = await walletCall(
          `/api/payments/alipay/orders/${encodeURIComponent(aliOrder)}/check`,
          {},
        );
        if (res.status === "paid") {
          await finishPurchase();
          return;
        }
        if (res.status === "closed") {
          aliRef.current = "";
          setAliOrder("");
          setAliUrl("");
          setNote("支付宝订单已关闭，可重新发起。");
          return;
        }
        if (manual) setNote("支付宝尚未确认到账，请稍后再试，切勿重复付款。");
      } catch {
        if (manual) setNote("暂时无法核验支付宝订单，请稍后重试。");
      } finally {
        checking.current = false;
        if (manual) setBusy(false);
      }
    },
    [aliOrder, finishPurchase],
  );

  useEffect(() => {
    if (!aliOrder || done.current) return;
    const deadline = Date.now() + 10 * 60_000;
    const poll = () => {
      if (!document.hidden && Date.now() < deadline) void checkAlipay(false);
    };
    const timer = window.setInterval(poll, 4_000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [aliOrder, checkAlipay]);

  if (overCap || (status && !status.wechat && !status.alipay)) {
    return (
      <div className="note">
        余额还差 {shortfall} 积分（¥{payYuan.toFixed(2)}），请{" "}
        <a href="/#/wallet">前往钱包充值 →</a>
      </div>
    );
  }

  return (
    <div
      className="stack digital"
      style={{ padding: "14px", gap: "10px", marginTop: "6px" }}
    >
      <div className="line" style={{ alignItems: "center" }}>
        <b>一步扫码补差拍下</b>
        <span className="price">¥{payYuan.toFixed(2)}</span>
      </div>
      <small>
        商品需 {item.price} 积分，当前可用 {balance || 0} 积分，补付 ¥
        {payYuan.toFixed(2)} 后自动完成拍下。
      </small>
      {status?.wechat && status?.alipay && (
        <div className="actions" style={{ justifyContent: "flex-start" }}>
          <button
            type="button"
            className={channel === "wechat" ? "yellow" : ""}
            disabled={completing}
            onClick={() => setChannel("wechat")}
          >
            微信扫码
          </button>
          <button
            type="button"
            className={channel === "alipay" ? "yellow" : ""}
            disabled={completing}
            onClick={() => setChannel("alipay")}
          >
            支付宝
          </button>
        </div>
      )}

      {channel === "wechat" && status?.wechat && (
        <div className="stack" style={{ alignItems: "center", gap: "8px" }}>
          {wxIntent ? (
            <div
              style={{
                background: "#fff",
                color: "#111",
                padding: "12px",
                borderRadius: "12px",
                textAlign: "center",
              }}
            >
              <QRCodeSVG
                value={wxIntent.code_url}
                size={180}
                level="M"
                marginSize={4}
                title="微信支付二维码"
              />
              <div style={{ fontSize: "13px", fontWeight: 600, marginTop: "6px" }}>
                微信扫一扫支付 ¥{(wxIntent.amount_fen / 100).toFixed(2)}
              </div>
              <div style={{ fontSize: "11px", color: "#666" }}>
                {wxIntent.order_no}
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="yellow"
              disabled={busy}
              onClick={() => void startWechat()}
            >
              {busy ? "生成二维码中…" : "重新生成微信二维码"}
            </button>
          )}
          {wxIntent && (
            <button
              type="button"
              className="yellow"
              disabled={busy || completing}
              onClick={() => void checkWechat(true)}
            >
              {completing
                ? "正在自动拍下…"
                : busy
                  ? "核验中…"
                  : "我已微信付款，立即拍下"}
            </button>
          )}
        </div>
      )}

      {channel === "alipay" && status?.alipay && (
        <div className="actions" style={{ justifyContent: "flex-start" }}>
          {!aliOrder ? (
            <button
              type="button"
              className="yellow"
              disabled={busy || completing}
              onClick={() => void startAlipay()}
            >
              {busy ? "正在打开…" : `打开支付宝支付 ¥${payYuan.toFixed(2)}`}
            </button>
          ) : (
            <>
              {aliUrl && (
                <a href={aliUrl} target="_blank" rel="noopener noreferrer">
                  重新打开收银台
                </a>
              )}
              <button
                type="button"
                className="yellow"
                disabled={busy || completing}
                onClick={() => void checkAlipay(true)}
              >
                {completing ? "正在拍下…" : busy ? "核验中…" : "我已付款，立即拍下"}
              </button>
            </>
          )}
        </div>
      )}

      {note && <small role="status">{note}</small>}
      <div className="actions" style={{ justifyContent: "space-between" }}>
        <a href="/#/wallet" style={{ fontSize: "12px" }}>
          其他方式充值 →
        </a>
        <button type="button" disabled={completing} onClick={onCancel}>
          收起支付
        </button>
      </div>
    </div>
  );
}
