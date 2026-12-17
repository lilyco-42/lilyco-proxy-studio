// Use the metric export directly to avoid loading the chat and renderer registries.
import { MetricIndicatorInline } from "@openuidev/react-ui/MetricIndicator";
import { RadialFillButton } from "@lyco-team/lilyco-ui";
import "@lyco-team/lilyco-ui/styles.css";
import { Card } from "../../components/shadcn/card";
import { Button } from "../../components/shadcn/button";
import { ChevronDown, Wallet, Coins, Clock3 } from "lucide-react";
import { useState } from "react";
import { human } from "./AccountPurchases";
import type { LedgerRow } from "./AdminAccountsPage";

const money = (cents: number) => "¥" + (cents / 100).toFixed(2);
const tones = ["#95e5c6", "#a9bffa", "#f9ce8b", "#cda3fc"];
export default function PaymentPreview({
  items,
  paidOnly,
  onFilter,
}: {
  items: LedgerRow[];
  paidOnly: boolean;
  onFilter: () => void;
}) {
  const [show, setShow] = useState(true);
  const paid = items.filter((r) => r.status === "paid");
  const groups = new Map<string, { count: number; cents: number }>();
  let total = 0,
    points = 0;
  for (const r of paid) {
    const cents = Math.round((r.amount ?? 0) * 100);
    total += cents;
    points += r.delta ?? 0;
    const g = groups.get(r.kind) ?? { count: 0, cents: 0 };
    g.count++;
    g.cents += cents;
    groups.set(r.kind, g);
  }
  const channels = Array.from(groups).sort((a, b) => b[1].cents - a[1].cents);
  const metrics = [
    { label: "本页实收", value: money(total), icon: Wallet, color: tones[0] },
    {
      label: "已支付订单积分",
      value: points.toLocaleString("zh-CN"),
      icon: Coins,
      color: tones[1],
    },
    {
      label: "待支付笔数",
      value: String(items.filter((r) => r.status === "pending").length),
      icon: Clock3,
      color: tones[2],
    },
  ];
  return (
    <section aria-label="充值概览" className="my-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">充值概览</h3>
        <RadialFillButton
          variant="pill"
          className="px-4 py-2 text-sm"
          fillColor="#19604c"
          surfaceColor="#a0e7ce"
          inkColor="#12271f"
          aria-pressed={paidOnly}
          onClick={onFilter}
        >
          {paidOnly ? "查看全部状态" : "只看已支付"}
        </RadialFillButton>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {metrics.map(({ label, value, icon: Icon, color }, i) => (
          <Card
            key={label}
            size="sm"
            className={
              "bg-[#191d1c] px-4 ring-white/10 " +
              (!i ? "col-span-2 sm:col-span-1" : "")
            }
          >
            <div className="flex items-center gap-2 text-xs text-[#c2c9c6]">
              <Icon size={15} style={{ color }} />
              {label}
            </div>
            <MetricIndicatorInline
              value={value}
              className="mt-2 text-xl font-semibold tabular-nums [overflow-wrap:anywhere] sm:text-2xl"
            />
          </Card>
        ))}
      </div>
      <div className="rounded-xl border border-white/10 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-sm">渠道实收占比</strong>
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={show}
            onClick={() => setShow(!show)}
          >
            {show ? "收起明细" : "展开明细"}
            <ChevronDown className={show ? "rotate-180" : ""} />
          </Button>
        </div>
        {total > 0 ? (
          <>
            <div
              aria-hidden
              className="my-3 flex h-2 overflow-hidden rounded-full"
            >
              {channels.map(([k, g], i) => (
                <div
                  key={k}
                  style={{
                    width: (g.cents / total) * 100 + "%",
                    background: tones[i % tones.length],
                  }}
                />
              ))}
            </div>
            {show &&
              channels.map(([k, g], i) => (
                <div
                  key={k}
                  className="flex flex-wrap items-center gap-2 py-1 text-sm tabular-nums"
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ background: tones[i % tones.length] }}
                  />
                  {human(k)}
                  <span className="text-xs text-slate-400">{g.count} 笔</span>
                  <span className="ml-auto">{money(g.cents)}</span>
                  <span className="w-14 text-right text-slate-400">
                    {((g.cents / total) * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
          </>
        ) : (
          <p className="my-3 text-sm text-slate-400">本页暂无实收金额</p>
        )}
        <p className="mt-3 border-t border-white/10 pt-3 text-xs text-slate-400">
          仅统计当前页 {items.length} 笔订单，其中 {paid.length}{" "}
          笔已支付。占比按实收金额计算。
        </p>
      </div>
    </section>
  );
}
