import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Coins,
  HardDrive,
  Server,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  formatBytes,
  formatDateTime,
  proxyApi,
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
