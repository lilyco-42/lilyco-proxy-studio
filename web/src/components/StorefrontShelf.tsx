import { useEffect, useRef, useState } from "react";
import { Check, Sparkles, Tag, Ticket, Wallet } from "lucide-react";
import { toast } from "sonner";
import { API_BASE } from "../api";
import { type WalletStatus } from "../lib/wallet";
import { PlanDirectCheckout } from "../pages/subscriber/PlanDirectCheckout";

interface StoreSku {
  id: number;
  sku_code: string;
  name: string;
  badge: string;
  price_cny: number;
  promo_price_cny: number | null;
  unit_list_cny: number;
  unit_effective_cny: number;
  promo_active: boolean;
  points_price: number;
  fulfillment_type: string;
  in_stock: boolean;
}

interface StoreProduct {
  id: number;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  category: string;
  skus: StoreSku[];
}

interface AutoPromo {
  id: number;
  name: string;
  min_amount_cny: number;
}

interface QuoteResult {
  sku_code: string;
  product_name: string;
  sku_name: string;
  list_price_cny: number;
  promo_price_cny: number;
  auto_discount_cny: number;
  coupon_discount_cny: number;
  discount_cny: number;
  final_price_cny: number;
  final_points: number;
  bonus_points: number;
  coupon_code: string;
  coupon_error: string | null;
  applied_promotions: { name: string; discount_cny: number; bonus_points: number }[];
}

const CATEGORY_LABELS: Record<string, string> = {
  all: "全部特惠",
  bundle: "组合套餐",
  ai: "AI 绘图",
  music: "音乐",
  comic: "漫画",
  vpn: "专线",
  points: "积分包",
};

