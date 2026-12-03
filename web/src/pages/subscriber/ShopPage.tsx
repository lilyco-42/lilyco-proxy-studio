import { useState } from "react";
import { Check, ShoppingBag, TicketPercent } from "lucide-react";
import { toast } from "sonner";
import { proxyApi, type PlanRecord } from "../../api";
import type { RoutePath } from "../../lib/router";
import { EmptyState, SkeletonCard } from "../../components/ui";

interface ShopPageProps {
  subToken: string;
  plans: PlanRecord[];
  loading: boolean;
  onNavigate: (path: RoutePath) => void;
  onRefresh: () => Promise<void>;
}

export function ShopPage({ subToken, plans, loading, onNavigate, onRefresh }: ShopPageProps) {
  const [couponInput, setCouponInput] = useState("");
  const [couponPreview, setCouponPreview] = useState<{
    code: string;
    discount_type: string;
    discount_value: number;
  } | null>(null);
  const [checkingOut, setCheckingOut] = useState<number | null>(null);

  const handleCheckCoupon = async () => {
    const code = couponInput.trim();
    const firstPlan = plans[0];
    if (!code || !firstPlan) return;
    try {
      const res = await proxyApi.checkCoupon(firstPlan.code, code);
      setCouponPreview({
        code: res.coupon.code,
        discount_type: res.coupon.discount_type,
        discount_value: res.coupon.discount_value,
      });
      toast.success(
        `优惠码 ${res.coupon.code} 可用（${
          res.coupon.discount_type === "fixed"
            ? `立减 ¥${res.coupon.discount_value}`
            : `享 ${(10 - res.coupon.discount_value / 10).toFixed(1)} 折`
        }）`,
      );
    } catch (err) {
      setCouponPreview(null);
      toast.error(err instanceof Error ? err.message : "优惠码无效");
    }
  };

  const handleCheckout = async (plan: PlanRecord) => {
    setCheckingOut(plan.id);
    try {
      const alipay = await proxyApi.createAlipayCheckout(subToken, plan.code, couponInput);
      toast.success(`正在跳转支付宝收银台（¥${alipay.amount_cny.toFixed(2)}）`, {
        description: `订单号 ${alipay.order_no} · 支付成功后自动到账流量与天数`,
      });
      setCouponInput("");
      setCouponPreview(null);
      window.location.href = alipay.pay_url;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "发起支付宝支付失败");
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
        <div className="flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#171717] p-1 pl-3.5">
          <TicketPercent className="h-3.5 w-3.5 text-[#8e8e8e]" />
          <input
            value={couponInput}
            onChange={(e) => {
              setCouponInput(e.target.value);
              setCouponPreview(null);
            }}
            placeholder="优惠码（如 WELCOME20）"
            className="w-40 bg-transparent font-mono text-xs text-[#ececec] uppercase placeholder:text-[#737373] outline-none"
          />
          <button
            type="button"
            onClick={() => void handleCheckCoupon()}
            className="rounded-full bg-white/[0.1] px-3.5 py-1.5 text-xs font-medium text-[#ececec] transition hover:bg-white/[0.18]"
          >
            验证
          </button>
        </div>
      </div>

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
            const discountedPrice = couponPreview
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

                  <button
                    type="button"
                    disabled={checkingOut === plan.id}
                    onClick={() => void handleCheckout(plan)}
                    className={`mt-6 w-full rounded-full py-2.5 text-[13px] font-medium transition disabled:opacity-50 ${
                      plan.featured
                        ? "bg-white text-[#171717] hover:bg-[#e3e3e3]"
                        : "border border-white/[0.14] bg-transparent text-[#ececec] hover:bg-white/[0.06]"
                    }`}
                  >
                    {checkingOut === plan.id ? "创建订单中…" : "立即开通"}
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
