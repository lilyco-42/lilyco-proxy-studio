import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ShoppingBag, TicketPercent } from "lucide-react";
import { toast } from "sonner";
import { proxyApi, type CouponRecord, type PlanRecord } from "../../api";
import type { RoutePath } from "../../lib/router";
import { EmptyState, SkeletonCard } from "../../components/ui";
import { type WalletBalance, type WalletQuote, type WalletStatus, showWallet, wallet } from "../../lib/wallet";
import { WalletTopup } from "./WalletTopup";

interface ShopPageProps {
  subToken: string;
  plans: PlanRecord[];
  loading: boolean;
  onNavigate: (path: RoutePath) => void;
  onRefresh: () => Promise<void>;
}

type CouponCheck =
  | { status: "checking" }
  | { status: "invalid"; message: string }
  | { status: "wallet"; quotes: Record<string, WalletQuote> }
  | { status: "legacy"; coupon: Pick<CouponRecord, "discount_type" | "discount_value"> };

export function ShopPage({ subToken, plans, loading, onNavigate, onRefresh }: ShopPageProps) {
  const [couponInput, setCouponInput] = useState("");
  const [couponCheck, setCouponCheck] = useState<CouponCheck | null>(null);
  const couponRequest = useRef(0);
  const [checkingOut, setCheckingOut] = useState<number | null>(null);
  const [walletStatus, setWalletStatus] = useState<WalletStatus | null>(null);
  const [walletBalance, setWalletBalance] = useState<WalletBalance | null>(null);
  const [walletError, setWalletError] = useState(false);
  const checkoutAttempt = useRef<{ key: string; reference: string; points: number } | null>(null);

  const refreshWallet = useCallback(async () => {
    if (!showWallet) return;
    const status = await wallet.status();
    setWalletStatus(status);
    const balance = status.mode !== "disabled" && subToken ? await wallet.balance(subToken) : null;
    setWalletBalance(balance);
  }, [subToken]);

  useEffect(() => {
    couponRequest.current += 1;
    setCouponCheck(null);
    if (!showWallet) return;
    let mounted = true;
    setWalletError(false);
    setWalletBalance(null);
    checkoutAttempt.current = null;
    void wallet.status().then(async (status) => {
      const balance = status.mode !== "disabled" && subToken ? await wallet.balance(subToken) : null;
      if (mounted) {
        setWalletStatus(status);
        setWalletBalance(balance);
      }
    }).catch(() => { if (mounted) setWalletError(true); });
    return () => { mounted = false; };
  }, [subToken]);

  const canQuote = walletStatus && walletStatus.mode !== "disabled" && walletBalance && !walletError;
  const couponCode = couponInput.trim().toUpperCase();

  const handleCheckCoupon = async () => {
    const firstPlan = plans[0];
    if (!couponCode || !firstPlan || (showWallet && !canQuote)) return;
    const request = ++couponRequest.current;
    setCouponCheck({ status: "checking" });
    try {
      let result: CouponCheck;
      if (showWallet) {
        const quotes = await Promise.all(plans.map(async ({ code }) => {
          const { data } = await wallet.price(subToken, code, couponCode);
          return [code, data] as const;
        }));
        result = { status: "wallet", quotes: Object.fromEntries(quotes) };
      } else {
        const { coupon } = await proxyApi.checkCoupon(firstPlan.code, couponCode);
        result = { status: "legacy", coupon };
      }
      if (couponRequest.current === request) setCouponCheck(result);
    } catch (err) {
      if (couponRequest.current !== request) return;
      const message = err instanceof Error ? err.message : "暂时无法验证优惠码";
      setCouponCheck({ status: "invalid", message });
    }
  };

  const handleCheckout = async (plan: PlanRecord) => {
    setCheckingOut(plan.id);
    try {
      if (showWallet) {
        const coupon = couponCode;
        const key = `${plan.code}:${coupon}`;
        if (checkoutAttempt.current?.key !== key) {
          const quote = await wallet.price(subToken, plan.code, coupon);
          if (!window.confirm(`使用 ${quote.data.points} 个实付积分兑换「${plan.name}」？`)) return;
          checkoutAttempt.current = { key, reference: crypto.randomUUID(), points: quote.data.points };
        }
        const order = await wallet.purchase(subToken, {
          plan_code: plan.code,
          coupon,
          reference: checkoutAttempt.current.reference,
          max_points: checkoutAttempt.current.points,
        });
        checkoutAttempt.current = null;
        setCouponInput("");
        setCouponCheck(null);
        toast.success(order.data.node_delivery === "delivered" ? "套餐已开通" : "套餐已支付，节点正在同步");
        await Promise.allSettled([onRefresh(), refreshWallet()]);
        return;
      }
      throw new Error("当前仅支持钱包余额开通，请先在下方充值。");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "发起支付失败");
    } finally {
      setCheckingOut(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#ececec]">
            选择适合你的方案
          </h2>
          <p className="mt-1 text-sm text-[#9b9b9b]">
            全协议自动适配，游戏低延迟专线，随时扩容续费
          </p>
        </div>
        <form className="w-72 max-w-full space-y-2" onSubmit={(event) => {
          event.preventDefault();
          void handleCheckCoupon();
        }}>
          <label htmlFor="coupon-code" className="block text-sm font-medium text-[#ececec]">优惠码</label>
          <div className="flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#171717] p-1 pl-3.5 focus-within:border-white/40">
            <TicketPercent className="h-3.5 w-3.5 shrink-0 text-[#8e8e8e]" aria-hidden="true" />
            <input
              id="coupon-code"
              value={couponInput}
              onChange={(event) => {
                couponRequest.current += 1;
                setCouponInput(event.target.value);
                setCouponCheck(null);
              }}
              placeholder="WELCOME20"
              maxLength={64}
              autoComplete="off"
              spellCheck={false}
              disabled={checkingOut !== null}
              aria-describedby="coupon-status"
              className="min-h-11 min-w-0 flex-1 bg-transparent font-mono text-base text-[#ececec] uppercase placeholder:text-[#737373] outline-none"
            />
            <button type="submit"
              disabled={!couponCode || !plans.length || checkingOut !== null ||
                couponCheck?.status === "checking" || (showWallet && !canQuote)}
              className="min-h-11 shrink-0 rounded-full bg-white/[0.1] px-3.5 text-sm font-medium text-[#ececec] transition hover:bg-white/[0.18] disabled:opacity-50">
              {couponCheck?.status === "checking" ? "验证中…" : "验证"}
            </button>
          </div>
          <p id="coupon-status" role="status"
            className={couponCheck?.status === "invalid" ? "text-sm text-amber-300" : "text-sm text-[#b4b4b4]"}>
            {couponCheck?.status === "invalid" ? couponCheck.message
              : couponCheck?.status === "wallet" || couponCheck?.status === "legacy"
                ? "优惠码可用，套餐已显示折后价格。"
                : "WELCOME20 的末位是数字 0。"}
          </p>
        </form>
      </div>

      {showWallet && (walletError ? (
        <p role="status" className="text-sm text-[#f5c266]">暂时无法读取钱包状态，请稍后刷新。</p>
      ) : (
        <WalletTopup key={subToken} token={subToken} status={walletStatus}
          balance={walletBalance} onRefresh={refreshWallet} />
      ))}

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
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {plans.map((plan) => {
            const walletQuote = couponCheck?.status === "wallet" ? couponCheck.quotes[plan.code] : undefined;
            const couponPreview = couponCheck?.status === "legacy" ? couponCheck.coupon : null;
            const discountedPrice = walletQuote ? walletQuote.amount_fen / 100 : couponPreview
              ? couponPreview.discount_type === "fixed"
                ? Math.max(0.01, plan.price_cny - couponPreview.discount_value)
                : Math.max(0.01, plan.price_cny * (1 - couponPreview.discount_value / 100))
              : null;

            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-3xl border p-6 transition ${
                  plan.featured
                    ? "border-white/25 bg-[#2a2a2a]"
                    : "border-white/[0.08] bg-[#1b1b1b]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold tracking-[-0.01em] text-[#ececec]">
                      {plan.name}
                    </h3>
                    {plan.featured && (
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#ececec]">
                        推荐
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#9b9b9b]">{plan.tagline}</p>

                  <div className="mt-6 flex items-baseline gap-1.5">
                    {discountedPrice !== null ? (
                      <>
                        <span className="font-mono text-3xl font-semibold tracking-tight text-[#10a37f] tabular-nums">
                          ¥{discountedPrice.toFixed(2)}
                        </span>
                        <span className="font-mono text-xs text-[#737373] line-through tabular-nums">
                          ¥{plan.price_cny}
                        </span>
                      </>
                    ) : (
                      <span className="font-mono text-3xl font-semibold tracking-tight text-[#ececec] tabular-nums">
                        ¥{plan.price_cny}
                      </span>
                    )}
                    <span className="text-xs text-[#8e8e8e]">/ {plan.duration_days} 天</span>
                  </div>

                  {walletQuote && (
                    <p className="mt-2 text-sm text-[#b4b4b4]">折后 {walletQuote.points} 实付积分</p>
                  )}

                  <button
                    type="button"
                    disabled={checkingOut !== null || couponCheck?.status === "checking" || (showWallet && !canQuote)}
                    onClick={() => void handleCheckout(plan)}
                    className={`mt-6 w-full rounded-full py-2.5 text-[13px] font-medium transition disabled:opacity-50 ${
                      plan.featured
                        ? "bg-white text-[#171717] hover:bg-[#e3e3e3]"
                        : "border border-white/[0.14] bg-transparent text-[#ececec] hover:bg-white/[0.06]"
                    }`}
                  >
                    {checkingOut === plan.id ? "创建订单中…" : showWallet ? "用钱包开通" : "立即开通"}
                  </button>

                  <ul className="mt-6 space-y-3 border-t border-white/[0.06] pt-5 text-[13px] text-[#b4b4b4]">
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 shrink-0 text-[#ececec]" />
                      <span>
                        流量额度 <strong className="font-medium text-[#ececec]">{plan.traffic_gb} GB</strong>
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 shrink-0 text-[#ececec]" />
                      <span>
                        峰值速率{" "}
                        <strong className="font-medium text-[#ececec]">
                          {plan.speed_limit_mbps === 0 ? "不限速" : `${plan.speed_limit_mbps} Mbps`}
                        </strong>
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 shrink-0 text-[#ececec]" />
                      <span>全节点自动测速 + 游戏低延迟分流</span>
                    </li>
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
