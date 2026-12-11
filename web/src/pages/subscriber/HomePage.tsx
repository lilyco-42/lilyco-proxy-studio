import { Copy, Smartphone } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  API_BASE,
  copyText,
  formatBytes,
  formatDate,
  proxyApi,
  type NodeRecord,
  type SubscriberPortal,
} from "../../api";
import type { RoutePath } from "../../lib/router";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  SkeletonCard,
} from "../../components/ui";
import { SubscriberExtras } from "./SubscriberExtras";
import { EmailAccountAccess } from "./EmailAccountAccess";
import { clientGuide } from "../../lib/clientGuide";

interface HomePageProps {
  subToken: string;
  portal: SubscriberPortal | null;
  nodes: NodeRecord[];
  loading: boolean;
  error: string | null;
  loginName: string;
  onNavigate: (path: RoutePath) => void;
  onSwitchToken: (nextToken: string) => void;
  onSignIn: (token: string, login: string) => void;
  onSignOut: () => void;
  onRefresh: () => Promise<void>;
}

export function HomePage({
  subToken,
  portal,
  nodes,
  loading,
  error,
  loginName,
  onNavigate,
  onSwitchToken,
  onSignIn,
  onSignOut,
  onRefresh,
}: HomePageProps) {
  const [credential, setCredential] = useState("");
  const [authError, setAuthError] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [accountPage, setAccountPage] = useState(window.location.pathname === "/account/");
  const [emailEnabled, setEmailEnabled] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordNote, setPasswordNote] = useState("");

  useEffect(() => {
    let active = true;
    if (!accountPage) {
      void proxyApi.emailAuthSettings()
        .then(() => { if (active) setEmailEnabled(true); })
        .catch(() => { if (active) setEmailEnabled(false); });
    }
    return () => { active = false; };
  }, [accountPage]);

  async function login(event: FormEvent) {
    event.preventDefault();
    let token = credential.trim();
    if (token.startsWith("https://")) {
      try {
        const url = new URL(token);
        const path = url.pathname.match(/^\/(?:proxy-studio\/)?(?:studio\/api\/sub|panel\/api\/sub|api\/sub|sub)\/([^/]+)(?:\/[^/]+)?\/?$/);
        token = path ? decodeURIComponent(path[1]) : "";
      } catch { token = ""; }
    }
    if (!token || /[\s/?#]/.test(token)) {
      setAuthError("请输入可用的订阅链接或令牌。");
      return;
    }
    setSigningIn(true);
    setAuthError("");
    try {
      const account = await proxyApi.loginSubscriber(token);
      onSwitchToken(account.sub_token);
      setCredential("");
    } catch {
      setAuthError("登录失败，请核对订阅凭证后重试。");
    } finally {
      setSigningIn(false);
    }
  }

  if (accountPage) {
    return <EmailAccountAccess onSignIn={(token, login) => {
      const params = new URLSearchParams(window.location.search);
      const continuation = new URLSearchParams();
      for (const name of ["client_id", "state", "code_challenge"]) {
        const value = params.get(name);
        if (value) continuation.set(name, value);
      }
      onSignIn(token, login);
      if (continuation.size === 3) {
        window.location.assign(`/api/v1/account/authorize?${continuation}`);
        return;
      }
      const destination = params.get("from") === "resources" ? "/#/resources" : "/#/home";
      window.history.replaceState(null, "", "/#/home");
      if (destination === "/#/resources") onNavigate("/resources");
      setAccountPage(false);
    }} />;
  }

  if (loading && !portal && subToken) {
    return (
      <div className="space-y-4">
        <SkeletonCard />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  if (!portal) {
    return (
      <Card>
        <CardHeader title="登录我的订阅" description="登录后可查看套餐、额度与订单。" />
        <CardContent>
          {emailEnabled && (
            <a href="/account/" className="mb-5 inline-flex min-h-11 items-center rounded-lg bg-[#75d6b2] px-4 text-base font-semibold text-[#171717]">
              邮箱登录或注册
            </a>
          )}
          <a href="/account/" className="mb-5 ml-0 inline-flex min-h-11 items-center rounded-lg border border-white/[0.12] px-4 text-base font-medium text-[#ececec] sm:ml-3">
            用户名密码登录
          </a>
          <form onSubmit={login} className="space-y-3">
            <label htmlFor="subscription-login" className="block text-sm">订阅链接或令牌</label>
            <div className="flex flex-wrap gap-2">
              <input id="subscription-login" type="password" value={credential}
                onChange={(event) => setCredential(event.target.value)} autoComplete="off"
                className="min-h-11 min-w-0 flex-1 rounded-lg border border-white/15 bg-[#171717] px-3 text-base" />
              <button type="submit" disabled={signingIn || !credential.trim()}
                className="min-h-11 rounded-lg bg-white px-4 text-sm font-medium text-[#171717] disabled:opacity-50">
                {signingIn ? "正在登录…" : "登录"}
              </button>
            </div>
            {(authError || subToken) && <p role="status" className="text-sm text-amber-300">
              {authError || (error ? "暂时无法读取订阅，请刷新或重新登录。" : "当前会话已失效，请重新登录。")}
            </p>}
            <div className="flex flex-wrap gap-x-4">
              <a href="#/shop" className="inline-flex min-h-11 items-center text-sm text-[#75d6b2] underline">前往购买套餐与充值</a>
              <a href="#/guide" className="inline-flex min-h-11 items-center text-sm text-[#75d6b2] underline">{clientGuide.title}</a>
            </div>
          </form>
        </CardContent>
      </Card>
    );
  }

  const isRunning = portal.user.enabled && portal.remaining_bytes > 0;
  const fullSubUrl = `${window.location.origin}${API_BASE}${portal.sub_path}`;

  const handleCancelOrder = async (orderNo: string) => {
    try {
      await proxyApi.cancelPendingOrder(subToken, orderNo);
      toast.success(`已取消待支付订单 ${orderNo}`);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "取消订单失败");
    }
  };

  const handleResetMySub = async () => {
    if (!window.confirm("重置订阅链接后旧链接立即失效，确认重置？")) return;
    try {
      const updated = await proxyApi.resetMySecurity(subToken);
      onSwitchToken(updated.sub_token);
      toast.success("已重置专属订阅链接与 UUID，请重新导入客户端");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "重置失败");
    }
  };

  const setPassword = async (event: FormEvent) => {
    event.preventDefault();
    setSavingPassword(true);
    setPasswordNote("");
    try {
      const session = await proxyApi.setPassword(subToken, newPassword);
      onSignIn(session.sub_token, session.login);
      setNewPassword("");
      setPasswordNote("密码已保存，下次可直接用用户名或邮箱登录。");
      toast.success("密码已保存");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "设置密码失败");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ChatGPT-style Calm Hero Card */}
      <section className="rounded-3xl border border-white/[0.08] bg-[#2a2a2a]/80 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  isRunning ? "bg-[#10a37f]" : "bg-amber-400"
                }`}
              />
              <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#ececec]">
                {portal.user.plan_name}
              </h2>
              <Badge tone={isRunning ? "success" : "warning"}>
                {isRunning ? "运行中" : "已暂停"}
              </Badge>
            </div>
            <p className="mt-2 text-[13px] text-[#9b9b9b]">
              账号 <span className="text-[#ececec]">{loginName || portal.user.username}</span> · 到期日{" "}
              <span className="text-[#ececec]">{formatDate(portal.user.expire_at)}</span> · 在线节点{" "}
              <span className="text-[#ececec]">{nodes.length}</span> 个
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="#/guide"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-medium text-[#171717] transition hover:bg-[#e3e3e3]"
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              {clientGuide.title}
            </a>
            <button
              type="button"
              onClick={() => copyText(fullSubUrl, "订阅链接")}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/[0.14] bg-transparent px-4 py-2.5 text-[13px] font-medium text-[#ececec] transition hover:bg-white/[0.06]"
            >
              <Copy className="h-3.5 w-3.5" />
              复制链接
            </button>
            <button type="button" onClick={onSignOut}
              className="min-h-11 rounded-full border border-white/[0.14] px-4 text-sm text-[#ececec] hover:bg-white/[0.06]">
              退出登录
            </button>
          </div>
        </div>

        {/* Clean Thin Usage Bar */}
        <div className="mt-8 space-y-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
            <span className="text-[#9b9b9b]">
              已用流量{" "}
              <span className="font-mono font-medium text-[#ececec] tabular-nums">
                {formatBytes(portal.used_bytes)}
              </span>{" "}
              / <span className="font-mono tabular-nums">{formatBytes(portal.user.total_bytes)}</span>
            </span>
            <span className="font-mono text-xs text-[#b4b4b4] tabular-nums">
              剩余 {formatBytes(portal.remaining_bytes)} ({(100 - portal.usage_pct).toFixed(1)}%)
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                portal.usage_pct > 85 ? "bg-rose-400" : "bg-white/90"
              }`}
              style={{ width: `${Math.min(100, Math.max(2, portal.usage_pct))}%` }}
            />
          </div>
        </div>

        {/* Minimal Share-style Subscription Link Pill */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-[#171717] px-4 py-3">
          <div className="min-w-0 flex-1 font-mono text-xs text-[#d4d4d4] truncate">
            {fullSubUrl}
          </div>
          <div className="flex items-center gap-3 shrink-0 text-xs">
            <button
              type="button"
              onClick={() => copyText(fullSubUrl, "订阅链接")}
              className="font-medium text-[#ececec] hover:underline"
            >
              复制
            </button>
            <button
              type="button"
              onClick={() => void handleResetMySub()}
              className="text-[#8e8e8e] hover:text-rose-400"
            >
              重置
            </button>
            <button
              type="button"
              onClick={() => onNavigate("/shop")}
              className="font-medium text-[#10a37f] hover:underline"
            >
              续费扩容 →
            </button>
          </div>
        </div>
      </section>

      {/* Clean Recent Orders */}
      <Card>
        <CardHeader
          title="账号与密码"
          description={loginName ? `当前登录名：${loginName}` : "为当前账户设置密码，下次可直接用用户名或邮箱登录。"}
        />
        <CardContent>
          <form onSubmit={setPassword} className="flex flex-wrap items-end gap-3">
            <div className="min-w-0 flex-1">
              <label htmlFor="new-password" className="mb-1 block text-sm text-[#b4b4b4]">新密码（至少 8 位）</label>
              <input id="new-password" type="password" autoComplete="new-password" minLength={8} maxLength={128}
                value={newPassword} onChange={(event) => setNewPassword(event.target.value)}
                className="min-h-11 w-full rounded-lg border border-white/15 bg-[#171717] px-3 text-base" required />
            </div>
            <button type="submit" disabled={savingPassword || newPassword.length < 8}
              className="min-h-11 rounded-lg bg-white px-4 text-sm font-medium text-[#171717] disabled:opacity-50">
              {savingPassword ? "保存中…" : "设置密码"}
            </button>
          </form>
          {passwordNote && <p role="status" className="mt-2 text-sm text-[#75d6b2]">{passwordNote}</p>}
        </CardContent>
      </Card>

      {/* Clean Recent Orders */}
      <Card>
        <CardHeader
          title="最近订单"
          description={`共 ${portal.orders.length} 笔记录`}
          action={
            <button
              type="button"
              onClick={() => onNavigate("/guide")}
              className="text-xs font-medium text-[#b4b4b4] transition hover:text-[#ececec]"
            >
              客户端教程 →
            </button>
          }
        />
        <CardContent>
          {portal.orders.length === 0 ? (
            <EmptyState
              title="暂无购买记录"
              description="前往「购买套餐」选择适合你的方案"
              action={
                <button
                  type="button"
                  onClick={() => onNavigate("/shop")}
                  className="rounded-full bg-white px-4 py-2 text-xs font-medium text-[#171717] hover:bg-[#e3e3e3]"
                >
                  查看方案
                </button>
              }
            />
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {portal.orders.slice(0, 4).map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between py-3 first:pt-0 last:pb-0 text-xs"
                >
                  <div>
                    <div className="font-medium text-[#ececec]">{o.plan_name}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#8e8e8e]">{o.order_no}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-medium text-[#ececec] tabular-nums">
                      ¥{o.amount_cny.toFixed(2)}
                    </span>
                    <Badge
                      tone={
                        o.status === "paid"
                          ? "success"
                          : o.status === "pending"
                            ? "warning"
                            : "default"
                      }
                    >
                      {o.status}
                    </Badge>
                    {o.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => void handleCancelOrder(o.order_no)}
                        className="text-[11px] text-[#8e8e8e] hover:text-rose-400"
                      >
                        取消
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <SubscriberExtras
        emailEnabled={emailEnabled}
        subToken={subToken}
        referral={portal.referral}
        tickets={portal.tickets}
        onSwitchToken={onSwitchToken}
        onRefresh={onRefresh}
      />
    </div>
  );
}