export function StorefrontShelf({
  subToken,
  walletStatus = null,
  paidBalance = 0,
  onPurchased,
}: {
  subToken: string;
  walletStatus?: WalletStatus | null;
  paidBalance?: number;
  onPurchased?: () => void;
}) {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [autoPromos, setAutoPromos] = useState<AutoPromo[]>([]);
  const [category, setCategory] = useState("all");
  const [selectedSku, setSelectedSku] = useState<StoreSku | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [buying, setBuying] = useState(false);
  const checkoutKeyRef = useRef<{ sig: string; key: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void fetch(`${API_BASE}/api/v1/store/catalog`, { signal: controller.signal, cache: "no-store" })
      .then((r) => r.json())
      .then((d: { ok?: boolean; products?: StoreProduct[]; auto_promotions?: AutoPromo[] }) => {
        if (controller.signal.aborted || !d?.ok) return;
        setProducts(Array.isArray(d.products) ? d.products : []);
        setAutoPromos(Array.isArray(d.auto_promotions) ? d.auto_promotions : []);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const requestQuote = async (sku: StoreSku, code: string) => {
    setQuoting(true);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (subToken) headers.Authorization = `Bearer ${subToken.trim()}`;
      const res = await fetch(`${API_BASE}/api/v1/store/quote`, {
        method: "POST",
        headers,
        body: JSON.stringify({ sku_code: sku.sku_code, quantity: 1, coupon_code: code.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; quote?: QuoteResult; message?: string };
      if (!res.ok || !data?.ok || !data.quote) throw new Error(data?.message || "试算失败");
      setQuote(data.quote);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "价格试算失败");
    } finally {
      setQuoting(false);
    }
  };

  const openCheckout = (sku: StoreSku) => {
    setSelectedSku(sku);
    setQuote(null);
    void requestQuote(sku, couponInput);
  };

  const confirmCheckout = async (rethrow = false) => {
    if (!selectedSku) return;
    if (!subToken) {
      toast.info("请先登录或注册账号后再购买");
      location.assign("/account/?from=memberships");
      return;
    }
    const sig = `${selectedSku.sku_code}:${couponInput.trim().toUpperCase()}`;
    if (checkoutKeyRef.current?.sig !== sig) {
      checkoutKeyRef.current = { sig, key: crypto.randomUUID() };
    }
    setBuying(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/store/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${subToken.trim()}`,
        },
        body: JSON.stringify({
          sku_code: selectedSku.sku_code,
          quantity: 1,
          coupon_code: couponInput.trim(),
          idempotency_key: checkoutKeyRef.current.key,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; order?: { order_no: string; fulfillment_status: string } };
      if (!res.ok || !data?.ok) {
        throw new Error(data?.message || `下单失败 (${res.status})`);
      }
      checkoutKeyRef.current = null;
      toast.success(`购买成功！订单号 ${data.order?.order_no}，权益已自动发放`);
      setSelectedSku(null);
      setQuote(null);
      onPurchased?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "下单失败");
      if (rethrow) throw e;
    } finally {
      setBuying(false);
    }
  };

  if (products.length === 0) return null;

  const categories = ["all", ...Array.from(new Set(products.map((p) => p.category)))];
  const visible = category === "all" ? products : products.filter((p) => p.category === category);

  return (
    <section className="space-y-4 rounded-2xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container-low)] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-semibold text-[var(--lyco-sys-on-surface)]">
            <Sparkles className="h-4 w-4 text-[var(--lyco-sys-accent)]" />
            精选特惠货架（支持满减 & 优惠码）
          </h3>
          <p className="mt-0.5 text-xs text-[var(--lyco-sys-on-surface-variant)]">
            统一 SPU/SKU 实时算价与自动发货，支持输入渠道折扣码（如 <code className="font-mono">WELCOME20</code> / <code className="font-mono">XHS20</code> / <code className="font-mono">X20</code>）
          </p>
        </div>
        {autoPromos.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {autoPromos.map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--lyco-sys-success-container)] px-3 py-1 text-xs font-semibold text-[var(--lyco-sys-on-success-container)]"
              >
                <Tag className="h-3 w-3" />
                {p.name}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {categories.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-9 rounded-full border px-3.5 text-xs font-semibold transition ${
                active
                  ? "border-[var(--lyco-sys-primary)] bg-[var(--lyco-sys-primary)] text-[var(--lyco-sys-on-primary)]"
                  : "border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface)] text-[var(--lyco-sys-on-surface-variant)] hover:text-[var(--lyco-sys-on-surface)]"
              }`}
            >
              {CATEGORY_LABELS[cat] ?? cat}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {visible.flatMap((prod) =>
          prod.skus.map((sku) => (
            <div
              key={sku.sku_code}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface)] p-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--lyco-sys-on-surface-variant)]">
                    {prod.name}
                  </span>
                  {sku.badge && (
                    <span className="rounded-full bg-[var(--lyco-sys-accent-container)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--lyco-sys-on-accent-container)]">
                      {sku.badge}
                    </span>
                  )}
                </div>
                <h4 className="text-base font-semibold text-[var(--lyco-sys-on-surface)]">{sku.name}</h4>
                <p className="text-xs leading-relaxed text-[var(--lyco-sys-on-surface-variant)]">
                  {prod.subtitle || prod.description}
                </p>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[var(--lyco-sys-outline-variant)] pt-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-[var(--lyco-sys-on-surface)]">
                    ¥{sku.unit_effective_cny}
                  </span>
                  {sku.promo_active && (
                    <span className="text-xs line-through text-[var(--lyco-sys-on-surface-variant)]">
                      ¥{sku.unit_list_cny}
                    </span>
                  )}
                  <span className="text-xs text-[var(--lyco-sys-on-surface-variant)]">
                    ({Math.round(sku.unit_effective_cny * 10)} 积分)
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!sku.in_stock}
                  onClick={() => openCheckout(sku)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--lyco-sys-primary)] px-4 text-xs font-semibold text-[var(--lyco-sys-on-primary)] transition hover:opacity-90 disabled:opacity-50"
                >
                  <Ticket className="h-3.5 w-3.5" />
                  {sku.in_stock ? "立即购买" : "已售罄"}
                </button>
              </div>
            </div>
          )),
        )}
      </div>

      {selectedSku && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-dialog)] p-5 text-[var(--lyco-sys-on-surface)] shadow-2xl">
            <div>
              <h4 className="text-base font-semibold">{selectedSku.name}</h4>
              <p className="mt-0.5 text-xs text-[var(--lyco-sys-on-surface-variant)]">
                支持叠加满减与优惠码，微信 / 支付宝扫码或余额一步购买，付款即秒发货
              </p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="输入优惠码（如 WELCOME20 / XHS20 / X20）"
                className="min-h-10 flex-1 rounded-xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-control)] px-3 text-sm text-[var(--lyco-sys-on-surface)]"
              />
              <button
                type="button"
                disabled={quoting}
                onClick={() => void requestQuote(selectedSku, couponInput)}
                className="min-h-10 rounded-xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-container)] px-3.5 text-xs font-semibold text-[var(--lyco-sys-on-surface)]"
              >
                {quoting ? "计算中…" : "验证"}
              </button>
            </div>

            {quote && (
              <div className="space-y-1.5 rounded-xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-container-low)] p-3.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[var(--lyco-sys-on-surface-variant)]">原价</span>
                  <span>¥{quote.list_price_cny}</span>
                </div>
                {quote.promo_price_cny < quote.list_price_cny && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>限时特价</span>
                    <span>¥{quote.promo_price_cny}</span>
                  </div>
                )}
                {quote.applied_promotions.map((ap, i) => (
                  <div key={i} className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span className="inline-flex items-center gap-1">
                      <Check className="h-3 w-3" /> {ap.name}
                    </span>
                    <span>
                      {ap.discount_cny > 0 ? `-¥${ap.discount_cny}` : `+${ap.bonus_points} 积分`}
                    </span>
                  </div>
                ))}
                {quote.coupon_error && (
                  <p className="text-rose-500">{quote.coupon_error}</p>
                )}
                <div className="flex justify-between border-t border-[var(--lyco-sys-outline-variant)] pt-2 text-sm font-bold">
                  <span>实付（当前余额 {paidBalance} 积分）</span>
                  <span>
                    ¥{quote.final_price_cny}（{quote.final_points} 积分）
                  </span>
                </div>
              </div>
            )}

            {subToken && quote && paidBalance < quote.final_points ? (
              <PlanDirectCheckout
                key={`${selectedSku.sku_code}:${quote.final_points}`}
                token={subToken}
                walletStatus={walletStatus}
                planCode={selectedSku.sku_code}
                planName={selectedSku.name}
                coupon={quote.coupon_code || couponInput.trim()}
                purchaseReference={
                  checkoutKeyRef.current?.key ?? selectedSku.sku_code
                }
                totalPoints={quote.final_points}
                currentBalance={paidBalance}
                actionVerb="购买发货"
                onPaid={async () => {
                  await confirmCheckout(true);
                }}
                onCancel={() => {
                  setSelectedSku(null);
                  setQuote(null);
                }}
              />
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <a
                  href="#/wallet"
                  onClick={() => setSelectedSku(null)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--lyco-sys-link)] underline"
                >
                  <Wallet className="h-3.5 w-3.5" /> 钱包明细
                </a>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedSku(null)}
                    className="min-h-10 rounded-xl border border-[var(--lyco-sys-outline-variant)] px-4 text-xs font-medium"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    disabled={buying || quoting}
                    onClick={() => void confirmCheckout()}
                    className="min-h-10 rounded-xl bg-[var(--lyco-sys-primary)] px-4 text-xs font-semibold text-[var(--lyco-sys-on-primary)] disabled:opacity-50"
                  >
                    {buying
                      ? "支付发货中…"
                      : !subToken
                        ? "登录 / 注册后购买"
                        : "确认余额购买"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
