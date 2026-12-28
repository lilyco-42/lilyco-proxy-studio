import { useMemo, useState } from "react";
import { Globe, Signal } from "lucide-react";
import type { NodeRecord } from "../../api";
import { Badge, Card, CardContent, CardHeader, EmptyState, SkeletonCard } from "../../components/ui";

interface NodesPageProps {
  nodes: NodeRecord[];
  loading: boolean;
}

export function NodesPage({ nodes, loading }: NodesPageProps) {
  const [regionFilter, setRegionFilter] = useState<string>("ALL");

  const regions = useMemo(() => {
    const set = new Set<string>();
    nodes.forEach((n) => {
      if (n.region) set.add(n.region);
    });
    return ["ALL", ...Array.from(set)];
  }, [nodes]);

  const filtered = useMemo(
    () => (regionFilter === "ALL" ? nodes : nodes.filter((n) => n.region === regionFilter)),
    [nodes, regionFilter],
  );

  return (
    <Card>
      <CardHeader
        title={`全网在线节点 (${filtered.length})`}
        description="所有在线节点自动下发至你的 Clash Verge / Sing-box 订阅"
        icon={<Globe className="h-4 w-4 text-cyan-400" />}
        action={
          <div className="flex flex-wrap gap-1.5">
            {regions.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRegionFilter(r)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  regionFilter === r
                    ? "bg-[var(--lyco-sys-primary)] text-[var(--lyco-sys-on-primary)]"
                    : "border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-container)] text-[var(--lyco-sys-on-surface-variant)] hover:text-[var(--lyco-sys-on-surface)]"
                }`}
              >
                {r === "ALL" ? "全部地区" : r}
              </button>
            ))}
          </div>
        }
      />
      <CardContent>
        {loading && nodes.length === 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="暂无可用节点"
            description="当前筛选条件下没有在线节点"
            icon={<Signal className="h-5 w-5" />}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((n) => (
              <div
                key={n.id}
                className="flex items-center justify-between rounded-xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container-low)] p-4 transition hover:border-[var(--lyco-sys-outline-variant)]"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[var(--lyco-sys-on-surface)]">{n.name}</div>
                  <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-[var(--lyco-sys-on-surface-variant)]">
                    <Badge tone="info">{n.protocol.toUpperCase()}</Badge>
                    <span>{n.multiplier}x 倍率</span>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <Badge
                    tone={n.latency_ms <= 80 ? "success" : n.latency_ms <= 200 ? "warning" : "danger"}
                    dot
                  >
                    {n.latency_ms} ms
                  </Badge>
                  <div className="mt-1.5 font-mono text-[10px] text-[var(--lyco-sys-on-surface-muted)]">
                    负载 {n.load_pct}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
