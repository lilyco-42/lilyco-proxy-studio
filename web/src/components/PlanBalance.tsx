import "@lyco-team/lilyco-ui/styles.css";
import "./tiers/plans.css";

export function PlanBalance({
  signedIn,
  membership = false,
  balance,
}: {
  signedIn: boolean;
  membership?: boolean;
  balance: number | null | undefined;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container-low)] px-4 py-3 text-[var(--lyco-sys-on-surface)]">
      <div className="flex flex-wrap items-baseline gap-2 text-sm">
        <span className="text-[var(--lyco-sys-on-surface-variant)]">
          {membership ? "当前可用生态积分" : "钱包实付积分"}
        </span>
        <strong className="font-semibold tabular-nums text-[var(--lyco-sys-on-surface)]">
          {signedIn ? (balance ?? "暂未获取") : "登录后查看"}
        </strong>
      </div>
      <a
        href={
          signedIn
            ? "#/wallet"
            : membership
              ? "/account/?from=memberships"
              : "/account/?from=vpn"
        }
        className="inline-flex min-h-11 items-center rounded-full bg-[var(--lyco-sys-primary)] px-5 text-sm font-medium text-[var(--lyco-sys-on-primary)] transition hover:bg-[var(--lyco-sys-primary-hover)]"
      >
        {signedIn ? "钱包充值" : "登录 Lilyco 账号"}
      </a>
    </div>
  );
}
