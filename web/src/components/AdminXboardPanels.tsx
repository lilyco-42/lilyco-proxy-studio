import { useState } from "react";
import { ClipboardList, Copy, Gift, LifeBuoy, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  proxyApi,
  type AuditLogRecord,
  type GiftCardRecord,
  type TicketRecord,
} from "../api";

interface AdminXboardPanelsProps {
  adminToken: string;
  giftCards: GiftCardRecord[];
  tickets: TicketRecord[];
  auditLogs: AuditLogRecord[];
  onRefresh: () => Promise<void>;
}

export function AdminXboardPanels({
  adminToken,
  giftCards,
  tickets,
  auditLogs,
  onRefresh,
}: AdminXboardPanelsProps) {
  const [gcCount, setGcCount] = useState("5");
  const [gcGb, setGcGb] = useState("100");
  const [gcDays, setGcDays] = useState("30");
  const [gcLabel, setGcLabel] = useState("月卡卡密 100GB");
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const handleBatchGiftCards = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await proxyApi.adminBatchGiftCards(adminToken, {
        count: Number(gcCount) || 5,
        traffic_gb: Number(gcGb) || 100,
        duration_days: Number(gcDays) || 30,
        plan_name: gcLabel.trim() || "卡密充值",
      });
      toast.success(`已批量生成 ${created.length} 张卡密`);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "生成卡密失败");
    }
  };

  const handleReply = async (id: number, status: "answered" | "closed") => {
    const text = (replyDrafts[id] ?? "").trim();
    if (!text && status === "answered") return;
    try {
      await proxyApi.adminReplyTicket(adminToken, id, text || "已处理完成", status);
      toast.success(`工单 #${id} 已更新为 ${status}`);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "回复工单失败");
    }
  };

  return (
    <div className="space-y-5">
      {/* Batch Gift Card Generator (Xboard GiftCard Parity) */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
        <div className="mb-3 flex items-center gap-2">
          <Gift className="h-4 w-4 text-rose-500" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              卡密 / 礼品卡批量发卡 ({giftCards.length})
            </h2>
            <p className="text-xs text-slate-500">
              可直接对接发卡网 / 微信收款卖卡密，用户前台输入即刻原子到账
            </p>
          </div>
        </div>

        <form onSubmit={handleBatchGiftCards} className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          <input
            type="number"
            value={gcCount}
            onChange={(e) => setGcCount(e.target.value)}
            placeholder="张数 (1-100)"
            className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
          />
          <input
            type="number"
            value={gcGb}
            onChange={(e) => setGcGb(e.target.value)}
            placeholder="流量 GB"
            className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
          />
          <input
            type="number"
            value={gcDays}
            onChange={(e) => setGcDays(e.target.value)}
            placeholder="有效天数"
            className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
          />
          <input
            value={gcLabel}
            onChange={(e) => setGcLabel(e.target.value)}
            placeholder="套餐名称"
            className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
          />
          <button
            type="submit"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700"
          >
            <Plus className="h-3.5 w-3.5" />
            批量发卡
          </button>
        </form>

        <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
          {giftCards.slice(0, 20).map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs"
            >
              <div>
                <span className="font-mono font-bold text-slate-900">{c.code}</span>
                <span className="ml-2 text-[11px] text-slate-500">
                  +{c.traffic_gb}GB / +{c.duration_days}天
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    c.redeemed_by === null
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {c.redeemed_by === null ? "可用" : "已核销"}
                </span>
                {c.redeemed_by === null && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(c.code).catch(() => {});
                      toast.success(`已复制卡密 ${c.code}`);
                    }}
                    className="rounded p-1 text-slate-500 hover:bg-white"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Support Tickets & Audit Logs */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center gap-2">
            <LifeBuoy className="h-4 w-4 text-sky-600" />
            <h2 className="text-sm font-bold text-slate-900">工单客服处理 ({tickets.length})</h2>
          </div>
          <div className="max-h-64 space-y-2.5 overflow-y-auto">
            {tickets.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">暂无用户工单</p>
            ) : (
              tickets.map((tk) => (
                <div key={tk.id} className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      #{tk.id} [{tk.username}] {tk.subject}
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {tk.status}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600">{tk.message}</p>
                  <div className="mt-2 flex gap-1.5">
                    <input
                      value={replyDrafts[tk.id] ?? tk.reply}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [tk.id]: e.target.value }))
                      }
                      placeholder="输入回复内容…"
                      className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => void handleReply(tk.id, "answered")}
                      className="h-8 rounded-lg bg-indigo-600 px-2.5 text-[11px] font-semibold text-white"
                    >
                      回复
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleReply(tk.id, "closed")}
                      className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700"
                    >
                      关单
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-slate-700" />
            <h2 className="text-sm font-bold text-slate-900">管理员审计日志 ({auditLogs.length})</h2>
          </div>
          <div className="max-h-64 space-y-1.5 overflow-y-auto font-mono text-[11px]">
            {auditLogs.length === 0 ? (
              <p className="py-4 text-center font-sans text-xs text-slate-400">暂无审计记录</p>
            ) : (
              auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5"
                >
                  <span className="truncate text-slate-800">
                    <strong className="text-indigo-700">{log.action}</strong> {log.target}{" "}
                    <span className="text-slate-500">{log.detail}</span>
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
