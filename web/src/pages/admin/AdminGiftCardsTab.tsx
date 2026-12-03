import { useState } from "react";
import { Copy, Gift, Plus } from "lucide-react";
import { toast } from "sonner";
import { copyText, formatDateTime, proxyApi, type GiftCardRecord } from "../../api";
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

interface AdminGiftCardsTabProps {
  adminToken: string;
  giftCards: GiftCardRecord[];
  onRefresh: () => Promise<void>;
}

const INPUT_CLS =
  "h-9 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-indigo-500";

export function AdminGiftCardsTab({ adminToken, giftCards, onRefresh }: AdminGiftCardsTabProps) {
  const [filter, setFilter] = useState<"all" | "available" | "redeemed">("all");
  const [count, setCount] = useState("5");
  const [gb, setGb] = useState("100");
  const [days, setDays] = useState("30");
  const [label, setLabel] = useState("月卡卡密 100GB");

  const filtered =
    filter === "all"
      ? giftCards
      : filter === "available"
        ? giftCards.filter((g) => g.redeemed_by === null)
        : giftCards.filter((g) => g.redeemed_by !== null);

  const handleBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await proxyApi.adminBatchGiftCards(adminToken, {
        count: Number(count) || 5,
        traffic_gb: Number(gb) || 100,
        duration_days: Number(days) || 30,
        plan_name: label.trim() || "卡密充值",
      });
      toast.success(`已批量生成 ${created.length} 张礼品卡`);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "批量发卡失败");
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="批量生成礼包卡 / 卡密"
          description="对接 POST /api/v1/admin/gift-cards/batch，可直接导出给发卡渠道"
          icon={<Gift className="h-4 w-4 text-rose-400" />}
        />
        <CardContent>
          <form onSubmit={handleBatch} className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            <input
              type="number"
              value={count}
              onChange={(e) => setCount(e.target.value)}
              placeholder="数量 (1-100)"
              className={`${INPUT_CLS} font-mono`}
            />
            <input
              type="number"
              value={gb}
              onChange={(e) => setGb(e.target.value)}
              placeholder="流量 GB"
              className={`${INPUT_CLS} font-mono`}
            />
            <input
              type="number"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              placeholder="有效天数"
              className={`${INPUT_CLS} font-mono`}
            />
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="卡密备注 / 套餐名"
              className={INPUT_CLS}
            />
            <button
              type="submit"
              className="col-span-2 inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-500 sm:col-span-1"
            >
              <Plus className="h-3.5 w-3.5" />
              批量发卡
            </button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader
          title={`卡密库存 (${filtered.length})`}
          action={
            <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950/70 p-1">
              {(
                [
                  { id: "all", label: "全部" },
                  { id: "available", label: "可用" },
                  { id: "redeemed", label: "已核销" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                    filter === f.id
                      ? "bg-slate-800 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          }
        />
        <CardContent>
          {filtered.length === 0 ? (
            <EmptyState title="暂无礼品卡记录" />
          ) : (
            <Table>
              <TableHead>
                <tr>
                  <TableTh>卡密代码</TableTh>
                  <TableTh>套餐名称</TableTh>
                  <TableTh>额度</TableTh>
                  <TableTh>状态</TableTh>
                  <TableTh>创建时间</TableTh>
                  <TableTh className="text-right">操作</TableTh>
                </tr>
              </TableHead>
              <TableBody>
                {filtered.map((c) => (
                  <TableRow key={c.id}>
                    <TableTd className="font-mono font-semibold text-white">{c.code}</TableTd>
                    <TableTd>{c.plan_name}</TableTd>
                    <TableTd className="font-mono text-slate-300">
                      +{c.traffic_gb} GB / +{c.duration_days} 天
                    </TableTd>
                    <TableTd>
                      <Badge tone={c.redeemed_by === null ? "success" : "default"} dot>
                        {c.redeemed_by === null ? "可用" : `已核销 (#${c.redeemed_by})`}
                      </Badge>
                    </TableTd>
                    <TableTd className="font-mono text-slate-400">
                      {formatDateTime(c.created_at)}
                    </TableTd>
                    <TableTd className="text-right">
                      {c.redeemed_by === null ? (
                        <button
                          type="button"
                          onClick={() => copyText(c.code, `卡密 ${c.code}`)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
                        >
                          <Copy className="h-3 w-3" />
                          复制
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
    </div>
  );
}
