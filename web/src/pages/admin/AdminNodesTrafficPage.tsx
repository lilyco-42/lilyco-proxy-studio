import { useMemo, useState } from "react";
import { Activity, HardDrive, Plus, Server, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  formatBytes,
  proxyApi,
  type AdminOverview,
  type NodeRecord,
  type UserRecord,
} from "../../api";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  Stat,
  Table,
  TableBody,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
} from "../../components/ui";
import { AdminTelemetrySection } from "./AdminTelemetrySection";

interface AdminNodesTrafficPageProps {
  adminToken: string;
  nodes: NodeRecord[];
  users: UserRecord[];
  overview: AdminOverview | null;
  onRefresh: () => Promise<void>;
}

const INPUT_CLS =
  "h-9 rounded-xl border border-slate-700/80 bg-slate-950/75 px-3 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-indigo-500";

export function AdminNodesTrafficPage({
  adminToken,
  nodes,
  users,
  overview,
  onRefresh,
}: AdminNodesTrafficPageProps) {
  const [name, setName] = useState("");
  const [region, setRegion] = useState("HK");
  const [protocol, setProtocol] = useState("vless");
  const [host, setHost] = useState("");
  const [port, setPort] = useState("443");
  const [sni, setSni] = useState("www.cloudflare.com");
  const [probing, setProbing] = useState(false);

  const trafficRanking = useMemo(
    () =>
      [...users]
        .map((u) => ({
          ...u,
          used: u.upload_bytes + u.download_bytes,
          pct: u.total_bytes > 0 ? ((u.upload_bytes + u.download_bytes) / u.total_bytes) * 100 : 0,
        }))
        .sort((a, b) => b.used - a.used)
        .slice(0, 10),
    [users],
  );

  const onlineCount = nodes.filter((n) => n.enabled).length;
  const totalQuotaBytes = users.reduce((sum, u) => sum + u.total_bytes, 0);
  const totalUploadBytes = users.reduce((sum, u) => sum + u.upload_bytes, 0);
  const totalDownloadBytes = users.reduce((sum, u) => sum + u.download_bytes, 0);

  const handleCreateNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !host.trim()) return;
    try {
      await proxyApi.adminCreateNode(adminToken, {
        name: name.trim(),
        region: region.trim() || "HK",
        protocol,
        host: host.trim(),
        port: Number(port) || 443,
        sni: sni.trim() || "www.cloudflare.com",
      });
      toast.success(`已添加节点 ${name.trim()}`);
      setName("");
      setHost("");
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "添加节点失败");
    }
  };

  const handleProbe = async () => {
    setProbing(true);
    toast.info("正在探测所有节点连通性与延迟…");
    try {
      const res = await proxyApi.adminProbeNodes(adminToken);
      const okCount = res.filter((r) => r.reachable).length;
      const evicted = res.filter((r) => r.action === "evicted").length;
      toast.success(
        `巡检完成：${okCount}/${res.length} 节点健康${evicted > 0 ? `，已自动摘除 ${evicted} 个坏节点` : ""}`,
      );
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "巡检失败");
    } finally {
      setProbing(false);
    }
  };

  return (
    <div className="space-y-5">
      <AdminTelemetrySection adminToken={adminToken} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="在线 / 总节点"
          value={`${onlineCount} / ${nodes.length}`}
          icon={<Server className="h-4 w-4" />}
          tone="indigo"
        />
        <Stat
          label="全网累计消耗"
          value={formatBytes(overview?.total_used_bytes ?? totalUploadBytes + totalDownloadBytes)}
          subtext={`总分配额度 ${formatBytes(totalQuotaBytes)}`}
          icon={<HardDrive className="h-4 w-4" />}
          tone="cyan"
        />
        <Stat
          label="汇总上行流量"
          value={formatBytes(totalUploadBytes)}
          subtext="基于用户账本汇总"
          icon={<Activity className="h-4 w-4" />}
          tone="emerald"
        />
        <Stat
          label="汇总下行流量"
          value={formatBytes(totalDownloadBytes)}
          subtext="基于用户账本汇总"
          icon={<Activity className="h-4 w-4" />}
          tone="amber"
        />
      </div>

      <Card>
        <CardHeader
          title={`节点线路管理 (${nodes.length})`}
          description="支持新增、上下架切换与主动测速巡检（当前后端 PUT 仅支持启停，暂不支持编辑字段）"
          icon={<Server className="h-4 w-4 text-indigo-400" />}
          action={
            <button
              type="button"
              disabled={probing}
              onClick={() => void handleProbe()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25 disabled:opacity-60"
            >
              <Activity className={`h-3.5 w-3.5 ${probing ? "animate-pulse" : ""}`} />
              {probing ? "巡检中…" : "立即测速巡检"}
            </button>
          }
        />
        <CardContent className="space-y-4">
          <form onSubmit={handleCreateNode} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-7">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="节点名 (🇭🇰 香港 01)"
              className={`${INPUT_CLS} sm:col-span-2`}
            />
            <input
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              placeholder="地区 (HK/JP)"
              className={`${INPUT_CLS} font-mono uppercase`}
            />
            <select
              value={protocol}
              onChange={(e) => setProtocol(e.target.value)}
              className={INPUT_CLS}
            >
              <option value="vless">VLESS</option>
              <option value="hysteria2">Hysteria2</option>
              <option value="trojan">Trojan</option>
            </select>
            <input
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="域名或 IP"
              className={`${INPUT_CLS} font-mono`}
            />
            <div className="flex gap-1.5">
              <input
                type="number"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                placeholder="端口"
                className={`${INPUT_CLS} w-20 font-mono`}
              />
              <input
                value={sni}
                onChange={(e) => setSni(e.target.value)}
                placeholder="SNI"
                className={`${INPUT_CLS} min-w-0 flex-1 font-mono`}
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              添加节点
            </button>
          </form>

          {nodes.length === 0 ? (
            <EmptyState title="暂无节点线路" description="请在上方添加 VLESS / Hysteria2 / Trojan 节点" />
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableTh>节点名称</TableTh>
                  <TableTh>协议 / 地址</TableTh>
                  <TableTh>地区 / 倍率</TableTh>
                  <TableTh>延迟 / 负载</TableTh>
                  <TableTh>状态</TableTh>
                  <TableTh className="text-right">操作</TableTh>
                </TableRow>
              </TableHead>
              <TableBody>
                {nodes.map((n) => (
                  <TableRow key={n.id}>
                    <TableTd className="font-semibold text-slate-100">{n.name}</TableTd>
                    <TableTd className="font-mono text-slate-300">
                      <Badge tone="info" className="mr-1.5">
                        {n.protocol.toUpperCase()}
                      </Badge>
                      {n.host}:{n.port}
                    </TableTd>
                    <TableTd className="font-mono text-slate-400">
                      {n.region} · {n.multiplier}x
                    </TableTd>
                    <TableTd className="font-mono text-slate-300">
                      {n.latency_ms} ms / {n.load_pct}%
                    </TableTd>
                    <TableTd>
                      <Badge tone={n.enabled ? "success" : "default"} dot>
                        {n.enabled ? "已上架" : "已下架"}
                      </Badge>
                    </TableTd>
                    <TableTd className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await proxyApi.adminToggleNode(adminToken, n.id, !n.enabled);
                            await onRefresh();
                          }}
                          className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
                        >
                          {n.enabled ? "下架" : "上架"}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm(`确认删除节点 ${n.name}？`)) return;
                            await proxyApi.adminDeleteNode(adminToken, n.id);
                            toast.success(`已删除节点 ${n.name}`);
                            await onRefresh();
                          }}
                          className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-400 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </TableTd>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader
          title="用户流量消耗排行 (Top 10)"
          description="数据来自 /api/v1/admin/users 真实账本，上方已接入分布式节点实时心跳与 7 天主域名遥测"
          icon={<HardDrive className="h-4 w-4 text-cyan-400" />}
        />
        <CardContent>
          {trafficRanking.length === 0 ? (
            <EmptyState title="暂无用户流量数据" />
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableTh>用户</TableTh>
                  <TableTh>套餐</TableTh>
                  <TableTh>上行</TableTh>
                  <TableTh>下行</TableTh>
                  <TableTh>已用 / 总额</TableTh>
                  <TableTh>使用率</TableTh>
                </TableRow>
              </TableHead>
              <TableBody>
                {trafficRanking.map((u) => (
                  <TableRow key={u.id}>
                    <TableTd className="font-mono font-semibold text-slate-100">{u.username}</TableTd>
                    <TableTd className="text-slate-400">{u.plan_name}</TableTd>
                    <TableTd className="font-mono text-slate-400">{formatBytes(u.upload_bytes)}</TableTd>
                    <TableTd className="font-mono text-slate-400">{formatBytes(u.download_bytes)}</TableTd>
                    <TableTd className="font-mono text-slate-200">
                      {formatBytes(u.used)} / {formatBytes(u.total_bytes)}
                    </TableTd>
                    <TableTd>
                      <Badge tone={u.pct > 85 ? "danger" : u.pct > 60 ? "warning" : "success"}>
                        {u.pct.toFixed(1)}%
                      </Badge>
                    </TableTd>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
