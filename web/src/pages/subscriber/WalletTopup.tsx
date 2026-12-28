import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { type StripePack, type UsdtQuote, type WalletStatus, wallet } from "../../lib/wallet";
import { LocalTopup } from "./LocalTopup";

const button = "min-h-11 rounded-lg border border-[var(--lyco-sys-outline-variant)] px-3 py-2 text-sm text-[var(--lyco-sys-on-surface)] hover:bg-[var(--lyco-sys-hover)] disabled:opacity-50";

type WalletTopupProps = {
  token: string;
  status: WalletStatus | null;
  onRefresh: () => Promise<void>;
};

export function WalletTopup({ token, status, onRefresh }: WalletTopupProps) {
  const [packs, setPacks] = useState<StripePack[]>([]);
  const [product, setProduct] = useState("");
  const [wholeUsdt, setWholeUsdt] = useState("10");
  const [quote, setQuote] = useState<UsdtQuote | null>(null);
  const [stripeOrder, setStripeOrder] = useState(
    () => new URLSearchParams(window.location.search).get("order_no") || "",
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const stripeAttempt = useRef<{ kind: string; reference: string } | null>(null);
  const usdtAttempt = useRef<{ kind: string; reference: string } | null>(null);

  useEffect(() => {
    if (!status?.stripe) return;
    let mounted = true;
    void wallet.stripePacks().then((items) => {
      if (mounted) {
        setPacks(items);
        setProduct(items[0]?.product ?? "");
      }
    }).catch(() => { if (mounted) setMessage("暂时无法读取 Stripe 充值档位"); });
    return () => { mounted = false; };
  }, [status?.stripe]);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try { await action(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "钱包请求失败"); }
    finally { setBusy(false); }
  }

  async function startStripe() {
    if (stripeAttempt.current?.kind !== product) {
      stripeAttempt.current = { kind: product, reference: crypto.randomUUID() };
    }
    const session = await wallet.stripeCheckout(token, product, stripeAttempt.current.reference);
    const url = new URL(session.url);
    if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com") {
      throw new Error("Stripe 返回了无效的收银台地址");
    }
    setStripeOrder(session.order_no);
    window.location.assign(url);
  }

  async function checkStripe() {
    const order = await wallet.stripeCheck(token, stripeOrder);
    setMessage(order.status === "paid" ? "Stripe 充值已到账" : "Stripe 付款尚未确认");
    await onRefresh();
  }

  async function startUsdt() {
    if (usdtAttempt.current?.kind !== wholeUsdt) {
      usdtAttempt.current = { kind: wholeUsdt, reference: crypto.randomUUID() };
    }
    const result = await wallet.usdtQuote(token, Number(wholeUsdt), usdtAttempt.current.reference);
    setQuote(result.data);
  }

  async function checkUsdt(activeQuote: UsdtQuote) {
    const result = await wallet.usdtStatus(token, activeQuote.order_id);
    setQuote({ ...activeQuote, status: result.data.status });
    if (result.data.status === "paid") await onRefresh();
  }

  return (
    <section className="min-w-0 space-y-3 rounded-2xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container-low)] p-4 text-[var(--lyco-sys-on-surface)]">
      <h2 className="text-lg font-semibold text-[var(--lyco-sys-on-surface)]">选择充值方式</h2>
      {!status && <p className="text-sm text-[var(--lyco-sys-on-surface-variant)]">正在读取钱包状态…</p>}
      {status?.mode === "disabled" && (
        <p className="text-sm text-[var(--lyco-sys-on-surface-variant)]">USDT 与 Stripe 充值暂未开放。</p>
      )}
      {status?.mode === "test" && <p className="text-sm text-[var(--lyco-sys-warning)]">测试钱包，请勿转入真实资金。</p>}
      {token && status && (status.alipay || status.afdian || status.wechat) &&
        <LocalTopup token={token} status={status} onRefresh={onRefresh} />}
      {status?.stripe && token && (
        <div className="flex flex-wrap gap-2">
          <select aria-label="Stripe 充值档位" value={product} onChange={(e) => setProduct(e.target.value)}
            className="min-h-11 max-w-full rounded-lg border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-control)] px-3 text-base text-[var(--lyco-sys-on-surface)]">
            {packs.map((pack) => <option key={pack.product} value={pack.product}>{pack.points_credit} 积分 · ¥{pack.price_cny}</option>)}
          </select>
          <button type="button" className={button} disabled={busy || !product} onClick={() => void run(startStripe)}>Stripe 充值</button>
          {stripeOrder && <button type="button" className={button} disabled={busy} onClick={() => void run(checkStripe)}>查询 Stripe 订单</button>}
        </div>
      )}
      {status?.usdt && token && (
        <div className="flex flex-wrap gap-2">
          <input aria-label="USDT 充值数量" type="number" min="1" max="500" step="1" inputMode="numeric" value={wholeUsdt}
            onChange={(e) => setWholeUsdt(e.target.value)} className="min-h-11 w-24 rounded-lg border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-control)] px-3 text-base text-[var(--lyco-sys-on-surface)]" />
          <button type="button" className={button} disabled={busy || !/^(?:[1-9]\d?|[1-4]\d\d|500)$/.test(wholeUsdt)}
            onClick={() => void run(startUsdt)}>生成 USDT 报价</button>
        </div>
      )}
      {quote && quote.status === "pending" && (
        <div className="space-y-2 text-sm text-[var(--lyco-sys-on-surface)]">
          <p>请在 {new Date(quote.expires_at * 1000).toLocaleString()} 前，通过 TRC20 转入准确金额 <strong>{quote.amount} USDT</strong>。</p>
          <code className="block break-all">{quote.address}</code>
          <button type="button" className={button} disabled={busy} onClick={() => void run(() => checkUsdt(quote))}>查询到账</button>
        </div>
      )}
      {quote?.status === "paid" && <p className="text-sm">USDT 充值已到账。</p>}
      {quote?.status === "expired" && (
        <button type="button" className={button} onClick={() => { usdtAttempt.current = null; setQuote(null); }}>报价已过期，重新报价</button>
      )}
      {message && <p role="status" className="text-sm">{message}</p>}
    </section>
  );
}
