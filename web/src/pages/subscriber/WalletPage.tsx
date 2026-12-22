import { useMemo } from "react";
import { toast } from "sonner";
import { navigation } from "../../lib/navigation";
import { Wallet, RefreshCw, Gift, Crown, Globe, History } from "lucide-react";
import { showWallet } from "../../lib/wallet";
import { useWallet } from "../../lib/useWallet";
import { WalletTopup } from "./WalletTopup";

export function WalletPage({ subToken }: { subToken: string }) {
  const { walletError, walletStatus, walletBalance, refreshWallet, ledger } = useWallet(subToken, true);
  const refresh = useMemo(() => ({
    id: "wallet.refresh",
    label: "刷新钱包余额",
    icon: RefreshCw,
    requiresAuth: true,
    keywords: ["refresh", "余额", "shuaxin"],
    run: () => { void refreshWallet().catch(() => toast.error("余额刷新失败")); },
  }), [refreshWallet]);
  navigation.useCommand(showWallet && subToken ? refresh : null);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section className="rounded-2xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container)] p-6">
        <p className="flex items-center gap-2 text-sm font-medium text-[var(--lyco-sys-on-surface-variant)]">
          <Wallet size={18} className="text-[var(--lyco-sys-accent)]" />
          实付积分
        </p>
        <p className="mt-1.5 text-4xl font-semibold tabular-nums text-[var(--lyco-sys-on-surface)]">
          {walletBalance?.paid_balance.toLocaleString("zh-CN") ?? "—"}
        </p>
        {walletBalance && (
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-[var(--lyco-sys-on-surface-variant)]">
            <Gift size={16} />
            赠送积分 {walletBalance.bonus_balance} · 仅限部分服务
          </p>
        )}
        <p className="mt-3 text-sm text-[var(--lyco-sys-on-surface-variant)]">
          积分到账后，请在下方兑换会员或购买 VPN 套餐。充值不会自动开通服务。
        </p>
        {!subToken && (
          <a
            href="/account/?from=wallet"
            className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[var(--lyco-sys-primary)] px-5 text-sm font-semibold text-[var(--lyco-sys-on-primary)]"
          >
            登录 Lilyco 账号充值
          </a>
        )}
      </section>
      {!showWallet && <p role="status" className="text-sm text-[var(--lyco-sys-on-surface-variant)]">当前未开放充值。</p>}
      {walletError && (
        <p role="status" className="text-sm text-[var(--lyco-sys-warning)]">
          余额读取失败，请勿重复付款。
          <button type="button" className="ml-2 underline" onClick={() => void refreshWallet().catch(() => {})}>
            重新读取
          </button>
        </p>
      )}
      {showWallet && subToken && (!walletError || walletStatus) && (
        <WalletTopup key={subToken} token={subToken} status={walletStatus} onRefresh={refreshWallet} />
      )}
      {ledger.length > 0 && (
        <details className="rounded-2xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-container-low)] p-4 text-sm text-[var(--lyco-sys-on-surface)]">
          <summary className="cursor-pointer font-medium">
            <History size={16} className="mr-2 inline" />
            近期积分明细
          </summary>
          {ledger.map((item) => (
            <div key={item.id} className="mt-3 flex justify-between gap-3 border-t border-[var(--lyco-sys-outline-variant)] pt-2.5">
              <span className="text-[var(--lyco-sys-on-surface-variant)]">
                {item.note} · {new Date(item.created_at * 1000).toLocaleString()}
              </span>
              <strong className="tabular-nums">{item.delta > 0 ? "+" : ""}{item.delta}</strong>
            </div>
          ))}
        </details>
      )}

      <nav className="flex flex-wrap gap-3 text-sm font-medium text-[var(--lyco-sys-link)]" aria-label="积分用途">
        <a
          href="#/memberships"
          className="inline-flex min-h-11 items-center rounded-full border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-container)] px-4 text-[var(--lyco-sys-on-surface)] hover:bg-[var(--lyco-sys-surface-container-high)]"
        >
          <Crown size={17} className="mr-2 text-[var(--lyco-sys-accent)]" />
          兑换应用会员 →
        </a>
        <a
          href="#/vpn/plans"
          className="inline-flex min-h-11 items-center rounded-full border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-container)] px-4 text-[var(--lyco-sys-on-surface)] hover:bg-[var(--lyco-sys-surface-container-high)]"
        >
          <Globe size={17} className="mr-2 text-[var(--lyco-sys-accent)]" />
          查看 VPN 套餐 →
        </a>
      </nav>
    </div>
  );
}
