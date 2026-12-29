import {
  PlanTierCard,
  PlanTierGrid,
} from "../../components/tiers/PlanTierCard";
import { PlanBalance } from "../../components/PlanBalance";
import { CommunityGroupCard } from "../../components/CommunityGroupCard";
import { useCallback, useEffect, useRef, useState } from "react";
import { ShoppingBag, TicketPercent } from "lucide-react";
import { toast } from "sonner";
import { proxyApi, type CouponRecord, type PlanRecord } from "../../api";
import { EmptyState, SkeletonCard } from "../../components/ui";
import { type WalletQuote, showWallet, wallet } from "../../lib/wallet";
import { useWallet } from "../../lib/useWallet";
import {
  PENDING_ALIPAY_PLAN_KEY,
  type PendingAlipayPlan,
  PlanDirectCheckout,
} from "./PlanDirectCheckout";

function readQueryParam(name: string): string {
  const fromSearch = new URLSearchParams(location.search).get(name);
  if (fromSearch) return fromSearch.trim();
  const hashQuery = location.hash.includes("?")
    ? location.hash.slice(location.hash.indexOf("?") + 1)
    : "";
  return (new URLSearchParams(hashQuery).get(name) ?? "").trim();
}

export const INTENT_PLAN_STORAGE_KEY = "lilyco_intent_plan_v1";

function consumeIntendedPlan(): string {
  const fromUrl = readQueryParam("plan");
  if (fromUrl) return fromUrl;
  try {
    const saved = sessionStorage.getItem(INTENT_PLAN_STORAGE_KEY) ?? "";
    if (saved) {
      sessionStorage.removeItem(INTENT_PLAN_STORAGE_KEY);
      return saved.trim();
    }
  } catch {
    /* ignore */
  }
  return "";
}

function saveIntendedPlan(code: string) {
  try {
    sessionStorage.setItem(INTENT_PLAN_STORAGE_KEY, code);
  } catch {
    /* ignore */
  }
}

