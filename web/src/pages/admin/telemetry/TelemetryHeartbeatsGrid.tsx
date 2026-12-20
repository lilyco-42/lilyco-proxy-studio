import { ArrowDown, ArrowUp, Cpu, Radio, Users } from "lucide-react";
import { formatBps, formatRelativeTime, type NodeHeartbeatRecord } from "../../../api";
import { Badge, Card, CardContent, CardHeader, EmptyState, Progress } from "../../../components/ui";

interface TelemetryHeartbeatsGridProps {
  heartbeats: NodeHeartbeatRecord[];
  selectedNodeId: string;
  nowSec: number;
  onSelectNode: (nodeId: string) => void;
}

function getFreshness(updatedAt: number, nowSec: number): {
  label: string;
  tone: "success" | "warning" | "default";
} {
  const age = Math.max(0, nowSec - updatedAt);
  if (age < 120) return { label: "在线", tone: "success" };
  if (age < 600) return { label: "延迟", tone: "warning" };
  return { label: "离线", tone: "default" };
}

function getCpuTone(cpuPct: number): "emerald" | "amber" | "rose" {
  if (cpuPct >= 85) return "rose";
  if (cpuPct >= 60) return "amber";
  return "emerald";
}

export function TelemetryHeartbeatsGrid({
  heartbeats,
  selectedNodeId,
  nowSec,
  onSelectNode,
}: TelemetryHeartbeatsGridProps) {
  return (
    <Card>
      <CardHeader
        title={`分布式节点实时心跳 (${heartbeats.length})`}
        description="点击任意节点卡片可按该节点筛选下方 Top 域名与遥测明细，再次点击取消筛选"
        icon={<Radio className="h-4 w-4 text-emerald-400" />}
        action={
          selectedNodeId ? (
            <button
              type="button"
              onClick={() => onSelectNode("")}
              className="inline-flex min-h-11 items-center rounded-xl border border-white/[0.12] bg-white/[0.06] px-3 text-xs font-medium text-[#ececec] transition hover:bg-white/[0.12] sm:min-h-8"
            >
              清除节点筛选 ({selectedNodeId})
            </button>
          ) : undefined
        }
      />
      <CardContent>
        {heartbeats.length === 0 ? (
          <EmptyState
            title="暂无节点心跳上报"
            description="当边缘节点调用 /internal/node-sync/telemetry 上报状态后，将在此实时显示在线人数、速率与 CPU 负载。"
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {heartbeats.map((hb) => {
              const freshness = getFreshness(hb.updated_at, nowSec);
              const selected = selectedNodeId === hb.node_id;
              return (
                <button
                  key={hb.node_id}
                  type="button"
                  onClick={() => onSelectNode(selected ? "" : hb.node_id)}
                  aria-pressed={selected}
                  className={`group flex min-h-11 w-full flex-col gap-3 rounded-2xl border p-4 text-left transition ${
                    selected
                      ? "border-indigo-400/60 bg-indigo-500/10 ring-1 ring-indigo-400/40"
                      : "border-white/[0.08] bg-slate-950/45 hover:border-white/[0.18] hover:bg-slate-900/70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate font-mono text-sm font-semibold text-[#ececec]">
                          {hb.node_id}
                        </span>
                        <Badge tone="info">{hb.region || "GLOBAL"}</Badge>
                      </div>
                      <div className="mt-1 text-[11px] text-[#9b9b9b]">
                        最近上报：{formatRelativeTime(hb.updated_at, nowSec)}
                      </div>
                    </div>
                    <Badge tone={freshness.tone} dot>
                      {freshness.label}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-black/25 p-2.5 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-[11px] text-[#9b9b9b]">
                        <Users className="h-3 w-3 shrink-0 text-indigo-400" />
                        <span>在线</span>
                      </div>
                      <div className="mt-0.5 truncate font-mono font-semibold text-[#ececec]">
                        {hb.online_users}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-[11px] text-[#9b9b9b]">
                        <ArrowUp className="h-3 w-3 shrink-0 text-emerald-400" />
                        <span>上行</span>
                      </div>
                      <div className="mt-0.5 truncate font-mono font-semibold text-emerald-300">
                        {formatBps(hb.up_bps)}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-[11px] text-[#9b9b9b]">
                        <ArrowDown className="h-3 w-3 shrink-0 text-cyan-400" />
                        <span>下行</span>
                      </div>
                      <div className="mt-0.5 truncate font-mono font-semibold text-cyan-300">
                        {formatBps(hb.down_bps)}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 text-[#9b9b9b]">
                        <Cpu className="h-3 w-3" />
                        CPU 负载
                      </span>
                      <span className="font-mono font-semibold text-[#ececec]">
                        {Math.round(hb.cpu_pct)}%
                      </span>
                    </div>
                    <Progress
                      value={hb.cpu_pct}
                      tone={getCpuTone(hb.cpu_pct)}
                      label={`${hb.node_id} CPU 负载`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
