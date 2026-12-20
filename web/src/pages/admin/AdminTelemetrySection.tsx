import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Gauge,
  Globe,
  RefreshCw,
  Search,
  Server,
  Users,
} from "lucide-react";
import {
  formatBps,
  proxyApi,
  type AdminTelemetryResponse,
} from "../../api";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  ErrorState,
  SkeletonCard,
  SkeletonTable,
  Stat,
} from "../../components/ui";
import { TelemetryDomainsChart } from "./telemetry/TelemetryDomainsChart";
import { TelemetryEventsTable } from "./telemetry/TelemetryEventsTable";
import { TelemetryHeartbeatsGrid } from "./telemetry/TelemetryHeartbeatsGrid";

interface AdminTelemetrySectionProps {
  adminToken: string;
}

type WindowDays = 1 | 3 | 7;

const WINDOW_OPTIONS: { value: WindowDays; label: string }[] = [
  { value: 1, label: "24h" },
  { value: 3, label: "3 天" },
  { value: 7, label: "7 天" },
];

const CONTROL_CLS =
  "min-h-11 rounded-xl border border-white/[0.1] bg-slate-950/70 px-3 text-base text-[#ececec] outline-none transition placeholder:text-slate-500 focus:border-indigo-400/70 sm:min-h-9 sm:text-xs";

