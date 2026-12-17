import {displayName} from "./AccountPurchases";
import { useState } from "react";
import { KeyRound, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import {
  formatBytes,
  formatDate,
  proxyApi,
  type AnnouncementRecord,
  type CouponRecord,
  type UserRecord,
} from "../../api";
import type { RoutePath } from "../../lib/router";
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
} from "../../components/ui";
import { AdminMarketingSection } from "./AdminMarketingSection";

interface AdminUsersMarketingPageProps {
  adminToken: string;
  users: UserRecord[];
  coupons: CouponRecord[];
  announcements: AnnouncementRecord[];
  onPreviewUser: (subToken: string, username: string) => void;
  onNavigate: (path: RoutePath) => void;
  onRefresh: () => Promise<void>;
}

const INPUT_CLS =
  "h-9 rounded-xl border border-slate-700/80 bg-slate-950/75 px-3 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-indigo-500";

export function AdminUsersMarketingPage({
  adminToken,
  users,
  coupons,
  announcements,
  onPreviewUser,
  onNavigate,
  onRefresh,
}: AdminUsersMarketingPageProps) {
  const [newUsername, setNewUsername] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newGb, setNewGb] = useState("100");
  const [newDays, setNewDays] = useState("30");

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim()) return;
    try {
      const created = await proxyApi.adminCreateUser(adminToken, {
        username: newUsername.trim(),
        email: newEmail.trim(),
        traffic_gb: Number(newGb) || 100,
        duration_days: Number(newDays) || 30,
        plan_name: "管理员开通",
      });
      toast.success(`已创建用户 ${created.username}`);
      setNewUsername("");
      setNewEmail("");
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "创建用户失败");
    }
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title={`用户与额度管理 (${users.length})`}
          description="任意改动额度、天数或清零流量后，客户端下次更新订阅即刻同步"
          icon={<Users className="h-4 w-4 text-indigo-400" />}
        />
        <CardContent className="space-y-4">
          <form onSubmit={handleCreateUser} className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <input
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="用户名 (如 alice)"
              className={INPUT_CLS}
            />
            <input
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="邮箱 (可选)"
              className={INPUT_CLS}
            />
            <input
              type="number"
              value={newGb}
              onChange={(e) => setNewGb(e.target.value)}
              placeholder="流量 GB"
              className={`${INPUT_CLS} font-mono`}
            />
            <input
              type="number"
              value={newDays}
              onChange={(e) => setNewDays(e.target.value)}
              placeholder="有效天数"
              className={`${INPUT_CLS} font-mono`}
            />
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              新建用户
            </button>
          </form>

          {users.length === 0 ? (
            <EmptyState title="暂无用户" />
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableTh>用户 / 套餐</TableTh>
                  <TableTh>流量使用</TableTh>
                  <TableTh>到期日</TableTh>
                  <TableTh>状态</TableTh>
                  <TableTh className="text-right">操作</TableTh>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map((u) => {
                  const used = u.upload_bytes + u.download_bytes;
                  const totalGb = Math.round(u.total_bytes / 1_073_741_824);
                  return (
                    <TableRow key={u.id}>
                      <TableTd>
                        <a className="font-semibold text-emerald-200 hover:underline [overflow-wrap:anywhere]" href={`#/admin/accounts?user=${u.id}`}>{displayName(u)} · 详情</a>
                        <div className="text-[11px] text-slate-500">{u.plan_name}</div>
                      </TableTd>
                      <TableTd className="font-mono text-slate-300">
                        {formatBytes(used)} / {formatBytes(u.total_bytes)}
                      </TableTd>
                      <TableTd className="font-mono text-slate-400">
                        {formatDate(u.expire_at)}
                      </TableTd>
                      <TableTd>
                        <Badge tone={u.enabled ? "success" : "danger"} dot>
                          {u.enabled ? "启用" : "停用"}
                        </Badge>
                      </TableTd>
                      <TableTd className="text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onPreviewUser(u.sub_token, u.username);
                              onNavigate("/home");
                            }}
                            className="rounded-lg border border-indigo-500/30 bg-indigo-500/15 px-2 py-1 text-[11px] font-medium text-indigo-200 hover:bg-indigo-500/25"
                          >
                            门户
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const raw = window.prompt(`设置 ${u.username} 总流量 (GB)`, String(totalGb));
                              if (raw === null) return;
                              const nextGb = Number(raw);
                              if (!Number.isFinite(nextGb) || nextGb < 0) return;
                              await proxyApi.adminUpdateUser(adminToken, u.id, { total_gb: Math.round(nextGb) });
                              toast.success(`已调整 ${u.username} 总额度为 ${Math.round(nextGb)} GB`);
                              await onRefresh();
                            }}
                            className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
                          >
                            调额
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await proxyApi.adminUpdateUser(adminToken, u.id, { add_days: 30 });
                              toast.success(`已为 ${u.username} 续期 +30天`);
                              await onRefresh();
                            }}
                            className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
                          >
                            +30天
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await proxyApi.adminUpdateUser(adminToken, u.id, { reset_traffic: true });
                              toast.success(`已清零 ${u.username} 已用流量`);
                              await onRefresh();
                            }}
                            className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
                          >
                            清零
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await proxyApi.adminUpdateUser(adminToken, u.id, { enabled: !u.enabled });
                              await onRefresh();
                            }}
                            className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[11px] text-amber-300 hover:bg-amber-500/20"
                          >
                            {u.enabled ? "停用" : "启用"}
                          </button>
                          <button
                            type="button"
                            title="重置 Token"
                            onClick={async () => {
                              await proxyApi.adminResetToken(adminToken, u.id);
                              toast.success(`已重置 ${u.username} 订阅链接`);
                              await onRefresh();
                            }}
                            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
                          >
                            <KeyRound className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            title="删除用户"
                            onClick={async () => {
                              if (!window.confirm(`确认永久删除用户 ${u.username}？`)) return;
                              await proxyApi.adminDeleteUser(adminToken, u.id);
                              toast.success(`已删除用户 ${u.username}`);
                              await onRefresh();
                            }}
                            className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-400 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </TableTd>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AdminMarketingSection
        adminToken={adminToken}
        coupons={coupons}
        announcements={announcements}
        onRefresh={onRefresh}
      />
    </div>
  );
}
