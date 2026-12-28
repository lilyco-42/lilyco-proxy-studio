import { RiAlipayFill, RiWechatPayFill } from "react-icons/ri";
import { SiAfdian } from "react-icons/si";
import { CheckCircle2, ExternalLink, Link2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { type StripePack, type WalletStatus, wallet } from "../../lib/wallet";
import { WechatTopup } from "./WechatTopup";

const button = "inline-flex min-h-11 items-center rounded-lg border border-[var(--lyco-sys-outline-variant)] px-3 py-2 text-sm text-[var(--lyco-sys-on-surface)] hover:bg-[var(--lyco-sys-hover)] disabled:opacity-50";
const select = "min-h-12 min-w-0 max-w-full grow rounded-xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-control)] px-3 text-base text-[var(--lyco-sys-on-surface)]";
const primary = "inline-flex min-h-12 grow items-center justify-center gap-2 rounded-xl bg-[var(--lyco-sys-primary)] px-4 text-sm font-semibold text-[var(--lyco-sys-on-primary)] hover:bg-[var(--lyco-sys-primary-hover)] disabled:opacity-50";

const methods = [
  { id: "alipay", name: "支付宝", hint: "跳转收银台", icon: RiAlipayFill, color: "#1677ff" },
  { id: "wechat", name: "微信支付", hint: "微信扫码", icon: RiWechatPayFill, color: "#07b865" },
  { id: "afdian", name: "爱发电", hint: "链接支付", icon: SiAfdian, color: "#9465ed" },
] as const;

export function LocalTopup({ token, status, onRefresh }: {
  token: string;
  status: WalletStatus;
  onRefresh: () => Promise<void>;
}) {
  const [preferred, setPreferred] = useState<typeof methods[number]["id"]>("alipay");
  const available = methods.filter(({ id }) => status[id]);
  const selected = available.find(({ id }) => id === preferred) ?? available[0];
  const [tiers, setTiers] = useState<number[]>([]);
  const [alipayAmount, setAlipayAmount] = useState(0);
  const [packs, setPacks] = useState<StripePack[]>([]);
  const [product, setProduct] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [alipayOrder] = useState(() => {
    const fromSearch = new URLSearchParams(location.search).get("out_trade_no") ?? "";
    if (fromSearch) return fromSearch;
    const hashQuery = location.hash.includes("?") ? location.hash.slice(location.hash.indexOf("?") + 1) : "";
    return new URLSearchParams(hashQuery).get("out_trade_no") ?? "";
  });
  const [afdianOrder, setAfdianOrder] = useState<{ intent_id: string; remark: string; automatic_checkout_url: string }>();
  const intent = useRef<{ key: string; reference: string } | null>(null);
  const autoCheckedAlipay = useRef(false);

  useEffect(() => {
    if (!token || !/^AP[A-F0-9]{24}$/.test(alipayOrder) || autoCheckedAlipay.current) return;
    autoCheckedAlipay.current = true;
    let active = true;
    let attempts = 0;
    async function pollAlipay() {
      if (!active) return;
      attempts += 1;
      setNote("正在自动确认支付宝到账状态…");
      try {
        const payment = await wallet.alipayCheck(token, alipayOrder);
        if (!active) return;
        if (payment.status === "paid") {
          setNote("支付宝充值已到账");
          await onRefresh();
          return;
        }
        if (payment.status === "closed") {
          setNote("该支付宝订单已关闭，可重新下单。");
          return;
        }
        if (attempts < 6) {
          window.setTimeout(() => void pollAlipay(), 4500);
        } else {
          setNote("尚未确认到账，请点击「查询支付宝订单」手动核对，切勿重复付款。");
        }
      } catch {
        if (active) setNote("暂时无法自动查询到账，请点击「查询支付宝订单」重试。");
      }
    }
    void pollAlipay();
    return () => { active = false; };
  }, [token, alipayOrder, onRefresh]);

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
      <div role="group" aria-label="支付渠道" className="grid gap-2 sm:grid-cols-3">
        {available.map(({ id, icon: Icon, name, hint, color }) => {
          const active = selected.id === id;
          return (
            <button key={id} type="button" aria-pressed={active} disabled={busy}
              onClick={() => setPreferred(id)}
              className={`flex min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--lyco-sys-focus-ring)] ${active
                ? "border-[var(--lyco-sys-accent)] bg-[var(--lyco-sys-accent-container)]" : "border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface)] hover:bg-[var(--lyco-sys-hover)]"}`}>
              <span style={{ backgroundColor: color }} className="grid size-10 shrink-0 place-items-center rounded-xl text-white">
                <Icon size={26} aria-hidden />
              </span>
              <span className="flex-1 text-sm font-semibold text-[var(--lyco-sys-on-surface)]">{name}
                <span className="mt-0.5 block text-xs font-normal text-[var(--lyco-sys-on-surface-variant)]">{hint}</span>
              </span>
              {active && <CheckCircle2 size={17} aria-hidden className="shrink-0 text-[var(--lyco-sys-accent)]" />}
            </button>
          );
        })}
      </div>
      <h3 className="pt-2 text-sm font-medium text-[var(--lyco-sys-on-surface)]">选择充值金额</h3>
      {selected.id === "alipay" && <div className="flex flex-wrap gap-2">
        <select aria-label="支付宝充值档位" className={select} disabled={busy} value={alipayAmount}
          onChange={(event) => setAlipayAmount(Number(event.target.value))}>
          {tiers.map((amount) => <option value={amount} key={amount}>¥{amount} · {amount * 10} 积分</option>)}
        </select>
        <button className={primary} type="button" disabled={busy || !alipayAmount}
          onClick={() => void attempt(payAlipay)}><ExternalLink size={16} />打开支付宝收银台</button>
        {/^AP[A-F0-9]{24}$/.test(alipayOrder) && <button className={button} type="button" disabled={busy}
          onClick={() => void attempt(() => result(wallet.alipayCheck(token, alipayOrder)))}>查询支付宝订单</button>}
      </div>}
      {selected.id === "afdian" && <div className="flex flex-wrap gap-2">
        <select aria-label="爱发电充值档位" className={select} disabled={busy} value={product}
          onChange={(event) => { setProduct(event.target.value); setAfdianOrder(undefined); }}>
          {packs.map((pack) => <option value={pack.product} key={pack.product}>¥{pack.price_cny} · {pack.points_credit} 积分</option>)}
        </select>
        <button className={primary} type="button" disabled={busy || !product}
          onClick={() => void attempt(createAfdianLink)}><Link2 size={16} />生成爱发电支付链接</button>
        {afdianOrder && <>
          <a className={button} href={afdianOrder.automatic_checkout_url} target="_blank" rel="noopener noreferrer">前往爱发电支付</a>
          <button className={button} type="button" disabled={busy}
            onClick={() => void attempt(() => result(wallet.afdianCheck(token, afdianOrder.intent_id)))}>查询爱发电订单</button>
        </>}
      </div>}
      {status.wechat && <div hidden={selected.id !== "wechat"}><WechatTopup token={token} enabled onRefresh={onRefresh} /></div>}
      {note && <p role="status" className="text-sm">{note}</p>}
    </div>
  );
}
