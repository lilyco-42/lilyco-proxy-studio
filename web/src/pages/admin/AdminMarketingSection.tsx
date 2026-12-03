import { useState } from "react";
import { Megaphone, TicketPercent, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { proxyApi, type AnnouncementRecord, type CouponRecord } from "../../api";
import { Card, CardContent, CardHeader, EmptyState } from "../../components/ui";

interface AdminMarketingSectionProps {
  adminToken: string;
  coupons: CouponRecord[];
  announcements: AnnouncementRecord[];
  onRefresh: () => Promise<void>;
}

const INPUT_CLS =
  "h-9 rounded-xl border border-slate-700/80 bg-slate-950/75 px-3 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-indigo-500";

export function AdminMarketingSection({
  adminToken,
  coupons,
  announcements,
  onRefresh,
}: AdminMarketingSectionProps) {
  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState<"percent" | "fixed">("percent");
  const [couponVal, setCouponVal] = useState("15");
  const [couponMax, setCouponMax] = useState("50");

  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annLevel, setAnnLevel] = useState<"info" | "promo" | "warn">("promo");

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
      toast.success("公告已发布至全站顶栏");
      setAnnTitle("");
      setAnnBody("");
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "发布公告失败");
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader
          title={`优惠码管理 (${coupons.length})`}
          icon={<TicketPercent className="h-4 w-4 text-emerald-400" />}
        />
        <CardContent className="space-y-3">
          <form onSubmit={handleCreateCoupon} className="grid grid-cols-2 gap-2">
            <input
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="优惠码 (VIP88)"
              className={`${INPUT_CLS} font-mono uppercase`}
            />
            <select
              value={couponType}
              onChange={(e) => setCouponType(e.target.value as "percent" | "fixed")}
              className={INPUT_CLS}
            >
              <option value="percent">百分比折扣 (%)</option>
              <option value="fixed">固定立减 (¥)</option>
            </select>
            <input
              type="number"
              value={couponVal}
              onChange={(e) => setCouponVal(e.target.value)}
              placeholder="面值"
              className={`${INPUT_CLS} font-mono`}
            />
            <div className="flex gap-2">
              <input
                type="number"
                value={couponMax}
                onChange={(e) => setCouponMax(e.target.value)}
                placeholder="次数"
                className={`${INPUT_CLS} w-20 font-mono`}
              />
              <button
                type="submit"
                className="h-9 flex-1 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                创建
              </button>
            </div>
          </form>
          {coupons.length === 0 ? (
            <EmptyState title="暂无优惠码" />
          ) : (
            <div className="space-y-2">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/55 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-mono font-bold text-slate-100">{c.code}</span>
                    <span className="ml-2 text-slate-400">
                      {c.discount_type === "fixed"
                        ? `立减 ¥${c.discount_value}`
                        : `减 ${c.discount_value}%`}{" "}
                      · 已用 {c.used_count}/{c.max_uses}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await proxyApi.adminDeleteCoupon(adminToken, c.id);
                      await onRefresh();
                    }}
                    className="text-rose-400 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader
          title={`全站公告管理 (${announcements.length})`}
          icon={<Megaphone className="h-4 w-4 text-amber-400" />}
        />
        <CardContent className="space-y-3">
          <form onSubmit={handleCreateAnnouncement} className="space-y-2">
            <div className="flex gap-2">
              <input
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="公告标题"
                className={`${INPUT_CLS} flex-1`}
              />
              <select
                value={annLevel}
                onChange={(e) => setAnnLevel(e.target.value as "info" | "promo" | "warn")}
                className={INPUT_CLS}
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
                className={`${INPUT_CLS} flex-1`}
              />
              <button
                type="submit"
                className="h-9 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                发布
              </button>
            </div>
          </form>
          {announcements.length === 0 ? (
            <EmptyState title="暂无公告" />
          ) : (
            <div className="space-y-2">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/55 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-slate-100">{a.title}</div>
                    <div className="truncate text-[11px] text-slate-400">{a.body}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await proxyApi.adminDeleteAnnouncement(adminToken, a.id);
                      await onRefresh();
                    }}
                    className="shrink-0 text-rose-400 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
