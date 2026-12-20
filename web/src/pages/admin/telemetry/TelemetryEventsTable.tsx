import { Archive, ShieldAlert } from "lucide-react";
import {
  formatBps,
  formatBytes,
  formatDateTime,
  type TelemetryAction,
  type TelemetryEventRecord,
} from "../../../api";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  Table,
  TableBody,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
} from "../../../components/ui";
import type { BadgeTone } from "../../../components/ui/Badge";

interface TelemetryEventsTableProps {
  events: TelemetryEventRecord[];
  windowDays: number;
}

const ACTION_META: Record<string, { label: string; tone: BadgeTone }> = {
  allow: { label: "放行", tone: "success" },
  rate_limited: { label: "限速", tone: "warning" },
  blocked: { label: "拦截", tone: "danger" },
  quota_exceeded: { label: "超额", tone: "danger" },
};

function getActionMeta(action: TelemetryAction): { label: string; tone: BadgeTone } {
  return ACTION_META[action] ?? { label: action || "未知", tone: "default" };
}

export function TelemetryEventsTable({ events, windowDays }: TelemetryEventsTableProps) {
  return (
    <Card>
      <CardHeader
        title={`近期 ${windowDays} 天域名遥测明细 (${events.length})`}
        description="按节点 / 订阅 / 主域名聚合的实时连接与风控记录"
        icon={<ShieldAlert className="h-4 w-4 text-amber-400" />}
      />
      <CardContent className="space-y-4">
        {events.length === 0 ? (
          <EmptyState
            title="暂无符合条件的遥测明细"
            description="当前筛选条件下没有记录，可切换时间窗口或清空搜索词。"
          />
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>时间</TableTh>
                <TableTh>节点</TableTh>
                <TableTh>订阅 / 用户</TableTh>
                <TableTh>主域名</TableTh>
                <TableTh>上行 / 下行</TableTh>
                <TableTh>峰值速率</TableTh>
                <TableTh>连接数</TableTh>
                <TableTh>策略状态</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {events.map((ev) => {
                const meta = getActionMeta(ev.action);
                return (
                  <TableRow key={ev.id}>
                    <TableTd className="whitespace-nowrap font-mono text-slate-400">
                      {formatDateTime(ev.ts)}
                    </TableTd>
                    <TableTd className="whitespace-nowrap font-mono font-semibold text-slate-200">
                      {ev.node_id}
                    </TableTd>
                    <TableTd className="whitespace-nowrap font-mono text-slate-300">
                      <span>{ev.sub_id || "-"}</span>
                      {ev.user_id !== null && (
                        <span className="ml-1.5 text-slate-500">#{ev.user_id}</span>
                      )}
                    </TableTd>
                    <TableTd className="max-w-[200px] truncate font-mono font-medium text-slate-100">
                      {ev.domain}
                    </TableTd>
                    <TableTd className="whitespace-nowrap font-mono text-slate-300">
                      <span className="text-emerald-300">↑ {formatBytes(ev.up_bytes)}</span>
                      <span className="mx-1.5 text-slate-600">/</span>
                      <span className="text-cyan-300">↓ {formatBytes(ev.down_bytes)}</span>
                    </TableTd>
                    <TableTd className="whitespace-nowrap font-mono text-slate-300">
                      {formatBps(ev.peak_bps)}
                    </TableTd>
                    <TableTd className="whitespace-nowrap font-mono text-slate-400">
                      {ev.conn_count}
                    </TableTd>
                    <TableTd className="whitespace-nowrap">
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                    </TableTd>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        <div className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-2.5 text-xs text-[#9b9b9b]">
          <Archive className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
          <p className="leading-relaxed">
            隐私与存储策略：D1 仅保留近 7 天主域名级聚合热日志（不记录完整 URL、查询参数与请求正文）；超 7 天数据由{" "}
            <span className="font-mono text-[#ececec]">telemetry-archive.sh</span> 自动通过{" "}
            <span className="font-mono text-[#ececec]">zstd + kuake</span> 归档上传后清理本地热库。
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
