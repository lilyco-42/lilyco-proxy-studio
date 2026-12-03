import { useMemo, useState } from "react";
import { ClipboardList, Search } from "lucide-react";
import { formatDateTime, type AuditLogRecord } from "../../api";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  SkeletonTable,
  Table,
  TableBody,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
} from "../../components/ui";

interface AdminAuditPageProps {
  auditLogs: AuditLogRecord[];
  loading: boolean;
}

export function AdminAuditPage({ auditLogs, loading }: AdminAuditPageProps) {
  const [keyword, setKeyword] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");

  const actions = useMemo(() => {
    const set = new Set<string>();
    auditLogs.forEach((l) => set.add(l.action));
    return ["ALL", ...Array.from(set)];
  }, [auditLogs]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return auditLogs.filter((l) => {
      if (actionFilter !== "ALL" && l.action !== actionFilter) return false;
      if (!q) return true;
      return (
        l.action.toLowerCase().includes(q) ||
        l.target.toLowerCase().includes(q) ||
        l.detail.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, actionFilter, keyword]);

  return (
    <Card>
      <CardHeader
        title={`管理员审计日志 (${filtered.length} / ${auditLogs.length})`}
        description="基于 /api/v1/admin/audit-logs 实时拉取（当前为前端本地检索，服务端分页待扩展）"
        icon={<ClipboardList className="h-4 w-4 text-indigo-400" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-500" />
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="检索目标 / 详情…"
                className="h-8 w-44 rounded-xl border border-slate-700/80 bg-slate-950/75 pr-3 pl-8 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-indigo-500"
              />
            </div>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="h-8 rounded-xl border border-slate-700/80 bg-slate-950/75 px-2.5 text-xs text-slate-200 outline-none focus:border-indigo-500"
            >
              {actions.map((act) => (
                <option key={act} value={act}>
                  {act === "ALL" ? "全部动作" : act}
                </option>
              ))}
            </select>
          </div>
        }
      />
      <CardContent>
        {loading && auditLogs.length === 0 ? (
          <SkeletonTable rows={6} />
        ) : filtered.length === 0 ? (
          <EmptyState title="暂无审计日志" description="管理后台产生变更操作后会自动记录在此" />
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>ID</TableTh>
                <TableTh>动作</TableTh>
                <TableTh>目标对象</TableTh>
                <TableTh>变更详情</TableTh>
                <TableTh>时间</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((log) => (
                <TableRow key={log.id}>
                  <TableTd className="font-mono text-slate-500">#{log.id}</TableTd>
                  <TableTd>
                    <Badge tone="purple">{log.action}</Badge>
                  </TableTd>
                  <TableTd className="font-mono font-medium text-slate-200">{log.target}</TableTd>
                  <TableTd className="max-w-md truncate font-mono text-[11px] text-slate-400">
                    {log.detail}
                  </TableTd>
                  <TableTd className="font-mono text-slate-500 whitespace-nowrap">
                    {formatDateTime(log.created_at)}
                  </TableTd>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
