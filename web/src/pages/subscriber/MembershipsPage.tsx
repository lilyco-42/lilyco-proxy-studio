import {
  PlanTierCard,
  PlanTierGrid,
} from "../../components/tiers/PlanTierCard";
import { PlanBalance } from "../../components/PlanBalance";
import { StorefrontShelf } from "../../components/StorefrontShelf";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Scissors, Layers, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { API_BASE } from "../../api";
import { useWallet } from "../../lib/useWallet";
import { PlanDirectCheckout } from "./PlanDirectCheckout";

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
  const { ecoPoints, setEcoPoints, walletStatus, walletBalance, refreshWallet } = useWallet(subToken, true);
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
  const [pendingSku, setPendingSku] = useState<EcosystemSku | null>(null);
  const autoOpenedSku = useRef(false);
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

  const requestRedeemEcosystem = (sku: EcosystemSku) => {
    if (!subToken) {
      toast.info("登录或 10 秒免费注册后，将自动弹出微信/支付宝扫码支付");
      location.assign(`/account/?from=memberships&sku=${encodeURIComponent(sku.sku)}`);
      return;
    }
    setPendingSku(sku);
  };

  useEffect(() => {
    if (autoOpenedSku.current || !subToken || !highlightSku || !ecoSkus.length) return;
    const match = ecoSkus.find((s) => s.sku === highlightSku);
    if (!match) return;
    autoOpenedSku.current = true;
    setPendingSku(match);
  }, [ecoSkus, highlightSku, subToken]);

  const handleRedeemEcosystem = async (sku: EcosystemSku, rethrow = false) => {
    if (!subToken) return;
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
      setPendingSku(null);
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
      if (rethrow) throw err;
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
    <div className="space-y-6 text-[var(--lyco-sys-on-surface)]">
      <div>
        <h2 className="text-[28px] font-semibold tracking-tight text-[var(--lyco-sys-on-surface)]">
          选择应用会员
        </h2>
        <p className="mt-1 text-sm text-[var(--lyco-sys-on-surface-variant)]">
          按应用兑换，完成后前往对应应用激活。
          {rate && "¥1 = " + rate + " 积分。"}
        </p>
      </div>
      <PlanBalance signedIn={!!subToken} membership balance={ecoPoints} />
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--lyco-sys-accent)] bg-[var(--lyco-sys-accent-container)] px-4 py-3.5 text-sm text-[var(--lyco-sys-on-accent-container)]">
        <div>
          <p className="font-semibold">
            同时需要 ChatGPT / Claude / 海外漫画图床加速？
          </p>
          <p className="mt-0.5 text-xs opacity-90">
            新客专享 ¥1.9 体验 3 天日本 87ms 真 AI 专线（10GB），微信 / 支付宝扫码 10 秒开通，满意再买月卡自动享 8 折。
          </p>
        </div>
        <a
          href="#/vpn/plans?plan=trial_3d"
          className="inline-flex min-h-9 shrink-0 items-center rounded-full bg-[var(--lyco-sys-primary)] px-4 text-xs font-semibold text-[var(--lyco-sys-on-primary)] no-underline"
        >
          ¥1.9 体验 AI 专线 →
        </a>
      </section>
      <StorefrontShelf
        subToken={subToken}
        walletStatus={walletStatus}
        paidBalance={walletBalance?.paid_balance ?? ecoPoints ?? 0}
        onPurchased={() => void refreshWallet()}
      />
      {ordersError && <p role="alert">兑换记录加载失败。{retryButton}</p>}
      {orders.length > 0 && (
        <details className="rounded-xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container-low)] p-4 text-sm text-[var(--lyco-sys-on-surface)]">
          <summary className="cursor-pointer font-medium">会员兑换记录与激活入口</summary>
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
                        className="text-[var(--lyco-sys-link)] underline"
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
          className="text-[var(--lyco-sys-link)] underline"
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
            product === "ai"
              ? Sparkles
              : product === "moji"
                ? BookOpen
                : product === "cutout"
                  ? Scissors
                  : Layers;
          return (
            <section key={product} className="space-y-4">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <Icon aria-hidden size={19} />
                  {product === "ai"
                    ? "AI 对话 + 绘图会员（国内免代理浏览器直连）"
                    : product === "moji"
                      ? "墨页漫画会员"
                      : product === "cutout"
                        ? "抠图工作室"
                        : product}
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--lyco-sys-on-surface-variant)]">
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
                    price={"¥" + (sku.points_cost / 10).toFixed(sku.points_cost % 10 === 0 ? 0 : 1)}
                    period={"/ " + sku.duration_days + " 天（" + sku.points_cost + " 积分）"}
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
                          onClick={() => requestRedeemEcosystem(sku)}
                        >
                          {redeemingSku === sku.sku
                            ? "处理中…"
                            : sku.accepts_wallet
                              ? "立即开通 / 兑换"
                              : "用积分兑换并前往激活"}
                        </button>
                      ) : (
                        <a href={`/account/?from=memberships&sku=${encodeURIComponent(sku.sku)}`}>
                          登录微信/支付宝一步直购 →
                        </a>
                      )
                    }
                  />
                ))}
              </PlanTierGrid>
            </section>
          );
        })
      )}

      {!subToken && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-success-container)] p-4 text-sm text-[var(--lyco-sys-on-success-container)]">
          <div>
            <p className="font-semibold">尚未登录 Lilyco 账号</p>
            <p className="mt-0.5 opacity-85">
              请先登录或用邮箱验证码注册账号，即可使用积分兑换应用会员。
            </p>
          </div>
          <a
            href="/account/?from=memberships"
            className="inline-flex min-h-11 items-center rounded-xl bg-[var(--lyco-sys-primary)] px-4 font-semibold text-[var(--lyco-sys-on-primary)] hover:bg-[var(--lyco-sys-primary-hover)]"
          >
            登录 / 注册 →
          </a>
        </section>
      )}

      {pendingSku && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="member-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-dialog)] p-5 text-[var(--lyco-sys-on-surface)] shadow-2xl">
            <h3 id="member-confirm-title" className="text-lg font-semibold">
              开通「{pendingSku.name}」
            </h3>
            <p className="text-sm text-[var(--lyco-sys-on-surface-variant)]">
              本次需{" "}
              <strong className="text-[var(--lyco-sys-on-surface)]">
                {pendingSku.points_cost}
              </strong>{" "}
              积分（折合 ¥{(pendingSku.points_cost / 10).toFixed(2)}，有效期{" "}
              {pendingSku.duration_days} 天；当前余额：
              <strong className="text-[var(--lyco-sys-on-surface)]">
                {walletBalance?.paid_balance ?? ecoPoints ?? 0}
              </strong>
              ）。
            </p>
            {pendingSku.accepts_wallet &&
            (walletBalance?.paid_balance ?? ecoPoints ?? 0) <
              pendingSku.points_cost ? (
              <PlanDirectCheckout
                token={subToken}
                walletStatus={walletStatus}
                planCode={pendingSku.sku}
                planName={pendingSku.name}
                coupon=""
                purchaseReference={
                  redeemKeys.current.get(pendingSku.sku) ?? pendingSku.sku
                }
                totalPoints={pendingSku.points_cost}
                currentBalance={walletBalance?.paid_balance ?? ecoPoints ?? 0}
                actionVerb="兑换激活"
                onPaid={async () => {
                  await handleRedeemEcosystem(pendingSku, true);
                }}
                onCancel={() => setPendingSku(null)}
              />
            ) : (
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  disabled={redeemingSku !== null}
                  className="min-h-11 rounded-xl border border-[var(--lyco-sys-outline-variant)] px-4 text-sm text-[var(--lyco-sys-on-surface)] hover:bg-[var(--lyco-sys-hover)] disabled:opacity-50"
                  onClick={() => setPendingSku(null)}
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={redeemingSku !== null}
                  className="min-h-11 rounded-xl bg-[var(--lyco-sys-primary)] px-4 text-sm font-semibold text-[var(--lyco-sys-on-primary)] hover:bg-[var(--lyco-sys-primary-hover)] disabled:opacity-50"
                  onClick={() => void handleRedeemEcosystem(pendingSku)}
                >
                  {redeemingSku !== null ? "兑换中…" : "确认兑换"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
