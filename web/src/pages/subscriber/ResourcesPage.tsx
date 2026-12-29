import { AccountPassword, type PasswordProps } from "./AccountPassword";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import { API_BASE } from "../../api";
import { resourcesCatalog as catalog } from "../../lib/resources";
import { Card, CardContent, CardHeader } from "../../components/ui";
import { EcosystemActivationCard } from "../../components/EcosystemActivationCard";

type AccountStatus = "account_pending" | "account_ready" | "account_guest" | "account_error";

export function ResourcesPage({ onSignOut, ...account }: PasswordProps & { onSignOut: () => Promise<void> }) {
  const [revision, setRevision] = useState(0);
  const [status, setStatus] = useState<AccountStatus>("account_pending");

  useEffect(() => {
    const controller = new AbortController();
    void fetch(`${API_BASE}/api/v1/account/session?t=${Date.now()}`, {
      cache: "no-store",
      signal: controller.signal,
    }).then(async response => {
      if (response.status === 401) {
        setStatus("account_guest");
        return;
      }
      if (!response.ok) throw new Error();
      const identity: unknown = await response.json();
      if (!identity || typeof identity !== "object" || !("id" in identity) || typeof identity.id !== "string") {
        throw new Error();
      }
      setStatus("account_ready");
    }).catch(() => {
      if (!controller.signal.aborted) setStatus("account_error");
    });
    return () => controller.abort();
  }, [revision]);

  return (
    <div className="space-y-4 pb-[env(safe-area-inset-bottom)]">
      <Card>
        <CardHeader title={catalog.account_title} />
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="text-sm text-[var(--lyco-sys-on-surface-variant)]">{catalog[status]}</p>
          {status === "account_ready" && <button type="button" onClick={() => {
            setStatus("account_pending");
            void onSignOut().finally(() => setRevision(n => n + 1));
          }} className="min-h-11 rounded-full border border-[var(--lyco-sys-outline-variant)] px-4 text-sm text-[var(--lyco-sys-on-surface)]">退出本浏览器全部应用</button>}
          {(status === "account_guest" || status === "account_error") && (
            <a href="/account/?from=resources"
              className="inline-flex min-h-11 items-center rounded-full bg-[var(--lyco-sys-primary)] px-5 text-sm font-medium text-[var(--lyco-sys-on-primary)]">
              {catalog.sign_in}
            </a>
          )}
        </CardContent>
      </Card>
      {status === "account_ready" && account.subToken
        ? <AccountPassword key={account.subToken} {...account} />
        : status !== "account_pending" && (
          <a className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--lyco-sys-link)] underline underline-offset-4" href="/account/?from=password">
            忘记密码？用原账号邮箱验证后重设
          </a>
        )}
      <nav className="flex flex-wrap gap-5 text-sm font-medium text-[var(--lyco-sys-link)]" aria-label="钱包和会员">
        <a className="inline-flex min-h-11 items-center underline underline-offset-4" href="#/wallet">钱包充值与明细</a>
        <a className="inline-flex min-h-11 items-center underline underline-offset-4" href="#/memberships">兑换与激活会员</a>
      </nav>
      {status === "account_ready" && <p className="text-sm text-[var(--lyco-sys-on-surface-variant)]">首次关联前，请确认应用中已有的账号属于你。如需切换账号，请先退出原账号。</p>}
      <EcosystemActivationCard signedIn={status === "account_ready"} />
      <div className="grid gap-3 md:grid-cols-3">
        {catalog.items.map(item => (
          <Card key={item.name} className="min-w-0">
            <CardHeader title={item.name} description={item.description} />
            <CardContent className="flex flex-wrap items-center gap-3">
              {status === "account_ready" && <a href={new URL(item.login_path, item.href).href}
                referrerPolicy="no-referrer" className="inline-flex min-h-11 items-center rounded-full bg-[var(--lyco-sys-primary)] px-4 text-sm font-medium text-[var(--lyco-sys-on-primary)]">
                使用 Lilyco 账号登录
              </a>}
              <a href={item.href} aria-label={`${catalog.open} ${item.name}`} referrerPolicy="no-referrer"
                className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[var(--lyco-sys-link)]">
                {catalog.open}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
