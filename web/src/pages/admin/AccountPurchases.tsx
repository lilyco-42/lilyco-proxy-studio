import { useState } from "react";
import { ShoppingBag, Ticket, Wallet } from "lucide-react";
import type { GiftCardRecord, OrderRecord } from "../../types";

export const generated = (name: string) =>
  /^user_[a-f\d]{12}4[a-f\d]{3}[89ab][a-f\d]{15}$/i.test(name);
export const displayName = (r: {
  username: string;
  login?: string | null;
  email: string;
  id: number | null;
}) =>
  r.login && !generated(r.login)
    ? r.login
    : generated(r.username)
      ? r.email || "主站账号 #" + r.id
      : r.username;
const labels: Record<string, string> = {
  closed: "已关闭",
  paid: "已支付",
  pending: "待支付",
  cancelled: "已取消",
  expired: "已过期",
  failed: "失败",
  refunded: "已退款",
  alipay: "支付宝",
  wechat: "微信支付",
  afdian: "爱发电",
  points_topup: "积分充值",
  moji_go: "墨页 Go",
  moji_plus: "墨页 Plus",
  moji_pro: "墨页 Pro",
};
export const human = (s: string) => (Object.hasOwn(labels, s) ? labels[s] : s);
type Entry = {
  time: number;
  kind: string;
  reference: string;
  amount: number | null;
  status: string;
};
type Props = {
  data: {
    id: number;
    points?: Entry[];
    payments?: Entry[];
    redemptions?: Entry[];
    orders?: Entry[];
  };
  orders: OrderRecord[];
  cards: GiftCardRecord[];
};
const money = (amount: number | null) =>
  amount === null ? "—" : "¥" + amount.toFixed(2);
export function Purchases({ data, orders, cards }: Props) {
  const [expanded, expand] = useState(false);
  const paid = (data.orders ?? []).filter((r) => r.status === "paid");
  const topups = (data.payments ?? []).filter((r) => r.status === "paid");
  const gifts = cards.filter((c) => c.redeemed_by === data.id);
  const deltas = new Map(
    data.points?.filter((p) => p.reference).map((p) => [p.reference, p.amount]),
  );
  const records = [
    ...paid.map((r) => {
      const o = orders.find(
        (x) => x.user_id === data.id && x.order_no === r.reference,
      );
      const cost = deltas.get("wallet:" + r.reference);
      const redeemed = cost != null && cost < 0;
      return {
        ...r,
        label: "VPN · " + r.kind,
        info: o
          ? o.traffic_gb + " GB · " + o.duration_days + " 天"
          : "套餐订单",
        amount: redeemed ? -cost + " 积分" : money(r.amount),
        tag: redeemed ? "积分兑换" : "已支付",
      };
    }),
    ...(data.redemptions ?? []).map((r) => ({
      ...r,
      label: human(r.kind),
      info: r.status,
      amount: r.amount === null ? "—" : r.amount + " 积分",
      tag: "已兑换",
    })),
    ...gifts.map((g) => ({
      time: g.redeemed_at ?? 0,
      label: "礼品卡 · " + g.plan_name,
      info: g.traffic_gb + " GB · " + g.duration_days + " 天",
      reference: "卡片 #" + g.id,
      amount: "礼品卡",
      tag: "已核销",
    })),
    ...topups.map((r) => ({
      ...r,
      label: "钱包充值",
      info:
        [human(r.kind), deltas.get(r.kind + ":topup:" + r.reference)]
          .filter(Boolean)
          .join(" · ") +
        (deltas.get(r.kind + ":topup:" + r.reference) ? " 积分" : ""),
      amount: money(r.amount),
      tag: "已到账",
    })),
  ].sort((a, b) => b.time - a.time);
  const sums =
    topups.reduce((s, t) => s + Math.round((t.amount ?? 0) * 100), 0) / 100;
  return (
    <section className="rounded-2xl border border-[#86dcc0]/20 bg-[#182622] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-lg font-semibold">
          <ShoppingBag size={19} className="text-[#93dfc0]" />
          购买与兑换
        </h3>
        <span className="text-xs text-[#b1c7bf]">
          订单和流水各取最近 25 条，另列已核销礼品卡
        </span>
      </div>
      <div className="my-4 grid gap-2 sm:grid-cols-3">
        {(
          [
            ["已付套餐", data.orders ? paid.length + " 笔" : "—", ShoppingBag],
            [
              "会员兑换",
              data.redemptions ? data.redemptions.length + " 笔" : "—",
              Ticket,
            ],
            ["钱包充值", data.payments ? money(sums) : "—", Wallet],
          ] as const
        ).map(([name, value, Icon]) => (
          <div
            key={name}
            className="flex items-center justify-between rounded-xl bg-white/5 p-3 sm:block"
          >
            <div className="flex items-center gap-2 text-sm text-[#b1c7bf]">
              <Icon size={15} />
              {name}
            </div>
            <strong className="text-xl tabular-nums">{value}</strong>
          </div>
        ))}
      </div>
      {records.length === 0 && (
        <p className="py-3 text-sm">已接入的记录中暂无成功交易</p>
      )}
      {(expanded ? records : records.slice(0, 4)).map((r, i) => (
        <div
          key={i}
          className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 py-3 text-sm"
        >
          <div className="min-w-0">
            <strong>{r.label}</strong>
            <span className="ml-2 text-[#b1c7bf]">{r.info}</span>
            <div className="mt-1 text-xs text-[#b1c7bf]">
              {r.time
                ? new Date(r.time * 1000).toLocaleString("zh-CN", {
                    hour12: false,
                  })
                : "—"}{" "}
              · {r.reference}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <strong>{r.amount}</strong>
            <span className="rounded-md bg-[#93dfc0]/10 px-2 py-1 text-xs text-[#93dfc0]">
              {r.tag}
            </span>
          </div>
        </div>
      ))}
      {records.length > 4 && (
        <button
          className="min-h-11 text-sm text-[#a0e7ce]"
          onClick={() => expand(!expanded)}
        >
          {expanded ? "收起" : "查看全部 " + records.length + " 条"}
        </button>
      )}
      <p className="text-xs leading-5 text-[#b1c7bf]">
        套餐优先显示关联流水的积分扣款，未匹配时显示订单标价。充值单独统计，激活状态见应用权益。待支付、取消和退款见下方流水。
      </p>
    </section>
  );
}
