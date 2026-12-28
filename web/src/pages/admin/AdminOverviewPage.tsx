import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Coins,
  HardDrive,
  Mail,
  Server,
  TrendingUp,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  formatBytes,
  formatDateTime,
  proxyApi,
  request,
  type AdminGrowthSummary,
  type AdminOverview,
  type OrderRecord,
} from "../../api";
import type { RoutePath } from "../../lib/router";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  SkeletonCard,
  Stat,
  Table,
  TableBody,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
} from "../../components/ui";

interface AdminOverviewPageProps {
  adminToken: string;
  overview: AdminOverview | null;
  orders: OrderRecord[];
  loading: boolean;
  onNavigate: (path: RoutePath) => void;
  onRefresh: () => Promise<void>;
}

export function AdminOverviewPage({
  adminToken,
  overview,
  orders,
  loading,
  onNavigate,
  onRefresh,
}: AdminOverviewPageProps) {
  const pendingOrders = orders.filter((o) => o.status === "pending");
  const [growth, setGrowth] = useState<AdminGrowthSummary | null>(null);
  const [cronBusy, setCronBusy] = useState(false);

  useEffect(() => {
    if (!adminToken) return;
    let active = true;
    void request<AdminGrowthSummary>("/api/v1/admin/growth", undefined, adminToken)
      .then((data) => {
        if (active) setGrowth(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [adminToken, overview]);

  const handleDryRunGrowth = async () => {
    setCronBusy(true);
    try {
      const res = await request<{
        budget_start: number;
        stages: Record<string, { eligible?: number }>;
      }>(
        "/api/v1/admin/growth/run",
        { method: "POST", body: JSON.stringify({ dry_run: true }) },
        adminToken,
      );
      const r3 = res.stages?.renewal_3d?.eligible ?? 0;
      const w7 = res.stages?.winback_7d?.eligible ?? 0;
      const d1 = res.stages?.first_order_drip?.eligible ?? 0;
      toast.success(`今日自动增长队列预览完成（剩余额度 ${res.budget_start} 封）`, {
        description: `3日续费提醒 ${r3} 人 · 流失召回 ${w7} 人 · 新客首单激活 ${d1} 人`,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "预览增长队列失败");
    } finally {
      setCronBusy(false);
    }
  };

  const handleConfirm = async (orderNo: string) => {
    try {
      const res = await proxyApi.confirmOrder(adminToken, orderNo);
      toast.success(`订单 ${res.order.order_no} 已确认收款并发货`, {
        description: `已发放 +${res.order.traffic_gb} GB / +${res.order.duration_days} 天`,
      });
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "确认订单失败");
    }
  };

  return (
    <div className="space-y-5">
      {loading && !overview ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : overview ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat
            label="活跃 / 总用户"
            value={`${overview.active_users} / ${overview.total_users}`}
            subtext={`累计订单 ${overview.total_orders} 笔`}
            icon={<Users className="h-4 w-4" />}
            tone="indigo"
          />
          <Stat
            label="累计营收"
            value={`¥${overview.total_revenue_cny.toFixed(2)}`}
            subtext={pendingOrders.length > 0 ? `${pendingOrders.length} 笔待确认` : "无待确认订单"}
            icon={<Coins className="h-4 w-4" />}
            tone="emerald"
          />
          <Stat
            label="全网累计消耗流量"
            value={formatBytes(overview.total_used_bytes)}
            subtext="单账本实时汇总"
            icon={<HardDrive className="h-4 w-4" />}
            tone="cyan"
          />
          <Stat
            label="在线节点"
            value={overview.active_nodes}
            subtext="支持自动巡检摘除"
            icon={<Server className="h-4 w-4" />}
            tone="amber"
          />
        </div>
      ) : null}

      {growth && (
        <Card>
          <CardHeader
            title="30 天营收与自动化增长驾驶舱"
            description="每日 10:00 (UTC+8) 自动执行到期续费提醒、流失召回与新客首单滴灌，25% 好友返佣实时入账"
            icon={<TrendingUp className="h-4 w-4 text-emerald-400" />}
            action={
              <button
                type="button"
                disabled={cronBusy}
                onClick={() => void handleDryRunGrowth()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lyco-sys-outline-variant)] px-3 py-1.5 text-xs font-medium text-[var(--lyco-sys-on-surface)] hover:bg-[var(--lyco-sys-hover)] disabled:opacity-50"
              >
                <Mail className="h-3.5 w-3.5" />
                {cronBusy ? "检查队列…" : "预览今日自动邮件队列"}
              </button>
            }
          />
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container-low)] p-3">
                <div className="text-xs text-[var(--lyco-sys-on-surface-variant)]">近 7 天 / 30 天套餐成交</div>
                <div className="mt-1 font-mono text-lg font-bold text-emerald-400">
                  ¥{growth.revenue_7d_cny.toFixed(2)} / ¥{growth.revenue_30d_cny.toFixed(2)}
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--lyco-sys-on-surface-variant)]">
                  30 天现金实充 ¥{growth.cash_topup_30d_cny.toFixed(2)} · {growth.paid_orders_30d} 单
                </div>
              </div>
              <div className="rounded-xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container-low)] p-3">
                <div className="text-xs text-[var(--lyco-sys-on-surface-variant)]">获客与续费漏斗</div>
                <div className="mt-1 font-mono text-lg font-bold">
                  +{growth.signups_7d} <span className="text-xs font-normal text-[var(--lyco-sys-on-surface-variant)]">7日新客</span>
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--lyco-sys-on-surface-variant)]">
                  7日内到期 {growth.expiring_7d} 人 · 待首单 {growth.never_paid_users} 人
                </div>
              </div>
              <div className="rounded-xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container-low)] p-3">
                <div className="text-xs text-[var(--lyco-sys-on-surface-variant)]">25% 好友裂变返佣</div>
                <div className="mt-1 font-mono text-lg font-bold text-indigo-400">
                  {growth.referrals.bindings} 绑定 / {growth.referrals.commissions} 成交
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--lyco-sys-on-surface-variant)]">
                  累计发放返佣 ¥{growth.referrals.commission_cny.toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container-low)] p-3">
                <div className="text-xs text-[var(--lyco-sys-on-surface-variant)]">零退信自动邮件</div>
                <div className="mt-1 font-mono text-lg font-bold text-cyan-400">
                  {growth.email_automation.sent_last_24h} / {growth.email_automation.daily_cap}
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--lyco-sys-on-surface-variant)]">
                  近24h已发 · 退订 {growth.email_automation.unsubscribed_total} 人
                </div>
              </div>
            </div>
            {growth.daily_revenue.length > 0 && (
              <div className="flex flex-wrap gap-2 text-xs">
                {growth.daily_revenue.slice(0, 7).map((d) => (
                  <span
                    key={d.day}
                    className="rounded-lg border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container-low)] px-2.5 py-1 font-mono"
                  >
                    {d.day}: <strong>¥{d.revenue_cny}</strong> ({d.orders}单)
                  </span>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader
          title={`待确认收款订单 (${pendingOrders.length})`}
          description="人工核对收款后点击确认，单账本原子叠加流量与有效期"
          icon={<Activity className="h-4 w-4 text-amber-400" />}
          action={
            <button
              type="button"
              onClick={() => onNavigate("/admin/commerce")}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
            >
              查看全部订单
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          }
        />
        <CardContent>
          {pendingOrders.length === 0 ? (
            <EmptyState
              title="暂无待确认订单"
              description="所有订单均已处理完成"
              icon={<CheckCircle2 className="h-5 w-5 text-emerald-400" />}
            />
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableTh>订单号</TableTh>
                  <TableTh>套餐</TableTh>
                  <TableTh>金额</TableTh>
                  <TableTh>发放内容</TableTh>
                  <TableTh>创建时间</TableTh>
                  <TableTh className="text-right">操作</TableTh>
                </TableRow>
              </TableHead>
              <TableBody>
                {pendingOrders.map((o) => (
                  <TableRow key={o.id}>
                    <TableTd className="font-mono font-semibold text-slate-100">{o.order_no}</TableTd>
                    <TableTd>{o.plan_name}</TableTd>
                    <TableTd className="font-mono font-bold text-emerald-300">
                      ¥{o.amount_cny.toFixed(2)}
                    </TableTd>
                    <TableTd>
                      <Badge tone="info">
                        +{o.traffic_gb} GB / +{o.duration_days} 天
                      </Badge>
                    </TableTd>
                    <TableTd className="font-mono text-slate-400">
                      {formatDateTime(o.created_at)}
                    </TableTd>
                    <TableTd className="text-right">
                      <button
                        type="button"
                        onClick={() => void handleConfirm(o.order_no)}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-500"
                      >
                        确认收款并发货
                      </button>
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
