import { useEffect, useRef, useState, type FormEvent } from "react";
import { proxyApi } from "../../api";
import { Card, CardContent, CardHeader } from "../../components/ui";

interface Turnstile {
  render: (target: HTMLElement, options: {
    sitekey: string;
    action: string;
    language: string;
    theme: "light" | "dark" | "auto";
    size: "compact" | "flexible";
    callback: (token: string) => void;
    "expired-callback": () => void;
    "error-callback": () => void;
  }) => string;
  reset: (widget: string) => void;
  remove: (widget: string) => void;
}

function turnstile() {
  return (window as Window & { turnstile?: Turnstile }).turnstile;
}

function resolveTurnstileTheme(): "light" | "dark" | "auto" {
  if (typeof document === "undefined") return "auto";
  const t = document.documentElement.dataset.theme;
  if (t === "light" || t === "dark") return t;
  return "auto";
}

const inputClass =
  "min-h-11 w-full rounded-[var(--lyco-radius-sm,8px)] border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-container-low)] px-3.5 text-base text-[var(--lyco-sys-on-surface)] placeholder:text-[var(--lyco-sys-on-surface-variant)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lyco-sys-primary)]";
const buttonClass =
  "min-h-11 w-full rounded-[var(--lyco-radius-pill,9999px)] bg-[var(--lyco-sys-primary)] px-5 text-base font-medium text-[var(--lyco-sys-on-primary)] transition-opacity disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lyco-sys-primary)]";
const linkClass =
  "min-h-11 inline-flex items-center justify-center text-center text-sm font-medium text-[var(--lyco-sys-primary)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lyco-sys-primary)]";
const tabListClass =
  "grid grid-cols-3 gap-1 rounded-[var(--lyco-radius-pill,9999px)] border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-container-low)] p-1 mb-5";
const tabBaseClass =
  "min-h-10 rounded-[var(--lyco-radius-pill,9999px)] px-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lyco-sys-primary)]";
const verificationError = "人机验证未完成，请按组件提示重试。";
/** How long to wait for Turnstile before offering the stricter no-widget path. */
const ASSISTED_AFTER_MS = 8000;

export type AccessMode = "password" | "register" | "email";

function resolveInitialMode(explicit?: AccessMode): AccessMode {
  if (explicit) return explicit;
  const params = new URLSearchParams(location.search);
  const tab = params.get("tab");
  if (tab === "register" || tab === "email" || tab === "password") return tab;
  if (params.get("from") === "password") return "email";
  return "password";
}

