import { SubscriptionLines, lineStatus } from "./SubscriptionLines";
import { AccountPassword } from "./AccountPassword";
import { WALLET_SESSION_TOKEN, WALLET_LOGIN_KEY } from "../../lib/useStudioData";
import { Smartphone } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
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
import { EmailAccountAccess, type AccessMode } from "./EmailAccountAccess";
import { clientGuide } from "../../lib/clientGuide";
import { CommunityGroupCard } from "../../components/CommunityGroupCard";
import { EcosystemActivationCard } from "../../components/EcosystemActivationCard";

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
  const isAccountEntry = () => {
    if (window.location.pathname === "/account" || window.location.pathname === "/account/") return true;
    const from = new URLSearchParams(window.location.search).get("from");
    return Boolean(from && ["resources", "wallet", "memberships", "vpn", "password"].includes(from));
  };
  const [accountPage, setAccountPage] = useState(isAccountEntry);
  const [accessMode, setAccessMode] = useState<AccessMode | undefined>(undefined);
  const [emailEnabled, setEmailEnabled] = useState(true);

  useEffect(() => {
    const onPopState = () => setAccountPage(isAccountEntry());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  function openAccountAccess(mode: AccessMode) {
    setAccessMode(mode);
    setAccountPage(true);
    setAuthError("");
    const target = mode === "password" ? "/account/" : `/account/?tab=${mode}`;
    try {
      window.history.pushState(null, "", target);
    } catch {
      window.location.assign(target);
    }
  }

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
        token = path ? decodeURIComponent(path[1]) : url.searchParams.get("token") || "";
      } catch { token = ""; }
    }
    if (!token || /[\s/?#]/.test(token)) {
      setAuthError("请输入可用的订阅链接或令牌；如使用账号密码、注册或邮箱验证码，请点击上方按钮。");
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
    return (
      <EmailAccountAccess
        initialMode={accessMode}
        onUseToken={() => {
          setAccountPage(false);
          try {
            window.history.replaceState(null, "", "/#/home");
          } catch {
            /* ignore */
          }
        }}
        onSignIn={(token, login) => {
          const params = new URLSearchParams(window.location.search);
          const continuation = new URLSearchParams();
          for (const name of ["client_id", "state", "code_challenge", "redirect_uri"]) {
            const value = params.get(name);
            if (value) continuation.set(name, value);
          }
          onSignIn(token, login);
          if (
            continuation.has("client_id") &&
            continuation.has("state") &&
            continuation.has("code_challenge")
          ) {
            // Navigation can precede the React persistence effect on a cross-site sign-in.
            try {
              localStorage.setItem(WALLET_SESSION_TOKEN, token);
              if (login) localStorage.setItem(WALLET_LOGIN_KEY, login);
              else localStorage.removeItem(WALLET_LOGIN_KEY);
            } catch {
              // The HttpOnly login session still authorizes the selected application.
            }
            window.location.assign(`/api/v1/account/authorize?${continuation}`);
            return;
          }
          const from = params.get("from");
          const intendedPlan = params.get("plan");
          const intendedSku = params.get("sku");
          if (intendedPlan) {
            try {
              sessionStorage.setItem("lilyco_intent_plan_v1", intendedPlan);
            } catch {
              /* ignore */
            }
          }
          const target = from === "wallet" ? "/wallet" : from === "memberships" ? "/memberships"
            : from === "vpn" ? "/vpn/plans" : (from === "resources" || from === "password") ? "/resources" : "/home";
          const nextHash =
            target === "/vpn/plans" && intendedPlan
              ? `/#/vpn/plans?plan=${encodeURIComponent(intendedPlan)}`
              : target === "/memberships" && intendedSku
                ? `/#/memberships?sku=${encodeURIComponent(intendedSku)}`
                : "/#/home";
          window.history.replaceState(null, "", nextHash);
          if (target !== "/home") onNavigate(target);
          setAccountPage(false);
        }}
      />
    );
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
          <div className="mb-5 flex flex-wrap gap-2.5">
            <a
              href="/account/"
              onClick={(event) => {
                if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {
                  event.preventDefault();
                  openAccountAccess("password");
                }
              }}
              className="inline-flex min-h-11 items-center rounded-full bg-[var(--lyco-sys-primary)] px-5 text-sm font-semibold text-[var(--lyco-sys-on-primary)]"
            >
              密码登录
            </a>
            <a
              href="/account/?tab=register"
              onClick={(event) => {
                if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {
                  event.preventDefault();
                  openAccountAccess("register");
                }
              }}
              className="inline-flex min-h-11 items-center rounded-full border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-container)] px-5 text-sm font-medium text-[var(--lyco-sys-on-surface)]"
            >
              注册新账号
            </a>
            {emailEnabled && (
              <a
                href="/account/?tab=email"
                onClick={(event) => {
                  if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {
                    event.preventDefault();
                    openAccountAccess("email");
                  }
                }}
                className="inline-flex min-h-11 items-center rounded-full border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-container)] px-5 text-sm font-medium text-[var(--lyco-sys-on-surface)]"
              >
                邮箱验证码登录
              </a>
            )}
          </div>
          <form onSubmit={login} className="space-y-3 border-t border-[var(--lyco-sys-outline-variant)] pt-4">
            <label htmlFor="subscription-login" className="block text-sm font-medium text-[var(--lyco-sys-on-surface)]">
              或使用订阅链接 / 令牌登录
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="subscription-login"
                type="password"
                value={credential}
                onChange={(event) => {
                  setCredential(event.target.value);
                  if (authError) setAuthError("");
                }}
                placeholder="粘贴订阅链接（https://...）或令牌"
                autoComplete="off"
                className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-control)] px-3.5 text-base text-[var(--lyco-sys-on-surface)] placeholder:text-[var(--lyco-sys-on-surface-variant)]"
              />
              <button
                type="submit"
                disabled={signingIn}
                className="min-h-11 rounded-full bg-[var(--lyco-sys-primary)] px-5 text-sm font-medium text-[var(--lyco-sys-on-primary)] disabled:opacity-45"
              >
                {signingIn ? "正在登录…" : "令牌登录"}
              </button>
            </div>
            {(authError || subToken) && (
              <p role="status" className="text-sm text-[var(--lyco-sys-warning)]">
                {authError || (error ? "暂时无法读取订阅，请刷新或重新登录。" : "当前会话已失效，请重新登录。")}
              </p>
            )}
            <div className="flex flex-wrap gap-x-4">
              <a href="#/vpn/plans" className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--lyco-sys-link)] underline underline-offset-4">
                查看 VPN 套餐
              </a>
              <a href="#/guide" className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--lyco-sys-link)] underline underline-offset-4">
                {clientGuide.title}
              </a>
            </div>
          </form>
        </CardContent>
      </Card>
    );
  }

  const lines = portal.subscriptions?.length ? portal.subscriptions : [{
    id:0, main:true, label:"", plan:portal.user.plan_name, paused:false, enabled:portal.user.enabled,
    used:portal.used_bytes, total:portal.user.total_bytes, expires:portal.user.expire_at,
    path:portal.sub_path, order_suffix:null
  }];
  const multi = lines.length > 1;
  const active = lines.filter(s=>lineStatus(s)==="运行中");
  const isRunning = active.length > 0;
  const nowSec = Math.floor(Date.now() / 1000);
  const latestActiveExpire = active.length ? Math.max(...active.map((s) => s.expires)) : 0;
  const daysLeft = latestActiveExpire > nowSec ? Math.max(1, Math.ceil((latestActiveExpire - nowSec) / 86400)) : 0;
  const isExpiringSoon = isRunning && daysLeft > 0 && daysLeft <= 3;
  const isExpiredOrExhausted = !isRunning && lines.some((s) => lineStatus(s) === "已到期" || lineStatus(s) === "流量已耗尽");
  const alertMessage = isExpiredOrExhausted
    ? (lines.some((s) => lineStatus(s) === "流量已耗尽")
        ? "当前套餐流量已耗尽，代理线路已自动限制使用，请续费或升级套餐后恢复连接。"
        : "您的套餐已到期，代理线路已自动限制使用，请续费后恢复连接。")
    : isExpiringSoon
      ? `您的套餐仅剩 ${daysLeft} 天（${formatDate(latestActiveExpire)} 到期），建议提前续费以免断连。`
      : null;

  const handleCancelOrder = async (orderNo: string) => {
    try {
      await proxyApi.cancelPendingOrder(subToken, orderNo);
      toast.success(`已取消待支付订单 ${orderNo}`);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "取消订单失败");
    }
  };

  return (
    <div className="space-y-6">
      {alertMessage && (
        <div
          role="alert"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-sm ${
            isExpiredOrExhausted
              ? "border-[var(--lyco-sys-error)] bg-[var(--lyco-sys-error-container)] text-[var(--lyco-sys-on-error-container)]"
              : "border-[var(--lyco-sys-warning)] bg-[var(--lyco-sys-warning-container)] text-[var(--lyco-sys-on-warning-container)]"
          }`}
        >
          <span className="font-medium">{alertMessage}</span>
          <a
            href={isExpiredOrExhausted ? "#/vpn/plans?coupon=BACK70" : "#/vpn/plans?coupon=RENEW85"}
            className="inline-flex min-h-9 items-center rounded-full bg-[var(--lyco-sys-primary)] px-4 py-1.5 text-xs font-semibold text-[var(--lyco-sys-on-primary)] no-underline"
          >
            {isExpiredOrExhausted ? "老客 7 折立即续费 →" : "提前 85 折续费 →"}
          </a>
        </div>
      )}
      {!isRunning && !isExpiredOrExhausted && (
        <div
          role="region"
          aria-label="新客 AI 专线体验优惠"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--lyco-sys-accent)] bg-[var(--lyco-sys-accent-container)] px-5 py-4 text-sm text-[var(--lyco-sys-on-accent-container)]"
        >
          <div>
            <p className="font-semibold">
              新客专享：¥1.9 体验 3 天真 AI 专线（10GB · 日本 87ms + 美国）
            </p>
            <p className="mt-0.5 text-xs opacity-90">
              先用一杯矿泉水价实测 ChatGPT / Claude / Gemini / Cursor 秒连速度，微信/支付宝一步扫码 10 秒开通；满意再买月卡自动享 8 折！
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="#/vpn/plans?plan=trial_3d"
              className="inline-flex min-h-10 items-center rounded-full bg-[var(--lyco-sys-primary)] px-4 text-xs font-semibold text-[var(--lyco-sys-on-primary)] no-underline"
            >
              ¥1.9 立即体验 →
            </a>
            <a
              href="#/vpn/plans"
              className="inline-flex min-h-10 items-center rounded-full border border-current/25 px-3.5 text-xs font-medium text-current no-underline"
            >
              查看 8 折月卡
            </a>
          </div>
        </div>
      )}
      {/* Studio Hero Card */}
      <section className="rounded-3xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container)] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  isRunning ? "bg-[var(--lyco-sys-success)]" : "bg-[var(--lyco-sys-warning)]"
                }`}
              />
              <h2 className="text-xl font-semibold tracking-[-0.02em] text-[var(--lyco-sys-on-surface)]">
                {multi ? "订阅总览" : portal.user.plan_name}
              </h2>
              <Badge tone={isRunning ? "success" : "warning"}>
                {multi ? active.length + " / " + lines.length + " 运行中" : lineStatus(lines[0])}
              </Badge>
            </div>
            <p className="mt-2 text-[13px] text-[var(--lyco-sys-on-surface-variant)]">
              账号 <span className="font-medium text-[var(--lyco-sys-on-surface)]">{loginName || portal.user.username}</span> · {multi ? "最晚到期" : "到期日"}{" "}
              <span className="font-medium text-[var(--lyco-sys-on-surface)]">{Math.max(...lines.map(s=>s.expires)) > 0 ? formatDate(Math.max(...lines.map(s=>s.expires))) : "尚未开通"}</span> · 在线节点{" "}
              <span className="font-medium text-[var(--lyco-sys-on-surface)]">{nodes.length}</span> 个
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="#/guide"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--lyco-sys-primary)] px-5 py-2.5 text-[13px] font-medium text-[var(--lyco-sys-on-primary)] transition"
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              {clientGuide.title}
            </a>
            <button type="button" onClick={onSignOut}
              className="min-h-11 rounded-full border border-white/[0.14] px-4 text-sm text-[#ececec] hover:bg-white/[0.06]">
              退出本浏览器全部应用
            </button>
          </div>
        </div>

      </section>
      <EcosystemActivationCard signedIn />
      <SubscriptionLines lines={lines} token={subToken} refresh={onRefresh} />
      <CommunityGroupCard compact />
      <AccountPassword key={subToken} subToken={subToken} loginName={loginName} onSignIn={onSignIn} />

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
                  onClick={() => onNavigate("/vpn/plans")}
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
