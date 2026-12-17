import { human } from "./AccountPurchases";
import { useState } from "react";
import { ReceiptText } from "lucide-react";
import { toast } from "sonner";
import { formatDateTime, proxyApi, type OrderRecord } from "../../api";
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

interface AdminOrdersTabProps {
  adminToken: string;
  orders: OrderRecord[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

export function AdminOrdersTab({ adminToken, orders, loading, onRefresh }: AdminOrdersTabProps) {
  const [filter, setFilter] = useState<"all" | "pending" | "paid" | "cancelled">("all");
  const filtered = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  const handleConfirm = async (orderNo: string) => {
    try {
      const res = await proxyApi.confirmOrder(adminToken, orderNo);
      toast.success(`订单 ${res.order.order_no} 已确认收款并发货`);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "确认订单失败");
    }
  };

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-5 py-4 text-sm">
        <span className="text-slate-400">查实际充值金额</span>
        {["afdian","wechat","alipay"].map(channel => (
          <a key={channel} href={"#/admin/payments?channel="+channel} className="rounded-lg border border-white/15 px-3 py-2 text-indigo-300 hover:bg-white/5">{human(channel)}充值 ↗</a>
        ))}
      </div>
      <CardHeader
        title={`VPN 套餐订单 (${filtered.length})`}
        description="显示最近 50 笔套餐订单。套餐标价不代表当次充值金额，点击用户下方的「钱包流水」查看实际充值。"
        icon={<ReceiptText className="h-4 w-4 text-emerald-400" />}
        action={
          <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950/70 p-1">
            {(["all", "pending", "paid", "cancelled"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setFilter(s)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  filter === s ? "bg-slate-800 text-white" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {s === "all" ? "全部" : human(s)}
              </button>
            ))}
          </div>
        }
      />
      <CardContent>
        {loading && orders.length === 0 ? (
          <SkeletonTable rows={5} />
        ) : filtered.length === 0 ? (
          <EmptyState title="暂无符合条件的订单" />
        ) : (
          <Table>
            <TableHead>
              <tr>
                <TableTh>订单号</TableTh>
                <TableTh>用户 ID</TableTh>
                <TableTh>套餐</TableTh>
                <TableTh>标价 / 额度</TableTh>
                <TableTh>状态</TableTh>
                <TableTh>创建时间</TableTh>
                <TableTh className="text-right">操作</TableTh>
              </tr>
            </TableHead>
            <TableBody>
              {filtered.map((o) => (
                <TableRow key={o.id}>
                  <TableTd className="font-mono font-semibold text-white">{o.order_no}</TableTd>
                  <TableTd><a className="text-emerald-300 hover:underline" href={`#/admin/accounts?user=${o.user_id}`}>#{o.user_id} · 详情</a><a className="block py-1 text-emerald-200 hover:underline" href={`#/admin/accounts?user=${o.user_id}&view=wallet`}>钱包流水</a></TableTd>
                  <TableTd>{o.plan_name}</TableTd>
                  <TableTd className="font-mono">
                    <span className="font-semibold text-emerald-300">
                      ¥{o.amount_cny.toFixed(2)}
                    </span>
                    <span className="ml-1.5 text-[11px] text-slate-400">
                      +{o.traffic_gb}GB / +{o.duration_days}天
                    </span>
                  </TableTd>
                  <TableTd>
                    <Badge
                      tone={
                        o.status === "paid"
                          ? "success"
                          : o.status === "pending"
                            ? "warning"
                            : "default"
                      }
                      dot
                    >
                      {human(o.status)}
                    </Badge>
                  </TableTd>
                  <TableTd className="font-mono text-slate-400">
                    {formatDateTime(o.created_at)}
                  </TableTd>
                  <TableTd className="text-right">
                    {o.status === "pending" ? (
                      <button
                        type="button"
                        onClick={() => void handleConfirm(o.order_no)}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
                      >
                        确认收款
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-500">—</span>
                    )}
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
