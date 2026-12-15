import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { type WechatIntent, wallet } from "../../lib/wallet";

const button = "inline-flex min-h-11 items-center rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-50";
const select = "min-h-11 max-w-full rounded-lg bg-[#262626] px-3 text-base";

/** WeChat Pay Native: show a QR code the user scans in the WeChat app. */
export function WechatTopup({ token, enabled, onRefresh }: {
  token: string;
  enabled: boolean;
  onRefresh: () => Promise<void>;
}) {
  const [tiers, setTiers] = useState<number[]>([]);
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
      setTiers(values);
      setAmount(values[0] ?? 0);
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
      setNote("请用微信扫描二维码付款；付款后点击查询到账。");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "微信支付下单失败");
    } finally {
      setBusy(false);
    }
  }

  async function check() {
    if (!intent) return;
    setBusy(true);
    try {
      const result = await wallet.wechatCheck(token, intent.order_no);
      setNote(result.status === "paid" ? "微信支付已到账" : "尚未确认到账，请勿重复付款。");
      if (result.status === "paid") { await onRefresh(); setIntent(null); }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "查询失败");
    } finally {
      setBusy(false);
    }
  }

  if (!enabled) return null;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <select aria-label="微信充值档位" className={select} value={amount}
          onChange={(event) => { setAmount(Number(event.target.value)); setIntent(null); }}>
          {tiers.map((fen) => <option value={fen} key={fen}>¥{fen / 100} · {fen / 100 * 10} 积分</option>)}
        </select>
        <button className={button} type="button" disabled={busy || !amount} onClick={() => void start()}>
          生成微信支付二维码
        </button>
        {intent && <button className={button} type="button" disabled={busy} onClick={() => void check()}>
          查询微信订单
        </button>}
      </div>
      {intent && (
        <div className="flex flex-col items-center gap-2 rounded-xl bg-white p-4 text-[#111]">
          <QRCodeSVG value={intent.code_url} size={200} level="M" marginSize={1} />
          <code className="break-all text-center text-xs">{intent.order_no}</code>
          <p className="text-sm">应付 ¥{(intent.amount_fen / 100).toFixed(2)} · 到账 {intent.points_credit} 积分</p>
        </div>
      )}
      {note && <p role="status" className="text-sm">{note}</p>}
    </div>
  );
}