interface VpnPlansPageProps {
  subToken: string;
  plans: PlanRecord[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

type CouponCheck =
  | { status: "checking" }
  | { status: "invalid"; message: string }
  | { status: "wallet"; quotes: Record<string, WalletQuote> }
  | {
      status: "legacy";
      coupon: Pick<CouponRecord, "discount_type" | "discount_value">;
    };

export function VpnPlansPage({
  subToken,
  plans,
  loading,
  onRefresh,
}: VpnPlansPageProps) {
  const { walletStatus, walletBalance, walletError, refreshWallet } = useWallet(
    subToken,
    false,
  );
  const [couponInput, setCouponInput] = useState(() =>
    readQueryParam("coupon").toUpperCase(),
  );
  const [couponCheck, setCouponCheck] = useState<CouponCheck | null>(null);
  const couponRequest = useRef(0);
  const autoAppliedCoupon = useRef(false);
  const autoOpenedPlan = useRef(false);
  const resumedAlipay = useRef(false);
  const [checkingOut, setCheckingOut] = useState<number | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{
    plan: PlanRecord;
    points: number;
    reference: string;
    coupon: string;
  } | null>(null);
  const checkoutAttempt = useRef<{
    key: string;
    reference: string;
    points: number;
  } | null>(null);

  const canQuote =
    walletStatus &&
    walletStatus.mode !== "disabled" &&
    walletBalance &&
    !walletError;
  const couponCode = couponInput.trim().toUpperCase();

  const handleCheckCoupon = useCallback(
    async (explicitCode?: string) => {
      const targetCode = (explicitCode ?? couponCode).trim().toUpperCase();
      const firstPlan = plans[0];
      if (!targetCode || !firstPlan || (showWallet && !canQuote)) return;
      const request = ++couponRequest.current;
      setCouponCheck({ status: "checking" });
      try {
        let result: CouponCheck;
        if (showWallet) {
          const quotes = await Promise.all(
            plans.map(async ({ code }) => {
              const { data } = await wallet.price(subToken, code, targetCode);
              return [code, data] as const;
            }),
          );
          result = { status: "wallet", quotes: Object.fromEntries(quotes) };
        } else {
          const { coupon } = await proxyApi.checkCoupon(
            firstPlan.code,
            targetCode,
          );
          result = { status: "legacy", coupon };
        }
        if (couponRequest.current === request) setCouponCheck(result);
      } catch (err) {
        if (couponRequest.current !== request) return;
        const message =
          err instanceof Error ? err.message : "暂时无法验证优惠码";
        setCouponCheck({ status: "invalid", message });
      }
    },
    [canQuote, couponCode, plans, subToken],
  );

  // Auto-apply explicit `?coupon=...` OR default `WELCOME20` for first-time buyers.
  useEffect(() => {
    if (autoAppliedCoupon.current || !plans.length) return;
    if (showWallet && !canQuote) return;
    if (couponCode) {
      autoAppliedCoupon.current = true;
      void handleCheckCoupon(couponCode);
      return;
    }
    if (subToken && walletBalance && walletBalance.paid_vpn_orders === 0) {
      autoAppliedCoupon.current = true;
      setCouponInput("WELCOME20");
      void handleCheckCoupon("WELCOME20");
    }
  }, [canQuote, couponCode, handleCheckCoupon, plans.length, subToken, walletBalance]);

  // Auto-complete plan purchase if the user returned from an Alipay redirect.
  useEffect(() => {
    if (!subToken || resumedAlipay.current) return;
    const outTradeNo = readQueryParam("out_trade_no");
    let raw = "";
    try {
      raw = sessionStorage.getItem(PENDING_ALIPAY_PLAN_KEY) ?? "";
    } catch {
      return;
    }
    if (!raw) return;
    let saved: PendingAlipayPlan | null = null;
    try {
      saved = JSON.parse(raw) as PendingAlipayPlan;
    } catch {
      return;
    }
    if (!saved || Date.now() - saved.created_at > 30 * 60_000) {
      sessionStorage.removeItem(PENDING_ALIPAY_PLAN_KEY);
      return;
    }
    if (outTradeNo && outTradeNo !== saved.order_no) return;
    if (!outTradeNo) return;

    resumedAlipay.current = true;
    void (async () => {
      try {
        const { status } = await wallet.alipayCheck(subToken, saved.order_no);
        if (status !== "paid") return;
        const order = await wallet.purchase(subToken, {
          plan_code: saved.plan_code,
          coupon: saved.coupon,
          reference: saved.reference,
          max_points: saved.max_points,
        });
        sessionStorage.removeItem(PENDING_ALIPAY_PLAN_KEY);
        toast.success(
          order.data.node_delivery === "delivered"
            ? `支付成功，「${saved.plan_name}」已自动开通！`
            : `「${saved.plan_name}」已支付，节点正在同步`,
        );
        await Promise.allSettled([onRefresh(), refreshWallet()]);
      } catch (err) {
        toast.error(
          err instanceof Error
            ? `自动开通失败：${err.message}`
            : "支付宝回调自动开通失败，请查看余额",
        );
      }
    })();
  }, [onRefresh, refreshWallet, subToken]);

  const handleCheckout = useCallback(async (plan: PlanRecord) => {
    if (!subToken) {
      saveIntendedPlan(plan.code);
      toast.info("登录或 10 秒免费注册后，将自动弹出扫码支付");
      location.assign(`/account/?from=vpn&plan=${encodeURIComponent(plan.code)}`);
      return;
    }
    if (plan.code === "trial_3d" && walletBalance?.trial_used) {
      toast.info("每个账号限体验 1 次 3 天体验卡，请直接选用下方 8 折月卡或季卡");
      return;
    }
    if (showWallet && !canQuote) {
      toast.warning(
        walletError
          ? "钱包余额读取失败，请先刷新页面或前往钱包页查看"
          : "正在读取钱包余额，请稍候再点击",
      );
      return;
    }
    setCheckingOut(plan.id);
    try {
      if (showWallet) {
        const coupon = plan.code === "trial_3d" ? "" : couponCode;
        const key = `${plan.code}:${coupon}`;
        if (checkoutAttempt.current?.key !== key) {
          const quote = await wallet.price(subToken, plan.code, coupon);
          checkoutAttempt.current = {
            key,
            reference: crypto.randomUUID(),
            points: quote.data.points,
          };
        }
        setPendingConfirm({
          plan,
          points: checkoutAttempt.current.points,
          reference: checkoutAttempt.current.reference,
          coupon,
        });
        return;
      }
      throw new Error("当前仅支持钱包余额开通，请先前往钱包充值。");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "发起支付失败");
    } finally {
      setCheckingOut(null);
    }
  }, [canQuote, couponCode, subToken, walletBalance?.trial_used, walletError]);

  // If user arrived with `?plan=trial_3d` (or returned from `/account/?from=vpn&plan=...`),
  // automatically open checkout modal once signed in & wallet balance is ready.
  useEffect(() => {
    if (autoOpenedPlan.current || !subToken || !plans.length || !canQuote) return;
    if (pendingConfirm || checkingOut !== null) return;
    const targetCode = consumeIntendedPlan();
    if (!targetCode) return;
    const match = plans.find((p) => p.code === targetCode);
    if (!match) return;
    if (match.code === "trial_3d" && walletBalance?.trial_used) return;
    autoOpenedPlan.current = true;
    void handleCheckout(match);
  }, [canQuote, checkingOut, handleCheckout, pendingConfirm, plans, subToken, walletBalance?.trial_used]);

  const confirmPurchase = async () => {
    if (!pendingConfirm) return;
    const { plan, points, reference, coupon } = pendingConfirm;
    setCheckingOut(plan.id);
    try {
      const order = await wallet.purchase(subToken, {
        plan_code: plan.code,
        coupon,
        reference,
        max_points: points,
      });
      checkoutAttempt.current = null;
      setPendingConfirm(null);
      setCouponInput("");
      setCouponCheck(null);
      toast.success(
        order.data.node_delivery === "delivered"
          ? `「${plan.name}」已开通，订阅链接已即时生效`
          : `「${plan.name}」已支付，节点正在同步`,
      );
      await Promise.allSettled([onRefresh(), refreshWallet()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "发起支付失败");
      throw err;
    } finally {
      setCheckingOut(null);
    }
  };

  return (
    <div className="space-y-6 text-[var(--lyco-sys-on-surface)]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[28px] font-semibold tracking-[-0.03em] text-[var(--lyco-sys-on-surface)]">
            选择适合你的 AI 专线方案
          </h2>
          <p className="mt-1 text-sm text-[var(--lyco-sys-on-surface-variant)]">
            新客可先 ¥1.9 体验 3 天真 AI 专线（日本 87ms + 美国），满意再买月卡立享首单 8 折；微信 / 支付宝一步扫码，10 秒自动开通。
          </p>
        </div>
        <form
          className="w-72 max-w-full space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            void handleCheckCoupon();
          }}
        >
          <label
            htmlFor="coupon-code"
            className="block text-sm font-medium text-[var(--lyco-sys-on-surface)]"
          >
            优惠码
          </label>
          <div className="flex items-center gap-2 rounded-full border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-control)] p-1 pl-3.5 focus-within:border-[var(--lyco-sys-focus-ring)]">
            <TicketPercent
              className="h-3.5 w-3.5 shrink-0 text-[var(--lyco-sys-on-surface-variant)]"
              aria-hidden="true"
            />
            <input
              id="coupon-code"
              value={couponInput}
              onChange={(event) => {
                couponRequest.current += 1;
                setCouponInput(event.target.value);
                setCouponCheck(null);
              }}
              placeholder="WELCOME20 / BACK70"
              maxLength={64}
              autoComplete="off"
              spellCheck={false}
              disabled={checkingOut !== null}
              aria-describedby="coupon-status"
              className="min-h-11 min-w-0 flex-1 bg-transparent font-mono text-base text-[var(--lyco-sys-on-surface)] uppercase placeholder:text-[var(--lyco-sys-on-surface-muted)] outline-none"
            />
            <button
              type="submit"
              disabled={
                !couponCode ||
                !plans.length ||
                checkingOut !== null ||
                couponCheck?.status === "checking" ||
                (showWallet && !canQuote)
              }
              className="min-h-11 shrink-0 rounded-full bg-[var(--lyco-sys-surface-container-high)] px-3.5 text-sm font-medium text-[var(--lyco-sys-on-surface)] transition hover:bg-[var(--lyco-sys-hover)] disabled:opacity-50"
            >
              {couponCheck?.status === "checking" ? "验证中…" : "验证"}
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p
              id="coupon-status"
              role="status"
              className={
                couponCheck?.status === "invalid"
                  ? "text-sm text-[var(--lyco-sys-warning)]"
                  : "text-sm text-[var(--lyco-sys-on-surface-variant)]"
              }
            >
              {couponCheck?.status === "invalid"
                ? couponCheck.message
                : couponCheck?.status === "wallet" ||
                    couponCheck?.status === "legacy"
                  ? "优惠码可用，套餐已显示折后价格，可直接扫码直购。"
                  : "新客 8 折码 WELCOME20，老客回归 7 折码 BACK70。"}
            </p>
            {couponCheck?.status !== "wallet" && couponCheck?.status !== "legacy" && (
              <button
                type="button"
                disabled={!plans.length || checkingOut !== null || (showWallet && !canQuote)}
                onClick={() => {
                  setCouponInput("WELCOME20");
                  void handleCheckCoupon("WELCOME20");
                }}
                className="rounded-full border border-[var(--lyco-sys-accent)] bg-[var(--lyco-sys-accent-container)] px-2.5 py-0.5 text-xs font-semibold text-[var(--lyco-sys-on-accent-container)] transition hover:opacity-90 disabled:opacity-50"
              >
                一键领 8 折 WELCOME20
              </button>
            )}
          </div>
        </form>
      </div>

      <PlanBalance
        signedIn={!!subToken}
        balance={walletBalance?.paid_balance}
      />
      {loading && plans.length === 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : plans.length === 0 ? (
        <EmptyState
          title="暂无可购套餐"
          description="管理员尚未上架套餐，请稍后再试"
          icon={<ShoppingBag className="h-5 w-5" />}
        />
      ) : (
        <PlanTierGrid>
          {plans.map((plan) => {
            const isTrial = plan.code === "trial_3d";
            const trialUsed = isTrial && Boolean(walletBalance?.trial_used);
            const walletQuote =
              !isTrial && couponCheck?.status === "wallet"
                ? couponCheck.quotes[plan.code]
                : undefined;
            const couponPreview =
              !isTrial && couponCheck?.status === "legacy"
                ? couponCheck.coupon
                : null;
            // Show first-order 20% off preview for logged-out visitors too (except ¥1.9 trial).
            const guestWelcomePrice =
              !subToken && !isTrial ? Number((plan.price_cny * 0.8).toFixed(2)) : null;
            const discountedPrice = walletQuote
              ? walletQuote.amount_fen / 100
              : couponPreview
                ? couponPreview.discount_type === "fixed"
                  ? Math.max(
                      0.01,
                      plan.price_cny - couponPreview.discount_value,
                    )
                  : Math.max(
                      0.01,
                      plan.price_cny * (1 - couponPreview.discount_value / 100),
                    )
                : guestWelcomePrice;

            return (
              <PlanTierCard
                key={plan.id}
                title={plan.name}
                featured={plan.featured || (isTrial && !trialUsed && (!subToken || walletBalance?.paid_vpn_orders === 0))}
                badge={
                  isTrial
                    ? trialUsed
                      ? "已体验"
                      : "新客破冰 · 限 1 次"
                    : plan.featured
                      ? "主推爆款"
                      : guestWelcomePrice !== null
                        ? "新客首单 8 折"
                        : undefined
                }
                description={plan.tagline}
                price={
                  discountedPrice !== null
                    ? "¥" + discountedPrice.toFixed(2)
                    : "¥" + plan.price_cny
                }
                previousPrice={
                  discountedPrice !== null ? "¥" + plan.price_cny : undefined
                }
                period={"/ " + plan.duration_days + " 天"}
                note={
                  isTrial
                    ? "19 积分 · 微信/支付宝扫码 10 秒开通（不含续费扣款）"
                    : walletQuote
                      ? "已自动享 8 折（" + walletQuote.points + " 积分）· 扫码一步直购"
                      : guestWelcomePrice !== null
                        ? "登录自动享新客 8 折 WELCOME20 · 扫码一步直购"
                        : "支持微信扫码 / 支付宝一步直购"
                }
                features={[
                  "流量额度 " + plan.traffic_gb + " GB",
                  "峰值速率 " +
                    (plan.speed_limit_mbps === 0
                      ? "不限速"
                      : plan.speed_limit_mbps + " Mbps"),
                  isTrial
                    ? "全量解锁日本 87ms + 美国 AI 专线 · 实测 ChatGPT / Claude / Gemini"
                    : "日本 87ms + 美国低风控节点 · AI & Steam 分流",
                ]}
                action={
                  showWallet && !subToken ? (
                    <a
                      href={`/account/?from=vpn&plan=${encodeURIComponent(plan.code)}`}
                      onClick={() => saveIntendedPlan(plan.code)}
                    >
                      {isTrial ? "¥1.9 立即体验 →" : "登录享 8 折直购 →"}
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled={
                        trialUsed ||
                        checkingOut !== null ||
                        couponCheck?.status === "checking"
                      }
                      onClick={() => void handleCheckout(plan)}
                    >
                      {trialUsed
                        ? "已体验过（限 1 次）"
                        : checkingOut === plan.id
                          ? "处理中…"
                          : isTrial
                            ? "¥1.9 微信/支付宝体验"
                            : "立即开通"}
                    </button>
                  )
                }
              />
            );
          })}
        </PlanTierGrid>
      )}

      <CommunityGroupCard />

      {!subToken && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-success-container)] p-4 text-sm text-[var(--lyco-sys-on-success-container)]">
          <div>
            <p className="font-semibold">尚未登录 Lilyco 账号</p>
            <p className="mt-0.5 opacity-85">
              请先登录或用邮箱验证码免费注册账号，即可微信 / 支付宝扫码一步直购套餐。
            </p>
          </div>
          <a
            href="/account/?from=vpn"
            className="inline-flex min-h-11 items-center rounded-xl bg-[var(--lyco-sys-primary)] px-4 font-semibold text-[var(--lyco-sys-on-primary)] hover:bg-[var(--lyco-sys-primary-hover)]"
          >
            登录 / 注册 →
          </a>
        </section>
      )}

      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="vpn-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-dialog)] p-5 text-[var(--lyco-sys-on-surface)] shadow-2xl">
            <h3 id="vpn-confirm-title" className="text-lg font-semibold">
              开通「{pendingConfirm.plan.name}」
            </h3>
            <p className="text-sm text-[var(--lyco-sys-on-surface-variant)]">
              套餐需{" "}
              <strong className="text-[var(--lyco-sys-on-surface)]">
                {pendingConfirm.points}
              </strong>{" "}
              积分（折合 ¥{(pendingConfirm.points / 10).toFixed(2)}，当前实付余额：
              <strong className="text-[var(--lyco-sys-on-surface)]">
                {walletBalance?.paid_balance ?? 0}
              </strong>
              ）。
            </p>
            {(walletBalance?.paid_balance ?? 0) < pendingConfirm.points ? (
              <PlanDirectCheckout
                token={subToken}
                walletStatus={walletStatus}
                planCode={pendingConfirm.plan.code}
                planName={pendingConfirm.plan.name}
                coupon={pendingConfirm.coupon}
                purchaseReference={pendingConfirm.reference}
                totalPoints={pendingConfirm.points}
                currentBalance={walletBalance?.paid_balance ?? 0}
                onPaid={confirmPurchase}
                onCancel={() => setPendingConfirm(null)}
              />
            ) : (
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  disabled={checkingOut !== null}
                  className="min-h-11 rounded-xl border border-[var(--lyco-sys-outline-variant)] px-4 text-sm text-[var(--lyco-sys-on-surface)] hover:bg-[var(--lyco-sys-hover)] disabled:opacity-50"
                  onClick={() => setPendingConfirm(null)}
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={checkingOut !== null}
                  className="min-h-11 rounded-xl bg-[var(--lyco-sys-primary)] px-4 text-sm font-semibold text-[var(--lyco-sys-on-primary)] hover:bg-[var(--lyco-sys-primary-hover)] disabled:opacity-50"
                  onClick={() => void confirmPurchase().catch(() => {})}
                >
                  {checkingOut !== null ? "正在开通…" : "确认余额开通"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
