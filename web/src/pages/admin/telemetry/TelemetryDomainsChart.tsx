import { BarChart3 } from "lucide-react";
import { formatBps, formatBytes, type TelemetryDomainRecord } from "../../../api";
import { Badge, Card, CardContent, CardHeader, EmptyState } from "../../../components/ui";

interface TelemetryDomainsChartProps {
  domains: TelemetryDomainRecord[];
  windowDays: number;
  selectedNodeId: string;
}

export function TelemetryDomainsChart({
  domains,
  windowDays,
  selectedNodeId,
}: TelemetryDomainsChartProps) {
  const maxBytes = domains.reduce(
    (max, item) => Math.max(max, item.up_bytes + item.down_bytes),
    1,
  );

  return (
    <Card>
      <CardHeader
        title={`Top 域名流量分布 (${domains.length})`}
        description={`近 ${windowDays} 天聚合统计${selectedNodeId ? ` · 节点 ${selectedNodeId}` : " · 全集群"}`}
        icon={<BarChart3 className="h-4 w-4 text-cyan-400" />}
        action={
          <div className="flex items-center gap-3 text-[11px] text-[#9b9b9b]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
              上行
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-cyan-400" />
              下行
            </span>
          </div>
        }
      />
      <CardContent>
        {domains.length === 0 ? (
          <EmptyState
            title="暂无匹配的域名流量记录"
            description="尝试放宽搜索关键词、切换时间窗口或等待节点上报新的聚合流量。"
          />
        ) : (
          <div className="space-y-3.5">
            {domains.map((item, index) => {
              const total = item.up_bytes + item.down_bytes;
              const totalPct = Math.max(2, (total / maxBytes) * 100);
              const upRatio = total > 0 ? (item.up_bytes / total) * 100 : 0;
              const downRatio = total > 0 ? (item.down_bytes / total) * 100 : 0;

              return (
                <div
                  key={item.domain}
                  className="rounded-xl border border-white/[0.06] bg-slate-950/40 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white/[0.07] font-mono text-[11px] font-semibold text-[#d4d4d4]">
                        {index + 1}
                      </span>
                      <span className="truncate font-mono text-xs font-semibold text-[#ececec]">
                        {item.domain}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <Badge tone="info" className="font-mono">
                        {formatBytes(total)}
                      </Badge>
                      <Badge tone="default" className="font-mono">
                        峰值 {formatBps(item.peak_bps)}
                      </Badge>
                      <Badge tone="default" className="font-mono">
                        {item.conn_count} 连接
                      </Badge>
                    </div>
                  </div>

                  <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="flex h-full overflow-hidden rounded-full transition-all duration-300"
                      style={{ width: `${totalPct}%` }}
                    >
                      <div
                        className="h-full bg-emerald-400/90"
                        style={{ width: `${upRatio}%` }}
                        title={`上行 ${formatBytes(item.up_bytes)}`}
                      />
                      <div
                        className="h-full bg-cyan-400/90"
                        style={{ width: `${downRatio}%` }}
                        title={`下行 ${formatBytes(item.down_bytes)}`}
                      />
                    </div>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#9b9b9b]">
                    <span>↑ {formatBytes(item.up_bytes)}</span>
                    <span>↓ {formatBytes(item.down_bytes)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
