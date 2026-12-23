import { useState } from "react";
import { Gift, LifeBuoy, Package, ReceiptText } from "lucide-react";
import type { GiftCardRecord, OrderRecord, TicketRecord } from "../../api";
import { ErrorState } from "../../components/ui";
import { AdminGiftCardsTab } from "./AdminGiftCardsTab";
import { AdminOrdersTab } from "./AdminOrdersTab";
import { AdminStoreTab } from "./AdminStoreTab";
import { AdminTicketsTab } from "./AdminTicketsTab";

type CommerceTab = "store" | "orders" | "tickets" | "giftcards";

interface AdminCommercePageProps {
  adminToken: string;
  orders: OrderRecord[];
  tickets: TicketRecord[];
  giftCards: GiftCardRecord[];
  loading: boolean;
  error: string | null;
  onRefresh: () => Promise<void>;
}

export function AdminCommercePage({
  adminToken,
  orders,
  tickets,
  giftCards,
  loading,
  error,
  onRefresh,
}: AdminCommercePageProps) {
  const [subTab, setSubTab] = useState<CommerceTab>("orders");

  if (error && orders.length === 0 && tickets.length === 0 && giftCards.length === 0) {
    return <ErrorState message={error} onRetry={() => void onRefresh()} />;
  }

  const orderCount = orders.length;
  const openTicketCount = tickets.filter((t) => t.status === "open").length;
  const availableGcCount = giftCards.filter((g) => g.redeemed_by === null).length;

  return (
    <div className="space-y-4">
      <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-slate-800/90 bg-slate-900/80 p-1.5">
        {(
          [
            { id: "store", label: "商品与促销", icon: Package, badge: "新" },
            { id: "orders", label: "订单管理", icon: ReceiptText, badge: orderCount },
            { id: "tickets", label: "工单客服", icon: LifeBuoy, badge: openTicketCount },
            { id: "giftcards", label: "礼包卡 / 卡密", icon: Gift, badge: availableGcCount },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                  active ? "bg-white/20 text-white" : "bg-slate-800 text-slate-300"
                }`}
              >
                {tab.badge}
              </span>
            </button>
          );
        })}
      </div>

      {subTab === "store" && <AdminStoreTab adminToken={adminToken} />}
      {subTab === "orders" && (
        <AdminOrdersTab
          adminToken={adminToken}
          orders={orders}
          loading={loading}
          onRefresh={onRefresh}
        />
      )}
      {subTab === "tickets" && (
        <AdminTicketsTab adminToken={adminToken} tickets={tickets} onRefresh={onRefresh} />
      )}
      {subTab === "giftcards" && (
        <AdminGiftCardsTab adminToken={adminToken} giftCards={giftCards} onRefresh={onRefresh} />
      )}
    </div>
  );
}
