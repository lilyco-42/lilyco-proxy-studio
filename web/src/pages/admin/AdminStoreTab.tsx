import { useCallback, useEffect, useState } from "react";
import { BarChart3, CheckCircle2, PackagePlus, RefreshCw, Tag, Upload } from "lucide-react";
import { toast } from "sonner";
import { API_BASE } from "../../api";

interface AdminStoreOverview {
  products: {
    id: number;
    slug: string;
    name: string;
    category: string;
    status: string;
    skus: {
      id: number;
      sku_code: string;
      name: string;
      badge: string;
      price_cny: number;
      promo_price_cny: number | null;
      fulfillment_type: string;
      status: string;
    }[];
  }[];
  promotions: {
    id: number;
    code: string | null;
    name: string;
    kind: string;
    discount_type: string;
    discount_value: number;
    min_amount_cny: number;
    max_uses: number;
    used_count: number;
    channel_tag: string;
    enabled: boolean;
  }[];
  orders: {
    order_no: string;
    username: string;
    product_name: string;
    sku_name: string;
    final_price_cny: number;
    discount_cny: number;
    promotion_code: string;
    channel_tag: string;
    fulfillment_status: string;
    created_at: number;
  }[];
  channel_stats: {
    channel: string;
    code: string;
    order_count: number;
    revenue_cny: number;
    discount_cny: number;
  }[];
}

const SAMPLE_IMPORT = JSON.stringify(
  {
    products: [
      {
        slug: "promo-pack-demo",
        name: "节日限定礼盒",
        subtitle: "限时上新演示商品",
        category: "bundle",
        status: "draft",
      },
    ],
    skus: [
      {
        sku_code: "promo_pack_demo_1",
        product_slug: "promo-pack-demo",
        name: "300 积分 + 30天音乐",
        badge: "草稿测试",
        price_cny: 38,
        promo_price_cny: 19.9,
        fulfillment_type: "bundle",
        fulfillment: {
          items: [
            { type: "grant_points", points: 300 },
            { type: "grant_entitlement", sku: "music_monthly", product: "music", duration_days: 30 },
          ],
        },
        status: "draft",
      },
    ],
    promotions: [
      {
        code: "VIP15",
        name: "老客专属 85 折",
        kind: "channel",
        discount_type: "percent",
        discount_value: 15,
        min_amount_cny: 10,
        per_user_limit: 1,
        max_uses: 200,
        channel_tag: "vip",
      },
    ],
  },
  null,
  2,
);

function adminHeaders(token: string): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (token === "__session__") {
    h["X-Lilyco-Admin"] = "session";
  } else if (token) {
    h["X-Admin-Token"] = token;
  }
  return h;
}

