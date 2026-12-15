import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { type StripePack, type WalletStatus, wallet } from "../../lib/wallet";
import { WechatTopup } from "./WechatTopup";

const button = "inline-flex min-h-11 items-center rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-50";
const select = "min-h-11 max-w-full rounded-lg bg-[#262626] px-3 text-base";

export function LocalTopup({ token, status, onRefresh }: {
  token: string;
  status: WalletStatus;
  onRefresh: () => Promise<void>;
}) {
  const [tiers, setTiers] = useState<number[]>([]);
  const [alipayAmount, setAlipayAmount] = useState(0);
  const [packs, setPacks] = useState<StripePack[]>([]);
  const [product, setProduct] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [alipayOrder] = useState(() => new URLSearchParams(location.search).get("out_trade_no") ?? "");
  const [afdianOrder, setAfdianOrder] = useState<{ intent_id: string; remark: string; automatic_checkout_url: string }>();
  const intent = useRef<{ key: string; reference: string } | null>(null);

  useEffect(() => {
    let active = true;
    const fallback = () => { if (active) setNote("暂时无法获取支付档位，请刷新后再试。"); };
    if (status.alipay) void wallet.alipayTiers().then((amounts) => {
      if (active) { setTiers(amounts); setAlipayAmount(amounts[0] ?? 0); }
    }).catch(fallback);
    if (status.afdian) void wallet.afdianPacks().then((items) => {
      if (active) { setPacks(items); setProduct(items[0]?.product ?? ""); }
    }).catch(fallback);
    return () => { active = false; };
  }, [status.alipay, status.afdian]);

  async function attempt(action: () => Promise<void>) {
    setBusy(true);
    try { await action(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "支付请求失败"); }
    finally { setBusy(false); }
  }

  function reference(key: string) {
    if (intent.current?.key !== key) intent.current = { key, reference: crypto.randomUUID() };
    return intent.current.reference;
  }

  async function payAlipay() {
    const order = await wallet.alipayCheckout(token, alipayAmount, reference(`alipay:${alipayAmount}`));
    const link = new URL(order.payment_url);
    if (link.protocol !== "https:" || link.hostname !== "openapi.alipay.com") {
      throw new Error("支付宝返回了无效的收银台地址");
    }
    location.assign(link.href);
  }

  async function createAfdianLink() {
    const order = await wallet.afdianCheckout(token, product, reference(`afdian:${product}`));
    const link = new URL(order.automatic_checkout_url);
    if (link.protocol !== "https:" || !["afdian.com", "www.afdian.com", "afdian.net", "www.afdian.net"].includes(link.hostname)) {
      throw new Error("爱发电返回了无效的收银台地址");
    }
    setAfdianOrder(order);
  }

  async function result(check: Promise<{ status: string }>) {
    const payment = await check;
    setNote(payment.status === "paid" ? "充值已到账" : "尚未确认到账，请勿重复付款。");
    if (payment.status === "paid") await onRefresh();
  }

  return (
    <div className="space-y-3">
      {status.alipay && <div className="flex flex-wrap gap-2">
        <select aria-label="支付宝充值档位" className={select} value={alipayAmount}
          onChange={(event) => setAlipayAmount(Number(event.target.value))}>
          {tiers.map((amount) => <option value={amount} key={amount}>¥{amount} · {amount * 10} 积分</option>)}
        </select>
        <button className={button} type="button" disabled={busy || !alipayAmount}
          onClick={() => void attempt(payAlipay)}>打开支付宝收银台</button>
        {/^AP[A-F0-9]{24}$/.test(alipayOrder) && <button className={button} type="button" disabled={busy}
          onClick={() => void attempt(() => result(wallet.alipayCheck(token, alipayOrder)))}>查询支付宝订单</button>}
      </div>}
      {status.afdian && <div className="flex flex-wrap gap-2">
        <select aria-label="爱发电充值档位" className={select} value={product}
          onChange={(event) => { setProduct(event.target.value); setAfdianOrder(undefined); }}>
          {packs.map((pack) => <option value={pack.product} key={pack.product}>¥{pack.price_cny} · {pack.points_credit} 积分</option>)}
        </select>
        <button className={button} type="button" disabled={busy || !product}
          onClick={() => void attempt(createAfdianLink)}>生成爱发电支付链接</button>
        {afdianOrder && <>
          <a className={button} href={afdianOrder.automatic_checkout_url} target="_blank" rel="noopener noreferrer">前往爱发电支付</a>
          <button className={button} type="button" disabled={busy}
            onClick={() => void attempt(() => result(wallet.afdianCheck(token, afdianOrder.intent_id)))}>查询爱发电订单</button>
        </>}
      </div>}
      {status.wechat && <WechatTopup token={token} enabled={Boolean(status.wechat)} onRefresh={onRefresh} />}
      {note && <p role="status" className="text-sm">{note}</p>}
    </div>
  );
}