export function EmailAccountAccess({
  onSignIn,
  initialMode,
  onUseToken,
}: {
  onSignIn: (token: string, login: string) => void;
  initialMode?: AccessMode;
  onUseToken?: () => void;
}) {
  const challengeElement = useRef<HTMLDivElement>(null);
  const widget = useRef<string | undefined>(undefined);
  const assistedTimer = useRef<number | undefined>(undefined);
  const params = new URLSearchParams(location.search);
  const recovery = params.get("from") === "password";
  const recoverParams = new URLSearchParams({ from: "password" });
  for (const key of ["client_id", "state", "code_challenge", "redirect_uri"]) {
    const value = params.get(key);
    if (value) recoverParams.set(key, value);
  }
  const continuing =
    recoverParams.has("client_id") &&
    recoverParams.has("state") &&
    recoverParams.has("code_challenge");
  const [mode, setMode] = useState<AccessMode>(() => resolveInitialMode(initialMode));

  useEffect(() => {
    if (initialMode) setMode(initialMode);
  }, [initialMode]);
  const [account, setAccount] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [proof, setProof] = useState("");
  /** True once the widget cannot be used, so sending is allowed without a token. */
  const [assisted, setAssisted] = useState(false);
  const [challengeId, setChallengeId] = useState("");
  const [expiresIn, setExpiresIn] = useState(0);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (mode !== "email" || challengeId) return;
    let active = true;
    let resize: ResizeObserver | undefined;
    const enableAssisted = () => { if (active) setAssisted(true); };
    // Mainland networks and strict ad blockers often cannot reach
    // challenges.cloudflare.com at all, so fall back instead of trapping the user.
    assistedTimer.current = window.setTimeout(enableAssisted, ASSISTED_AFTER_MS);
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onerror = () => {
      if (!active) return;
      enableAssisted();
      setError("");
    };
    const render = async () => {
      try {
        const settings = await proxyApi.emailAuthSettings();
        const element = challengeElement.current;
        if (!active || !element) return;
        const service = turnstile();
        if (!service || !settings.site_key) throw new Error("无法加载人机验证");
        let renderedSize: "compact" | "flexible" | undefined;
        const updateSize = () => {
          const size = element.clientWidth < 300 ? "compact" : "flexible";
          if (!active || size === renderedSize) return;
          if (widget.current) service.remove(widget.current);
          setProof("");
          renderedSize = size;
          widget.current = service.render(element, {
            sitekey: settings.site_key,
            action: settings.action,
            language: "zh-cn",
            theme: resolveTurnstileTheme(),
            size,
            callback: (token) => {
              setProof(token);
              setAssisted(false);
              setError((message) => message === verificationError ? "" : message);
            },
            "expired-callback": () => setProof(""),
            "error-callback": () => {
              setProof("");
              enableAssisted();
            },
          });
        };
        updateSize();
        if (typeof ResizeObserver === "function") {
          resize = new ResizeObserver(updateSize);
          resize.observe(element);
        }
      } catch {
        if (active) enableAssisted();
      }
    };
    if (turnstile()) {
      void render();
    } else {
      script.onload = () => void render();
      document.head.append(script);
    }
    return () => {
      active = false;
      window.clearTimeout(assistedTimer.current);
      resize?.disconnect();
      script.remove();
      if (widget.current) turnstile()?.remove(widget.current);
      widget.current = undefined;
    };
  }, [mode, challengeId]);

  function switchMode(next: AccessMode) {
    setMode(next);
    setError("");
    setProof("");
    setCode("");
    setChallengeId("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "password") {
        const session = await proxyApi.passwordLogin(account.trim(), password);
        onSignIn(session.sub_token, session.login);
        return;
      }
      if (mode === "register") {
        const session = await proxyApi.registerSubscriber({
          username: username.trim(),
          email: email.trim(),
          password,
        });
        onSignIn(session.sub_token, session.login ?? session.username);
        return;
      }
      if (challengeId) {
        const session = await proxyApi.verifyEmailCode(challengeId, code);
        onSignIn(session.sub_token, "");
      } else {
        const challenge = await proxyApi.requestEmailCode(email.trim(), proof);
        setExpiresIn(challenge.expires_in);
        setChallengeId(challenge.challenge_id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "请求失败，请稍后重试。");
      if (mode === "email" && !challengeId) {
        setProof("");
        if (widget.current) turnstile()?.reset(widget.current);
        setAssisted(true);
      }
    } finally {
      setBusy(false);
    }
  }

  const title =
    mode === "password"
      ? "登录 Lilyco 账号"
      : mode === "register"
        ? "创建 Lilyco 账号"
        : recovery
          ? "找回 Lilyco 账号密码"
          : "邮箱验证码登录";

  const description =
    mode === "password"
      ? "使用已有用户名或邮箱登录，继续访问订阅、墨页、音乐与作品库。"
      : mode === "register"
        ? "一个 Lilyco 账号通行全站服务。注册走 Supabase 独立认证通道，稳定不中断。"
        : recovery && continuing
          ? "请用原账号绑定的邮箱验证登录，完成后会返回应用。可在 Lilyco 账号中心设置新密码。"
          : recovery
            ? "请填写原账号绑定的邮箱。验证后在账号中心设置新密码。使用其他邮箱可能会创建新账号。"
            : "验证邮箱即可登录 Lilyco 账号，首次使用此邮箱会创建账户。";

  const intendedPlan = params.get("plan") ?? "";
  const intendedPlanBanner =
    intendedPlan === "trial_3d"
      ? "登录或 10 秒免费注册后，将自动弹出「AI 专线 3 天体验卡 · ¥1.9」微信/支付宝扫码支付，付款即自动开通。"
      : intendedPlan
        ? "登录或免费注册后，将自动回到已选套餐并享新客首单 8 折（WELCOME20），微信/支付宝一步扫码即刻开通。"
        : params.get("from") === "vpn"
          ? "登录或免费注册后，即可 ¥1.9 体验 3 天真 AI 专线或首单 8 折扫码直购套餐。"
          : "";

  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader title={title} description={description} />
      <CardContent>
        {intendedPlanBanner && (
          <div className="mb-4 rounded-xl border border-[var(--lyco-sys-accent)] bg-[var(--lyco-sys-accent-container)] px-3.5 py-2.5 text-xs font-medium text-[var(--lyco-sys-on-accent-container)]">
            {intendedPlanBanner}
          </div>
        )}
        <div className={tabListClass} role="tablist" aria-label="账号访问方式">
          {([
            ["password", "密码登录"],
            ["register", "注册新账号"],
            ["email", "邮箱验证码"],
          ] as const).map(([key, label]) => {
            const active = mode === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={busy}
                onClick={() => switchMode(key)}
                className={`${tabBaseClass} ${
                  active
                    ? "bg-[var(--lyco-sys-surface-container-highest)] text-[var(--lyco-sys-on-surface)] shadow-xs"
                    : "text-[var(--lyco-sys-on-surface-variant)] hover:text-[var(--lyco-sys-on-surface)]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <form onSubmit={submit} className="flex flex-col gap-3.5">
          {mode === "password" ? (
            <>
              <label htmlFor="login-account" className="block text-sm font-medium text-[var(--lyco-sys-on-surface)]">
                用户名或邮箱
              </label>
              <input
                id="login-account"
                className={inputClass}
                autoComplete="username"
                maxLength={254}
                placeholder="输入用户名或绑定邮箱"
                value={account}
                onChange={(event) => setAccount(event.target.value)}
                required
              />
              <label htmlFor="login-password" className="block text-sm font-medium text-[var(--lyco-sys-on-surface)]">
                密码
              </label>
              <input
                id="login-password"
                className={inputClass}
                type="password"
                autoComplete="current-password"
                maxLength={128}
                placeholder="输入登录密码"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button className={buttonClass} disabled={busy || !account.trim() || !password}>
                {busy ? "正在登录…" : "登录"}
              </button>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <a className={linkClass} href={`/account/?${recoverParams}`}>
                  忘记密码？通过原邮箱找回
                </a>
                {!continuing && (
                  <a
                    href="/#/home"
                    className={linkClass}
                    onClick={(event) => {
                      if (onUseToken && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {
                        event.preventDefault();
                        onUseToken();
                      }
                    }}
                  >
                    使用订阅链接或令牌
                  </a>
                )}
              </div>
            </>
          ) : mode === "register" ? (
            <>
              <label htmlFor="reg-username" className="block text-sm font-medium text-[var(--lyco-sys-on-surface)]">
                用户名
              </label>
              <input
                id="reg-username"
                className={inputClass}
                autoComplete="username"
                minLength={3}
                maxLength={32}
                pattern="[a-zA-Z0-9_-]{3,32}"
                placeholder="3-32 位字母、数字、下划线或短横线"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
              />
              <label htmlFor="reg-email" className="block text-sm font-medium text-[var(--lyco-sys-on-surface)]">
                电子邮箱（选填，用于找回密码）
              </label>
              <input
                id="reg-email"
                className={inputClass}
                autoComplete="email"
                type="email"
                maxLength={254}
                placeholder="name@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <label htmlFor="reg-password" className="block text-sm font-medium text-[var(--lyco-sys-on-surface)]">
                设置密码
              </label>
              <input
                id="reg-password"
                className={inputClass}
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                placeholder="至少 8 位字符"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button className={buttonClass} disabled={busy || username.trim().length < 3 || password.length < 8}>
                {busy ? "正在创建…" : "注册并登录"}
              </button>
            </>
          ) : challengeId ? (
            <>
              <p role="status" className="break-all text-sm text-[var(--lyco-sys-on-surface-variant)]">
                验证码已发送至 {email}，{Math.ceil(expiresIn / 60)} 分钟内有效。
              </p>
              <label htmlFor="email-code" className="block text-sm font-medium text-[var(--lyco-sys-on-surface)]">
                邮箱验证码
              </label>
              <input
                id="email-code"
                className={inputClass}
                autoComplete="one-time-code"
                inputMode="numeric"
                maxLength={8}
                placeholder="请输入 6-8 位数字验证码"
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, ""))}
                required
              />
              <div className="flex flex-wrap items-center gap-3">
                <button className={buttonClass} disabled={busy || code.length < 6 || code.length > 8}>
                  {busy ? "正在验证…" : "确认并登录"}
                </button>
                <button
                  type="button"
                  className={linkClass}
                  disabled={busy}
                  onClick={() => {
                    setCode("");
                    setProof("");
                    setError("");
                    setChallengeId("");
                  }}
                >
                  返回重发
                </button>
              </div>
            </>
          ) : (
            <>
              <label htmlFor="email-address" className="block text-sm font-medium text-[var(--lyco-sys-on-surface)]">
                电子邮箱
              </label>
              <input
                id="email-address"
                className={inputClass}
                autoComplete="email"
                type="email"
                maxLength={254}
                placeholder="name@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
              <div ref={challengeElement} className="min-w-0" />
              {assisted && (
                <p
                  role="status"
                  className="rounded-[var(--lyco-radius-sm,8px)] border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-container)] px-3 py-2 text-sm text-[var(--lyco-sys-on-surface-variant)]"
                >
                  人机验证组件无法加载，可直接发送验证码；本次会使用更严格的发送频率限制。
                </p>
              )}
              <button className={buttonClass} disabled={busy || (!proof && !assisted) || !email.trim()}>
                {busy ? "正在发送…" : "发送验证码"}
              </button>
            </>
          )}
          {error && (
            <p
              role="alert"
              className="rounded-[var(--lyco-radius-sm,8px)] bg-[var(--lyco-sys-error-container)] px-3.5 py-2.5 text-sm text-[var(--lyco-sys-on-error-container)]"
            >
              {error}
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