export function AdminStoreTab({ adminToken }: { adminToken: string }) {
  const [data, setData] = useState<AdminStoreOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [importJson, setImportJson] = useState(SAMPLE_IMPORT);
  const [importing, setImporting] = useState(false);

  const [promoCode, setPromoCode] = useState("");
  const [promoName, setPromoName] = useState("");
  const [promoVal, setPromoVal] = useState("20");
  const [promoMin, setPromoMin] = useState("10");
  const [promoChannel, setPromoChannel] = useState("xiaohongshu");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/store/overview`, {
        headers: adminHeaders(adminToken),
        credentials: "include",
      });
      const json = (await res.json()) as { ok?: boolean; data?: AdminStoreOverview; message?: string };
      if (!res.ok || !json.ok || !json.data) throw new Error(json.message || "加载商品库失败");
      setData(json.data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "加载商品库失败");
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    void load();
  }, [load]);

  const runBatchImport = async (dryRun: boolean) => {
    setImporting(true);
    try {
      const parsed = JSON.parse(importJson);
      const res = await fetch(`${API_BASE}/api/v1/admin/store/import`, {
        method: "POST",
        headers: adminHeaders(adminToken),
        credentials: "include",
        body: JSON.stringify({ ...parsed, dry_run: dryRun }),
      });
      const out = (await res.json()) as {
        ok?: boolean;
        summary?: { products: number; skus: number; promotions: number };
        errors?: string[];
        message?: string;
      };
      if (!res.ok || !out.ok) {
        throw new Error(out.errors?.join("；") || out.message || "导入校验失败");
      }
      const s = out.summary;
      toast.success(
        dryRun
          ? `校验通过：待导入 ${s?.products ?? 0} 商品 / ${s?.skus ?? 0} SKU / ${s?.promotions ?? 0} 促销`
          : `批量导入成功：${s?.products ?? 0} 商品 / ${s?.skus ?? 0} SKU / ${s?.promotions ?? 0} 促销`,
      );
      if (!dryRun) void load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "JSON 解析或导入失败");
    } finally {
      setImporting(false);
    }
  };

  const createPromo = async () => {
    if (!promoName.trim()) {
      toast.error("请填写活动名称");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/store/promotions`, {
        method: "POST",
        headers: adminHeaders(adminToken),
        credentials: "include",
        body: JSON.stringify({
          code: promoCode.trim() || null,
          name: promoName.trim(),
          kind: promoCode.trim() ? "channel" : "threshold_minus",
          discount_type: "percent",
          discount_value: Number(promoVal) || 20,
          min_amount_cny: Number(promoMin) || 0,
          per_user_limit: 1,
          max_uses: 500,
          channel_tag: promoChannel.trim(),
        }),
      });
      const out = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !out.ok) throw new Error(out.message || "创建促销失败");
      toast.success("促销规则已上线");
      setPromoCode("");
      setPromoName("");
      void load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "创建失败");
    }
  };

  const togglePromo = async (id: number, enabled: boolean) => {
    await fetch(`${API_BASE}/api/v1/admin/store/promotions/${id}`, {
      method: "PUT",
      headers: adminHeaders(adminToken),
      credentials: "include",
      body: JSON.stringify({ enabled }),
    });
    void load();
  };

  return (
    <div className="space-y-5 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">统一商品 / SKU / 促销与批量导入</h3>
          <p className="text-xs text-slate-400">
            SPU → SKU 划线价 → 自动满减 / 渠道折扣码 → 配方自动发货（改价不影响历史订单快照）
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium hover:bg-slate-700"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          刷新
        </button>
      </div>

      {/* Products & SKUs */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <PackagePlus className="h-4 w-4 text-indigo-400" />
          在线货架（{data?.products.length ?? 0} 商品）
        </h4>
        <div className="space-y-3">
          {(data?.products ?? []).map((p) => (
            <div key={p.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold">
                  {p.name} <span className="font-mono text-xs text-slate-400">({p.slug} · {p.category})</span>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
                  {p.status}
                </span>
              </div>
              <div className="mt-2 grid gap-1.5 text-xs">
                {p.skus.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-900/90 px-3 py-1.5"
                  >
                    <span>
                      <code className="text-indigo-300">{s.sku_code}</code> · {s.name}
                    </span>
                    <span className="font-mono text-slate-300">
                      ¥{s.price_cny}
                      {s.promo_price_cny !== null ? ` → 活动 ¥${s.promo_price_cny}` : ""} · [{s.fulfillment_type}]
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Promotions & Quick Create */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
          <h4 className="flex items-center gap-2 text-sm font-semibold">
            <Tag className="h-4 w-4 text-emerald-400" />
            促销规则与渠道折扣码（{data?.promotions.length ?? 0}）
          </h4>
          <div className="space-y-2 text-xs">
            {(data?.promotions ?? []).map((pr) => (
              <div
                key={pr.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2"
              >
                <div>
                  <span className="font-semibold text-white">{pr.name}</span>{" "}
                  {pr.code && (
                    <code className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-indigo-300">{pr.code}</code>
                  )}
                  <div className="mt-0.5 text-slate-400">
                    渠道: {pr.channel_tag || "sitewide"} · 满 ¥{pr.min_amount_cny} · 已用 {pr.used_count}
                    {pr.max_uses > 0 ? `/${pr.max_uses}` : ""}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void togglePromo(pr.id, !pr.enabled)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                    pr.enabled ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {pr.enabled ? "已启用" : "已停用"}
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-slate-800 pt-3 text-xs">
            <input
              value={promoName}
              onChange={(e) => setPromoName(e.target.value)}
              placeholder="活动名（如 B站粉丝8折）"
              className="col-span-2 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2"
            />
            <input
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
              placeholder="折扣码（留空=自动满减）"
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono"
            />
            <input
              value={promoChannel}
              onChange={(e) => setPromoChannel(e.target.value)}
              placeholder="渠道标签（xiaohongshu/x/bili）"
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2"
            />
            <input
              value={promoVal}
              onChange={(e) => setPromoVal(e.target.value)}
              placeholder="折扣% (如20=8折)"
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2"
            />
            <input
              value={promoMin}
              onChange={(e) => setPromoMin(e.target.value)}
              placeholder="最低门槛 ¥"
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2"
            />
            <button
              type="button"
              onClick={() => void createPromo()}
              className="col-span-2 rounded-xl bg-indigo-600 py-2 font-semibold text-white hover:bg-indigo-500"
            >
              新建促销 / 渠道折扣码
            </button>
          </div>
        </div>

        {/* Batch Declarative Import + Channel ROI */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2.5">
            <h4 className="flex items-center gap-2 text-sm font-semibold">
              <Upload className="h-4 w-4 text-amber-400" />
              批量声明式导入（支持一次上架 100+ 商品/SKU/折扣）
            </h4>
            <textarea
              rows={9}
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 font-mono text-[11px] text-slate-200"
            />
            <div className="flex gap-2 text-xs">
              <button
                type="button"
                disabled={importing}
                onClick={() => void runBatchImport(true)}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-800 py-2 font-semibold hover:bg-slate-700"
              >
                Dry Run 校验预览
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={() => void runBatchImport(false)}
                className="flex-1 rounded-xl bg-emerald-600 py-2 font-semibold text-white hover:bg-emerald-500"
              >
                一键批量上架
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
            <h4 className="flex items-center gap-2 text-sm font-semibold">
              <BarChart3 className="h-4 w-4 text-cyan-400" />
              推广渠道归因 ROI 看板
            </h4>
            {(data?.channel_stats ?? []).length === 0 ? (
              <p className="text-xs text-slate-400">暂无新商城成交记录，发出带渠道码推广后将自动统计。</p>
            ) : (
              <div className="space-y-1.5 text-xs">
                {(data?.channel_stats ?? []).map((c, idx) => (
                  <div key={idx} className="flex justify-between rounded-lg bg-slate-950/60 px-3 py-1.5">
                    <span>
                      <CheckCircle2 className="mr-1 inline h-3.5 w-3.5 text-emerald-400" />
                      {c.channel} ({c.code})
                    </span>
                    <span className="font-mono">
                      {c.order_count} 单 · 实收 ¥{c.revenue_cny}（优惠 ¥{c.discount_cny}）
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