export function AdminTelemetrySection({ adminToken }: AdminTelemetrySectionProps) {
  const [days, setDays] = useState<WindowDays>(7);
  const [selectedNodeId, setSelectedNodeId] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AdminTelemetryResponse | null>(null);
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));
  const reqIdRef = useRef(0);

  const loadTelemetry = useCallback(
    async (silent = false) => {
      const reqId = ++reqIdRef.current;
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const res = await proxyApi.adminTelemetry(adminToken, {
          days,
          nodeId: selectedNodeId || undefined,
        });
        if (reqId !== reqIdRef.current) return;
        setData(res);
        setNowSec(Math.floor(Date.now() / 1000));
      } catch (err) {
        if (reqId !== reqIdRef.current) return;
        setError(err instanceof Error ? err.message : "加载分布式遥测数据失败");
      } finally {
        if (reqId === reqIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [adminToken, days, selectedNodeId],
  );

  useEffect(() => {
    void loadTelemetry(data !== null);
  }, [loadTelemetry]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      void loadTelemetry(true);
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, loadTelemetry]);

  const heartbeats = data?.heartbeats ?? [];
  const allNodeIds = useMemo(
    () => heartbeats.map((hb) => hb.node_id),
    [heartbeats],
  );

  const query = search.trim().toLowerCase();

  const filteredDomains = useMemo(() => {
    const list = data?.top_domains ?? [];
    if (!query) return list;
    return list.filter((d) => d.domain.toLowerCase().includes(query));
  }, [data?.top_domains, query]);

  const filteredEvents = useMemo(() => {
    const list = data?.recent_events ?? [];
    return list.filter((ev) => {
      if (actionFilter !== "all" && ev.action !== actionFilter) return false;
      if (!query) return true;
      return (
        ev.domain.toLowerCase().includes(query) ||
        ev.node_id.toLowerCase().includes(query) ||
        ev.sub_id.toLowerCase().includes(query)
      );
    });
  }, [data?.recent_events, actionFilter, query]);

  const summary = useMemo(() => {
    const onlineNodes = heartbeats.filter(
      (hb) => Math.max(0, nowSec - hb.updated_at) < 120,
    ).length;
    const totalOnlineUsers = heartbeats.reduce((sum, hb) => sum + hb.online_users, 0);
    const totalUpBps = heartbeats.reduce((sum, hb) => sum + hb.up_bps, 0);
    const totalDownBps = heartbeats.reduce((sum, hb) => sum + hb.down_bps, 0);
    const alertCount = (data?.recent_events ?? []).filter(
      (ev) => ev.action !== "allow",
    ).length;
    return {
      onlineNodes,
      totalNodes: heartbeats.length,
      totalOnlineUsers,
      totalUpBps,
      totalDownBps,
      alertCount,
    };
  }, [heartbeats, data?.recent_events, nowSec]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title={
            <span className="inline-flex flex-wrap items-center gap-2">
              <span>分布式节点与流量遥测面板</span>
              <Badge tone="success" dot>
                7 天热日志 · kuake 归档
              </Badge>
            </span>
          }
          description="实时汇聚边缘节点心跳、在线人数、上下行速率与主域名级聚合流量"
          icon={<Activity className="h-4 w-4 text-emerald-400" />}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="统计时间窗口"
                className="inline-flex rounded-xl border border-white/[0.08] bg-black/30 p-1"
              >
                {WINDOW_OPTIONS.map((opt) => {
                  const active = days === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDays(opt.value)}
                      aria-pressed={active}
                      className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition sm:min-h-7 ${
                        active
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "text-[#9b9b9b] hover:text-[#ececec]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setAutoRefresh((v) => !v)}
                aria-pressed={autoRefresh}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition sm:min-h-9 ${
                  autoRefresh
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "border-white/[0.1] bg-white/[0.04] text-[#9b9b9b] hover:text-[#ececec]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    autoRefresh ? "bg-emerald-400 animate-pulse" : "bg-slate-500"
                  }`}
                />
                自动刷新 30s
              </button>

              <button
                type="button"
                disabled={refreshing || loading}
                onClick={() => void loadTelemetry(true)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25 disabled:opacity-60 sm:min-h-9"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
                刷新
              </button>
            </div>
          }
        />

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative sm:col-span-2">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="筛选主域名、节点 ID 或订阅 ID…"
                aria-label="筛选主域名、节点 ID 或订阅 ID"
                className={`${CONTROL_CLS} w-full pl-9`}
              />
            </div>

            <select
              value={selectedNodeId}
              onChange={(e) => setSelectedNodeId(e.target.value)}
              aria-label="按节点筛选"
              className={`${CONTROL_CLS} w-full`}
            >
              <option value="">全部节点 ({allNodeIds.length})</option>
              {allNodeIds.map((id) => (
                <option key={id} value={id}>
                  节点：{id}
                </option>
              ))}
            </select>

            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              aria-label="按策略状态筛选"
              className={`${CONTROL_CLS} w-full`}
            >
              <option value="all">全部策略状态</option>
              <option value="allow">仅放行 (allow)</option>
              <option value="rate_limited">仅限速 (rate_limited)</option>
              <option value="blocked">仅拦截 (blocked)</option>
              <option value="quota_exceeded">仅超额 (quota_exceeded)</option>
            </select>
          </div>

          {error ? (
            <ErrorState message={error} onRetry={() => void loadTelemetry(false)} />
          ) : loading && !data ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
              </div>
              <SkeletonTable rows={4} />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat
                label="活跃节点心跳"
                value={`${summary.onlineNodes} / ${summary.totalNodes}`}
                subtext="近 2 分钟有心跳上报"
                icon={<Server className="h-4 w-4" />}
                tone="emerald"
              />
              <Stat
                label="集群实时在线"
                value={`${summary.totalOnlineUsers}`}
                subtext="各地区边缘节点汇总"
                icon={<Users className="h-4 w-4" />}
                tone="indigo"
              />
              <Stat
                label="集群实时带宽"
                value={formatBps(summary.totalUpBps + summary.totalDownBps)}
                subtext={`↑ ${formatBps(summary.totalUpBps)} · ↓ ${formatBps(summary.totalDownBps)}`}
                icon={<Gauge className="h-4 w-4" />}
                tone="cyan"
              />
              <Stat
                label={`近 ${data?.window_days ?? days} 天热点域名`}
                value={`${filteredDomains.length}`}
                subtext={
                  summary.alertCount > 0
                    ? `限速/拦截/超额 ${summary.alertCount} 次`
                    : "无风控异常触发"
                }
                icon={<Globe className="h-4 w-4" />}
                tone={summary.alertCount > 0 ? "amber" : "slate"}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {!error && data && (
        <>
          <TelemetryHeartbeatsGrid
            heartbeats={heartbeats}
            selectedNodeId={selectedNodeId}
            nowSec={nowSec}
            onSelectNode={setSelectedNodeId}
          />
          <TelemetryDomainsChart
            domains={filteredDomains}
            windowDays={data.window_days}
            selectedNodeId={selectedNodeId}
          />
          <TelemetryEventsTable
            events={filteredEvents}
            windowDays={data.window_days}
          />
        </>
      )}
    </div>
  );
}
