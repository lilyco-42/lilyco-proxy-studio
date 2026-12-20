import { showWallet } from "../../lib/wallet";
import { useWallet } from "../../lib/useWallet";
import { WalletTopup } from "./WalletTopup";

export function WalletPage({ subToken }: { subToken: string }) {
  const { walletError, walletStatus, walletBalance, refreshWallet, ledger } = useWallet(subToken, true);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section className="rounded-2xl border border-[#75d6b2]/20 bg-[#142620] p-5">
        <p className="text-sm text-[#9edec9]">实付积分</p>
        <p className="mt-1 text-4xl font-semibold tabular-nums text-white">{walletBalance?.paid_balance ?? "—"}</p>
        <p className="mt-3 text-sm text-[#b4cfca]">充值只增加钱包余额。开通服务前，还需选择套餐或兑换会员。</p>
        {!subToken && <a href="/account/?from=wallet" className="mt-3 inline-flex min-h-11 items-center font-semibold text-[#75d6b2] underline">登录 Lilyco 账号充值</a>}
      </section>
      {!showWallet && <p role="status">当前未开放充值。</p>}
      {walletError && <p role="status" className="text-sm text-[#f5c266]">
        余额读取失败，请勿重复付款。<button type="button" className="underline" onClick={() => void refreshWallet().catch(() => {})}>重新读取</button>
      </p>}
      {showWallet && subToken && (!walletError || walletStatus) && (
        <WalletTopup key={subToken} token={subToken} status={walletStatus}
          balance={walletBalance} onRefresh={refreshWallet} />
      )}
      {ledger.length > 0 && <details className="rounded-2xl border border-white/10 p-4 text-sm text-[#dedede]">
        <summary className="cursor-pointer">近期积分明细</summary>
        {ledger.map((item) => <div key={item.id} className="mt-3 flex justify-between gap-3">
          <span>{item.note} · {new Date(item.created_at * 1000).toLocaleString()}</span>
          <strong className="tabular-nums">{item.delta > 0 ? "+" : ""}{item.delta}</strong>
        </div>)}
      </details>}

      <nav className="flex flex-wrap gap-3 text-sm text-[#75d6b2]" aria-label="积分用途">
        <a href="#/memberships" className="inline-flex min-h-11 items-center rounded-xl border border-white/15 px-4">兑换应用会员 →</a>
        <a href="#/vpn/plans" className="inline-flex min-h-11 items-center rounded-xl border border-white/15 px-4">查看 VPN 套餐 →</a>
      </nav>
    </div>
  );
}
