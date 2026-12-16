import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { API_BASE } from "../../api";
import { useWallet } from "../../lib/useWallet";

type MembershipOrder = { order_id: string; sku: string; receipt: string; created_at: number };

type EcosystemSku = {
  accepts_wallet: boolean;
  sku: string;
  product: string;
  tier: string;
  name: string;
  badge: string;
  points_cost: number;
  duration_days: number;
  fulfill_url: string;
  description: string;
};

function readHashParams(): URLSearchParams {
  const hash = window.location.hash || "";
  const qIndex = hash.indexOf("?");
  return new URLSearchParams(qIndex >= 0 ? hash.slice(qIndex + 1) : "");
}

export function MembershipsPage({ subToken }: { subToken: string }) {
  const { ecoPoints, setEcoPoints, refreshWallet } = useWallet(subToken, true);
  const initialParams = readHashParams();
  const highlightSku = initialParams.get("sku") || "";
  const [ecoSkus, setEcoSkus] = useState<EcosystemSku[]>([]);
  const [redeemingSku, setRedeemingSku] = useState<string | null>(null);
  const redeemKeys = useRef(new Map<string, string>());
  const [orders, setOrders] = useState<MembershipOrder[]>([]);
  const [activation, setActivation] = useState("");

  useEffect(() => {
    if (!subToken) return;
    const controller = new AbortController();
    void fetch(`${API_BASE}/api/v1/ecosystem/orders`, {
      signal: controller.signal,
      headers: { Authorization: `Bearer ${subToken.trim()}` }, cache: "no-store",
    }).then(res => res.json()).then(data => {
      if (data.ok && Array.isArray(data.orders)) setOrders(data.orders);
    }).catch(() => {});
    return () => controller.abort();
  }, [subToken, activation]);

  useEffect(() => {
    const controller = new AbortController();
    void fetch(`${API_BASE}/api/v1/ecosystem/catalog`, { cache: "no-store", signal: controller.signal })
      .then((res) => res.json())
      .then((cat) => { if (cat.ok && Array.isArray(cat.skus)) setEcoSkus(cat.skus); })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const handleRedeemEcosystem = async (sku: EcosystemSku) => {
    if (!subToken) {
      toast.error("请先登录账号后再兑换");
      return;
    }
    if (!window.confirm(`使用 ${sku.points_cost} 实付积分兑换「${sku.name}（${sku.duration_days} 天）」？`)) {
      return;
    }
    setRedeemingSku(sku.sku);
    const key = redeemKeys.current.get(sku.sku) ?? crypto.randomUUID();
    redeemKeys.current.set(sku.sku, key);
    try {
      const res = await fetch(`${API_BASE}/api/v1/ecosystem/redeem`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${subToken.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sku: sku.sku, idempotency_key: key }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        fulfill_redirect_url?: string;
        remaining_paid_points?: number;
      } | null;
      if (!res.ok || !data?.ok || !data.fulfill_redirect_url) {
        throw new Error(data?.message || `兑换失败（${res.status}）`);
      }
      redeemKeys.current.delete(sku.sku);
      setActivation(data.fulfill_redirect_url);
      void refreshWallet().catch(() => toast.warning("兑换已成功，请刷新页面查看余额。"));
      if (typeof data.remaining_paid_points === "number") setEcoPoints(data.remaining_paid_points);
      toast.success(`兑换成功！正在前往激活 ${sku.name}…`);
      window.open(data.fulfill_redirect_url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "兑换失败");
    } finally {
      setRedeemingSku(null);
    }
  };

  return (
    <div className="space-y-4">
      <a href={subToken ? "#/wallet" : "/account/?from=memberships"} className="inline-flex min-h-11 items-center rounded-xl bg-[#75d6b2] px-4 font-medium text-[#171717]">
        {subToken ? "前往钱包充值" : "登录 Lilyco 账号"}
      </a>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#D4AF37]/30 bg-[#1b1914] px-4 py-3 text-sm text-[#e6e6e6]">
            <span>
              统一实付积分兑换（¥1 = 10 积分）· 当前可用生态积分：{" "}
              <strong className="font-mono text-[#E6C875]">
                {ecoPoints ?? (subToken ? "暂未获取" : "请先登录")}
              </strong>
            </span>
            <span className="text-xs text-[#a8a29e]">优先使用原有会员积分，再使用钱包实付积分。赠送积分不参与兑换。</span>
          </div>
          {orders.length > 0 && <details className="rounded-xl border border-white/10 p-4 text-sm text-[#dedede]">
            <summary className="cursor-pointer">会员兑换记录与激活入口</summary>
            {orders.map((order) => {
              const sku = ecoSkus.find((item) => item.sku === order.sku);
              const expired = Date.now() >= (order.created_at + 7 * 86400) * 1000;
              return <div key={order.order_id} className="mt-3 flex flex-wrap justify-between gap-2">
                <span>{sku?.name ?? order.sku} · {new Date(order.created_at * 1000).toLocaleString()}</span>
                {expired ? "凭证已过期" : sku?.accepts_wallet &&
                  <a className="text-[#E6C875] underline" target="_blank" rel="noopener noreferrer"
                    href={`${sku.fulfill_url}?receipt=${encodeURIComponent(order.receipt)}`}>前往核销</a>}
              </div>;
            })}
          </details>}
          {activation && <a href={activation} target="_blank" rel="noopener noreferrer" className="text-[#E6C875] underline">已兑换，继续前往激活 ↗</a>}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {ecoSkus.map((sku) => {
              const highlighted = highlightSku === sku.sku;
              return (
                <div
                  key={sku.sku}
                  className={`flex flex-col justify-between rounded-3xl border p-6 transition ${
                    highlighted
                      ? "border-[#E6C875] bg-[#242017]"
                      : "border-white/[0.1] bg-[#1b1b1b]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-semibold text-[#ececec]">{sku.name}</h3>
                      <span className="rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#E6C875]">
                        {sku.badge}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#9b9b9b]">{sku.description}</p>
                    <div className="mt-5 flex items-baseline gap-1.5">
                      <span className="font-mono text-3xl font-semibold text-[#E6C875] tabular-nums">
                        {sku.points_cost}
                      </span>
                      <span className="text-xs text-[#9b9b9b]">实付积分 / {sku.duration_days} 天</span>
                    </div>
                  </div>
                  {!sku.accepts_wallet && <p className="mt-2 text-xs text-[#f5c266]">仅支持原有会员积分，暂不支持钱包充值积分。</p>}
                  <button
                    type="button"
                    disabled={redeemingSku !== null}
                    onClick={() => void handleRedeemEcosystem(sku)}
                    className="mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#E6C875] py-2.5 text-[13px] font-semibold text-[#141417] transition hover:brightness-105 disabled:opacity-50"
                  >
                    {redeemingSku === sku.sku ? "兑换中…" : "用积分兑换并前往激活"}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
    </div>
  );
}
