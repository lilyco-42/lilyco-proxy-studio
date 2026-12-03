import { useState } from "react";
import { LifeBuoy } from "lucide-react";
import { toast } from "sonner";
import { formatDateTime, proxyApi, type TicketRecord } from "../../api";
import { Badge, Card, CardContent, CardHeader, EmptyState } from "../../components/ui";

interface AdminTicketsTabProps {
  adminToken: string;
  tickets: TicketRecord[];
  onRefresh: () => Promise<void>;
}

const INPUT_CLS =
  "h-9 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-indigo-500";

export function AdminTicketsTab({ adminToken, tickets, onRefresh }: AdminTicketsTabProps) {
  const [filter, setFilter] = useState<"all" | "open" | "answered" | "closed">("all");
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const filtered = filter === "all" ? tickets : tickets.filter((t) => t.status === filter);

  const handleReply = async (id: number, status: "answered" | "closed") => {
    const text = (replyDrafts[id] ?? "").trim();
    if (!text && status === "answered") {
      toast.error("请输入回复内容");
      return;
    }
    try {
      await proxyApi.adminReplyTicket(adminToken, id, text || "已处理完成", status);
      toast.success(`工单 #${id} 已更新为 ${status}`);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "回复工单失败");
    }
  };

  return (
    <Card>
      <CardHeader
        title={`工单列表 (${filtered.length})`}
        description="对接 GET /api/v1/admin/tickets 与 PUT /api/v1/admin/tickets/{id}"
        icon={<LifeBuoy className="h-4 w-4 text-cyan-400" />}
        action={
          <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950/70 p-1">
            {(["all", "open", "answered", "closed"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setFilter(s)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  filter === s ? "bg-slate-800 text-white" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {s === "all" ? "全部" : s}
              </button>
            ))}
          </div>
        }
      />
      <CardContent>
        {filtered.length === 0 ? (
          <EmptyState title="暂无符合条件的工单" />
        ) : (
          <div className="space-y-3">
            {filtered.map((tk) => (
              <div
                key={tk.id}
                className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-white">
                    <span className="mr-1.5 font-mono text-indigo-400">#{tk.id}</span>
                    <span className="mr-1.5 text-slate-400">[{tk.username}]</span>
                    {tk.subject}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-slate-500">
                      {formatDateTime(tk.created_at)}
                    </span>
                    <Badge
                      tone={
                        tk.status === "open"
                          ? "warning"
                          : tk.status === "answered"
                            ? "success"
                            : "default"
                      }
                      dot
                    >
                      {tk.status}
                    </Badge>
                  </div>
                </div>
                <p className="mt-2 text-slate-300">{tk.message}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <input
                    value={replyDrafts[tk.id] ?? tk.reply}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [tk.id]: e.target.value }))
                    }
                    placeholder="输入管理员回复内容…"
                    className={`${INPUT_CLS} min-w-[200px] flex-1`}
                  />
                  <button
                    type="button"
                    onClick={() => void handleReply(tk.id, "answered")}
                    className="h-9 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    回复
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReply(tk.id, "closed")}
                    className="h-9 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-medium text-slate-200 hover:bg-slate-700"
                  >
                    关单
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
