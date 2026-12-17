import {
  PlanTierCard,
  PlanTierGrid,
} from "../../components/tiers/PlanTierCard";
import { PlanBalance } from "../../components/PlanBalance";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Scissors, Layers } from "lucide-react";
import { toast } from "sonner";
import { API_BASE } from "../../api";
import { useWallet } from "../../lib/useWallet";

type MembershipOrder = {
  order_id: string;
  sku: string;
  receipt: string;
  created_at: number;
};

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
  const [catalogState, store] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [attempt, retry] = useState(0);
  const [rate, setRate] = useState<number | null>(null);
  const [ordersError, reportOrdersError] = useState(false);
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
      headers: { Authorization: `Bearer ${subToken.trim()}` },
      cache: "no-store",
    })
      .then((res) => res.json())
      .then((data) => {
        if (!data.ok || !Array.isArray(data.orders)) throw Error();
        setOrders(data.orders);
        reportOrdersError(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) reportOrdersError(true);
      });
    return () => controller.abort();
  }, [subToken, activation, attempt]);

  useEffect(() => {
    const controller = new AbortController();
    void fetch(`${API_BASE}/api/v1/ecosystem/catalog`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((cat) => {
        if (controller.signal.aborted) return;
        if (!cat.ok || !Array.isArray(cat.skus)) throw Error();
        setEcoSkus(cat.skus);
        setRate(
          Number.isFinite(cat.points_per_cny) && cat.points_per_cny > 0
            ? cat.points_per_cny
            : null,
        );
        store("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) store("error");
      });
    return () => controller.abort();
  }, [attempt]);

  const handleRedeemEcosystem = async (sku: EcosystemSku) => {
    if (!subToken) {
      toast.error("请先登录账号后再兑换");
      return;
    }
    if (
      !window.confirm(
        `使用 ${sku.points_cost} 实付积分兑换「${sku.name}（${sku.duration_days} 天）」？`,
      )
    ) {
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
      void refreshWallet().catch(() =>
        toast.warning("兑换已成功，请刷新页面查看余额。"),
      );
      if (typeof data.remaining_paid_points === "number")
        setEcoPoints(data.remaining_paid_points);
      toast.success(`兑换成功！正在前往激活 ${sku.name}…`);
      window.open(data.fulfill_redirect_url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "兑换失败");
    } finally {
      setRedeemingSku(null);
    }
  };

  const products = Array.from(new Set(ecoSkus.map((item) => item.product)));
  const retryButton = (
    <button
      type="button"
      className="ml-2 underline"
      onClick={() => {
        store("loading");
        retry((n) => n + 1);
      }}
    >
      重新加载
    </button>
  );
  return (
    <div data-lilyco-theme="moji" className="space-y-6">
      <div>
        <h2 className="text-[28px] font-semibold tracking-tight">
          选择应用会员
        </h2>
        <p className="mt-1 text-sm text-[var(--moji-muted)]">
          按应用兑换，完成后前往对应应用激活。
          {rate && "¥1 = " + rate + " 积分。"}
        </p>
      </div>
      <PlanBalance signedIn={!!subToken} membership balance={ecoPoints} />
      {ordersError && <p role="alert">兑换记录加载失败。{retryButton}</p>}
      {orders.length > 0 && (
        <details className="rounded-xl border border-white/10 p-4 text-sm text-[var(--moji-text)]">
          <summary className="cursor-pointer">会员兑换记录与激活入口</summary>
          {orders.map((order) => {
            const sku = ecoSkus.find((item) => item.sku === order.sku);
            const expired = Date.now() >= (order.created_at + 7 * 86400) * 1000;
            return (
              <div
                key={order.order_id}
                className="mt-3 flex flex-wrap justify-between gap-2"
              >
                <span>
                  {sku?.name ?? order.sku} ·{" "}
                  {new Date(order.created_at * 1000).toLocaleString()}
                </span>
                {expired
                  ? "凭证已过期"
                  : sku?.accepts_wallet && (
                      <a
                        className="text-[var(--moji-text)] underline"
                        target="_blank"
                        rel="noopener noreferrer"
                        href={`${sku.fulfill_url}?receipt=${encodeURIComponent(order.receipt)}`}
                      >
                        前往核销
                      </a>
                    )}
              </div>
            );
          })}
        </details>
      )}
      {activation && (
        <a
          href={activation}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--moji-text)] underline"
        >
          已兑换，继续前往激活 ↗
        </a>
      )}

      {catalogState === "loading" ? (
        <p role="status">正在加载会员档位…</p>
      ) : catalogState === "error" ? (
        <p role="alert">会员档位加载失败。{retryButton}</p>
      ) : !products.length ? (
        <p>暂无可兑换的会员。</p>
      ) : (
        products.map((product) => {
          const skus = ecoSkus.filter((s) => s.product === product);
          const Icon =
            product === "moji"
              ? BookOpen
              : product === "cutout"
                ? Scissors
                : Layers;
          return (
            <section key={product} className="space-y-4">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <Icon aria-hidden size={19} />
                  {product === "moji"
                    ? "墨页"
                    : product === "cutout"
                      ? "抠图工作室"
                      : product}
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--moji-muted)]">
                  {skus.every((s) => s.accepts_wallet)
                    ? "优先使用原有会员积分，再使用钱包实付积分。赠送积分不参与兑换。"
                    : skus.every((s) => !s.accepts_wallet)
                      ? "仅支持原有会员积分，暂不支持钱包充值积分。"
                      : "各档位可用积分类型见卡片说明。"}
                </p>
              </div>
              <PlanTierGrid>
                {skus.map((sku) => (
                  <PlanTierCard
                    key={sku.sku}
                    title={sku.name}
                    badge={sku.badge}
                    featured={highlightSku === sku.sku}
                    price={String(sku.points_cost)}
                    period={"积分 / " + sku.duration_days + " 天"}
                    features={sku.description
                      .split(/\s+\+\s+/u)
                      .filter(Boolean)}
                    note={
                      skus.some((s) => s.accepts_wallet !== sku.accepts_wallet)
                        ? sku.accepts_wallet
                          ? "支持钱包实付积分"
                          : "仅限原有会员积分"
                        : undefined
                    }
                    action={
                      subToken ? (
                        <button
                          type="button"
                          disabled={redeemingSku !== null}
                          onClick={() => void handleRedeemEcosystem(sku)}
                        >
                          {redeemingSku === sku.sku
                            ? "兑换中…"
                            : "用积分兑换并前往激活"}
                        </button>
                      ) : (
                        <a href="/account/?from=memberships">登录后兑换</a>
                      )
                    }
                  />
                ))}
              </PlanTierGrid>
            </section>
          );
        })
      )}
    </div>
  );
}
