import { QrCode } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { type WechatIntent, wallet } from "../../lib/wallet";

const button = "inline-flex min-h-11 items-center rounded-lg border border-[var(--lyco-sys-outline-variant)] px-3 py-2 text-sm text-[var(--lyco-sys-on-surface)] hover:bg-[var(--lyco-sys-hover)] disabled:opacity-50";
const select = "min-h-12 min-w-0 max-w-full grow rounded-xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-control)] px-3 text-base text-[var(--lyco-sys-on-surface)]";
const primary = "inline-flex min-h-12 grow items-center justify-center gap-2 rounded-xl bg-[var(--lyco-sys-primary)] px-4 text-sm font-semibold text-[var(--lyco-sys-on-primary)] hover:bg-[var(--lyco-sys-primary-hover)] disabled:opacity-50";

/** WeChat Pay Native: show a QR code the user scans in the WeChat app. */
export function WechatTopup({ token, enabled, onRefresh }: {
  token: string;
  enabled: boolean;
  onRefresh: () => Promise<void>;
}) {
  const [tiers, setTiers] = useState<number[]>([]);
  const [rate, setRate] = useState(0);
  const checking = useRef(false);
  const [amount, setAmount] = useState(0);
  const [intent, setIntent] = useState<WechatIntent | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const reference = useRef<{ key: number; value: string } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    wallet.wechatInfo().then((info) => {
      if (!active) return;
      const values = (info.topup_tiers_fen || []).filter((n) => Number.isSafeInteger(n) && n > 0);
      if (!info.configured || !values.length || !Number.isSafeInteger(info.points_per_cny) || info.points_per_cny <= 0) {
        setNote("微信支付暂未开放，请稍后再试。");
        return;
      }
      setRate(info.points_per_cny);
      setTiers(values);
      const pack = new URLSearchParams(location.hash.split("?")[1]).get("pack");
      const points = /^pack_([1-9]\d{0,7})$/.exec(pack ?? "");
      const requested = points ? Number(points[1]) * 100 / info.points_per_cny : 0;
      setAmount(values.includes(requested) ? requested : values[0] ?? 0);
    }).catch(() => { if (active) setNote("暂时无法获取微信支付档位，请刷新后再试。"); });
    return () => { active = false; };
  }, [enabled]);

  async function start() {
    setBusy(true);
    setNote("");
    try {
      if (reference.current?.key !== amount) {
        reference.current = { key: amount, value: crypto.randomUUID() };
      }
      const result = await wallet.wechatCheckout(token, amount, reference.current.value);
      setIntent(result);
      setNote("请用微信扫一扫，付款后会自动查询到账。");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "微信支付下单失败");
    } finally {
      setBusy(false);
    }
  }

  const check = useCallback(async () => {
    if (!intent || checking.current) return;
    checking.current = true;
    setBusy(true);
    try {
      const { status } = await wallet.wechatCheck(token, intent.order_no);
      if (status === "paid" || status === "closed") {
        reference.current = null;
        setIntent(null);
        if (status === "closed") {
          setNote("微信订单已关闭，可重新生成二维码。");
          return;
        }
        setNote(`微信支付已到账，已充值 ${intent.points_credit} 积分。`);
        try {
          await onRefresh();
        } catch {
          setNote("微信支付已到账，余额刷新失败，请刷新页面查看，切勿重复付款。");
        }
      } else {
        setNote("等待微信确认，请勿重复付款。");
      }
    } catch {
      setNote("暂时无法确认到账，请稍后查询，切勿重复付款。");
    } finally {
      checking.current = false;
      setBusy(false);
    }
  }, [intent, token, onRefresh]);

  useEffect(() => {
    if (!intent) return;
    const until = Date.now() + 10 * 60_000;
    function poll() {
      if (!document.hidden && Date.now() < until) void check();
    }
    const timer = window.setInterval(poll, 5_000);
    const timeout = window.setTimeout(() => {
      clearInterval(timer);
      setNote("自动查询已暂停，请手动查询到账，切勿重复付款。");
    }, 10 * 60_000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearInterval(timer);
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [intent, check]);

  function dismiss() {
    if (!window.confirm("隐藏二维码不会关闭微信订单。若已扫码或付款，请先查询到账。确定更换金额？")) return;
    reference.current = null;
    setIntent(null);
    setNote("");
  }

  if (!enabled) return null;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <select aria-label="微信充值档位" className={select} disabled={busy || !!intent} value={amount}
          onChange={(event) => { setAmount(Number(event.target.value)); setIntent(null); }}>
          {tiers.map((fen) => <option value={fen} key={fen}>¥{fen / 100} · {fen / 100 * rate} 积分</option>)}
        </select>
        {!intent && <button className={primary} type="button" disabled={busy || !amount} onClick={() => void start()}>
          <QrCode size={17} />生成微信支付二维码
        </button>}
        {intent && <button className={button} type="button" disabled={busy} onClick={() => void check()}>
          {busy ? "查询中…" : "查询微信订单"}
        </button>}
        {intent && <button type="button" className={button} disabled={busy} onClick={dismiss}>更换金额</button>}
      </div>
      {intent && (
        <div className="flex flex-col items-center gap-2 rounded-xl bg-white p-4 text-[#111]">
          <QRCodeSVG value={intent.code_url} size={200} level="M" marginSize={4} title="微信支付二维码" />
          <code className="break-all text-center text-xs">{intent.order_no}</code>
          <p className="text-sm">应付 ¥{(intent.amount_fen / 100).toFixed(2)} · 到账 {intent.points_credit} 积分</p>
        </div>
      )}
      {note && <p role="status" className="text-sm">{note}</p>}
    </div>
  );
}
