import { useState } from "react";
import { Megaphone, Plus, Save, Tag, TicketPercent, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  proxyApi,
  type AnnouncementRecord,
  type CouponRecord,
  type PlanRecord,
} from "../api";

interface AdminCommercialPanelsProps {
  adminToken: string;
  plans: PlanRecord[];
  coupons: CouponRecord[];
  announcements: AnnouncementRecord[];
  onRefresh: () => Promise<void>;
}

export function AdminCommercialPanels({
  adminToken,
  plans,
  coupons,
  announcements,
  onRefresh,
}: AdminCommercialPanelsProps) {
  // Inline edits for existing plans
  const [drafts, setDrafts] = useState<
    Record<number, { price: string; gb: string; days: string; speed: string }>
  >({});

  // New plan form
  const [planCode, setPlanCode] = useState("");
  const [planName, setPlanName] = useState("");
  const [planPrice, setPlanPrice] = useState("20");
  const [planGb, setPlanGb] = useState("150");
  const [planDays, setPlanDays] = useState("30");

  // New coupon form
  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState<"percent" | "fixed">("percent");
  const [couponVal, setCouponVal] = useState("15");
  const [couponMax, setCouponMax] = useState("50");

  // New announcement form
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annLevel, setAnnLevel] = useState<"info" | "promo" | "warn">("promo");

  const getDraft = (p: PlanRecord) =>
    drafts[p.id] ?? {
      price: String(p.price_cny),
      gb: String(p.traffic_gb),
      days: String(p.duration_days),
      speed: String(p.speed_limit_mbps),
    };

  const setDraftField = (
    p: PlanRecord,
    field: "price" | "gb" | "days" | "speed",
    value: string,
  ) => {
    const cur = getDraft(p);
    setDrafts((prev) => ({ ...prev, [p.id]: { ...cur, [field]: value } }));
  };

  const handleSavePlan = async (p: PlanRecord) => {
    const d = getDraft(p);
    try {
      await proxyApi.adminUpdatePlan(adminToken, p.id, {
        price_cny: Number(d.price),
        traffic_gb: Number(d.gb),
        duration_days: Number(d.days),
        speed_limit_mbps: Number(d.speed),
      });
      toast.success(`已保存套餐「${p.name}」定价与额度`);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "保存套餐失败");
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planCode.trim() || !planName.trim()) return;
    try {
      await proxyApi.adminCreatePlan(adminToken, {
        code: planCode.trim(),
        name: planName.trim(),
        tagline: "管理员自定义高速套餐",
        price_cny: Number(planPrice) || 15,
        traffic_gb: Number(planGb) || 100,
        duration_days: Number(planDays) || 30,
        speed_limit_mbps: 0,
        featured: false,
      });
      toast.success(`已新增套餐「${planName.trim()}」`);
      setPlanCode("");
      setPlanName("");
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "新增套餐失败");
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    try {
      await proxyApi.adminCreateCoupon(adminToken, {
        code: couponCode.trim(),
        discount_type: couponType,
        discount_value: Number(couponVal) || 10,
        max_uses: Number(couponMax) || 50,
      });
      toast.success(`已创建优惠码 ${couponCode.trim().toUpperCase()}`);
      setCouponCode("");
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "创建优惠码失败");
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    try {
      await proxyApi.adminCreateAnnouncement(adminToken, {
        title: annTitle.trim(),
        body: annBody.trim(),
        level: annLevel,
        pinned: true,
      });
      toast.success("公告已发布至用户首页");
      setAnnTitle("");
      setAnnBody("");
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "发布公告失败");
    }
  };

  return (
    <div className="space-y-5">
      {/* Plan Pricing & Quota Editor */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex items-center gap-2">
          <Tag className="h-4 w-4 text-indigo-600" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">套餐定价与额度管理 ({plans.length})</h2>
            <p className="text-xs text-slate-500">
              实时调整价格、流量 GB、有效天数、限速与上下架，用户侧商店即刻同步
            </p>
          </div>
        </div>

        <form onSubmit={handleCreatePlan} className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-6">
          <input
            value={planCode}
            onChange={(e) => setPlanCode(e.target.value)}
            placeholder="代码 (如 quarter_300g)"
            className="h-9 rounded-lg border border-slate-200 px-2.5 font-mono text-xs outline-none focus:border-indigo-500"
          />
          <input
            value={planName}
            onChange={(e) => setPlanName(e.target.value)}
            placeholder="套餐名称 (如 季卡 300GB)"
            className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs outline-none focus:border-indigo-500"
          />
          <input
            type="number"
            step="0.01"
            value={planPrice}
            onChange={(e) => setPlanPrice(e.target.value)}
            placeholder="价格 ¥"
            className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs outline-none focus:border-indigo-500"
          />
          <input
            type="number"
            value={planGb}
            onChange={(e) => setPlanGb(e.target.value)}
            placeholder="流量 GB"
            className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs outline-none focus:border-indigo-500"
          />
          <input
            type="number"
            value={planDays}
            onChange={(e) => setPlanDays(e.target.value)}
            placeholder="有效天数"
            className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            新增套餐
          </button>
        </form>

        <div className="space-y-2.5">
          {plans.map((p) => {
            const d = getDraft(p);
            return (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 text-xs"
              >
                <div className="min-w-[140px]">
                  <div className="font-bold text-slate-900">{p.name}</div>
                  <div className="font-mono text-[10px] text-slate-500">{p.code}</div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <label className="flex items-center gap-1 text-[11px] text-slate-500">
                    ¥
                    <input
                      type="number"
                      step="0.01"
                      value={d.price}
                      onChange={(e) => setDraftField(p, "price", e.target.value)}
                      className="h-8 w-16 rounded-md border border-slate-200 bg-white px-2 font-mono text-xs text-slate-900"
                    />
                  </label>
                  <label className="flex items-center gap-1 text-[11px] text-slate-500">
                    GB
                    <input
                      type="number"
                      value={d.gb}
                      onChange={(e) => setDraftField(p, "gb", e.target.value)}
                      className="h-8 w-16 rounded-md border border-slate-200 bg-white px-2 font-mono text-xs text-slate-900"
                    />
                  </label>
                  <label className="flex items-center gap-1 text-[11px] text-slate-500">
                    天
                    <input
                      type="number"
                      value={d.days}
                      onChange={(e) => setDraftField(p, "days", e.target.value)}
                      className="h-8 w-14 rounded-md border border-slate-200 bg-white px-2 font-mono text-xs text-slate-900"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleSavePlan(p)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-slate-900 px-2.5 text-[11px] font-semibold text-white hover:bg-slate-800"
                  >
                    <Save className="h-3 w-3" />
                    保存
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await proxyApi.adminUpdatePlan(adminToken, p.id, { enabled: !p.enabled });
                      await onRefresh();
                    }}
                    className={`h-8 rounded-lg px-2.5 text-[11px] font-semibold ${
                      p.enabled ? "bg-emerald-50 text-emerald-700" : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {p.enabled ? "已上架" : "已下架"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await proxyApi.adminDeletePlan(adminToken, p.id);
                      toast.success(`已删除套餐 ${p.name}`);
                      await onRefresh();
                    }}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Coupons & Announcements */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center gap-2">
            <TicketPercent className="h-4 w-4 text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-900">优惠码管理 ({coupons.length})</h2>
          </div>
          <form onSubmit={handleCreateCoupon} className="mb-3 grid grid-cols-2 gap-2">
            <input
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="优惠码 (如 VIP88)"
              className="h-8 rounded-lg border border-slate-200 px-2.5 font-mono text-xs uppercase"
            />
            <select
              value={couponType}
              onChange={(e) => setCouponType(e.target.value as "percent" | "fixed")}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs"
            >
              <option value="percent">百分比折扣 (%)</option>
              <option value="fixed">固定立减 (¥)</option>
            </select>
            <input
              type="number"
              value={couponVal}
              onChange={(e) => setCouponVal(e.target.value)}
              placeholder="面值"
              className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs"
            />
            <button
              type="submit"
              className="h-8 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              + 创建优惠码
            </button>
          </form>
          <div className="space-y-1.5">
            {coupons.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-slate-900">{c.code}</span>
                  <span className="ml-2 text-slate-500">
                    {c.discount_type === "fixed" ? `立减 ¥${c.discount_value}` : `减 ${c.discount_value}%`} · 已用{" "}
                    {c.used_count}/{c.max_uses}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await proxyApi.adminDeleteCoupon(adminToken, c.id);
                    await onRefresh();
                  }}
                  className="text-rose-500 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900">全站公告管理 ({announcements.length})</h2>
          </div>
          <form onSubmit={handleCreateAnnouncement} className="mb-3 space-y-2">
            <div className="flex gap-2">
              <input
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="公告标题"
                className="h-8 flex-1 rounded-lg border border-slate-200 px-2.5 text-xs"
              />
              <select
                value={annLevel}
                onChange={(e) => setAnnLevel(e.target.value as "info" | "promo" | "warn")}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs"
              >
                <option value="promo">促销</option>
                <option value="info">通知</option>
                <option value="warn">维护</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                placeholder="公告内容…"
                className="h-8 flex-1 rounded-lg border border-slate-200 px-2.5 text-xs"
              />
              <button
                type="submit"
                className="h-8 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800"
              >
                发布
              </button>
            </div>
          </form>
          <div className="space-y-1.5">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-slate-900">{a.title}</div>
                  <div className="truncate text-[11px] text-slate-500">{a.body}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await proxyApi.adminDeleteAnnouncement(adminToken, a.id);
                    await onRefresh();
                  }}
                  className="shrink-0 text-rose-500 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
