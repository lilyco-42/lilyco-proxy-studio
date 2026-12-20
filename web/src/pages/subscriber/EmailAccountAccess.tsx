import { useEffect, useRef, useState, type FormEvent } from "react";
import { proxyApi } from "../../api";
import { Card, CardContent, CardHeader } from "../../components/ui";

interface Turnstile {
  render: (target: HTMLElement, options: {
    sitekey: string;
    action: string;
    language: string;
    theme: "dark";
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

const inputClass = "min-h-11 w-full rounded-lg border border-white/15 bg-[#171717] px-3 text-base";
const buttonClass = "min-h-11 rounded-lg bg-white px-4 text-base font-medium text-[#171717] disabled:opacity-50";
const linkClass = "min-h-11 text-center content-center text-base text-[#75d6b2] underline";
const verificationError = "人机验证未完成，请按组件提示重试。";
/** How long to wait for Turnstile before offering the stricter no-widget path. */
const ASSISTED_AFTER_MS = 8000;

type Mode = "password" | "email";

export function EmailAccountAccess({ onSignIn }: { onSignIn: (token: string, login: string) => void }) {
  const challengeElement = useRef<HTMLDivElement>(null);
  const widget = useRef<string | undefined>(undefined);
  const assistedTimer = useRef<number | undefined>(undefined);
  const params = new URLSearchParams(location.search);
  const recovery = params.get("from") === "password";
  const recoverParams = new URLSearchParams({ from: "password" });
  for (const key of ["client_id", "state", "code_challenge"]) {
    const value = params.get(key);
    if (value) recoverParams.set(key, value);
  }
  const continuing = recoverParams.size === 4;
  const [mode, setMode] = useState<Mode>(recovery ? "email" : "password");
  const [account, setAccount] = useState("");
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
        if (!service) throw new Error("无法加载人机验证");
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
            theme: "dark",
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

  function switchMode(next: Mode) {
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
      if (challengeId) {
        const session = await proxyApi.verifyEmailCode(challengeId, code);
        onSignIn(session.sub_token, "");
      } else {
        const challenge = await proxyApi.requestEmailCode(email.trim(), proof);
        setExpiresIn(challenge.expires_in);
        setChallengeId(challenge.challenge_id);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "请求失败，请稍后重试。");
      if (mode === "email" && !challengeId) {
        setProof("");
        if (widget.current) turnstile()?.reset(widget.current);
        // If the send was refused because Turnstile could not be verified, allow the
        // stricter no-widget retry instead of leaving the button disabled.
        setAssisted(true);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="max-w-xl">
      <CardHeader
        title={mode === "password" ? "登录 Lilyco 账号" : recovery ? "找回 Lilyco 账号密码" : "邮箱登录或注册"}
        description={mode === "password"
          ? "使用已有用户名或邮箱登录，继续访问订阅、墨页、音乐与作品库。"
          : recovery && continuing ? "请用原账号绑定的邮箱验证登录，完成后会返回应用。可在 Lilyco 账号中心设置新密码。"
          : recovery ? "请填写原账号绑定的邮箱。验证后在账号中心设置新密码。使用其他邮箱可能会创建新账号。"
          : "验证邮箱即可登录 Lilyco 账号，首次使用此邮箱会创建账户。"}
      />
      <CardContent>
        <form onSubmit={submit} className="flex flex-col gap-3">
          {mode === "password" ? (
            <>
              <label htmlFor="login-account" className="block text-base">用户名或邮箱</label>
              <input id="login-account" className={inputClass} autoComplete="username" maxLength={254}
                value={account} onChange={(event) => setAccount(event.target.value)} required />
              <label htmlFor="login-password" className="block text-base">密码</label>
              <input id="login-password" className={inputClass} type="password" autoComplete="current-password"
                maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} required />
              <button className={buttonClass} disabled={busy || !account.trim() || !password}>
                {busy ? "正在登录…" : "登录"}
              </button>
              <a className={linkClass} href={`/account/?${recoverParams}`}>忘记密码？通过原邮箱找回</a>
              <button type="button" className={linkClass} disabled={busy} onClick={() => switchMode("email")}>
                邮箱验证码登录或注册
              </button>
            </>
          ) : challengeId ? (
            <>
              <p role="status" className="break-all text-sm">验证码已发送至 {email}，{Math.ceil(expiresIn / 60)} 分钟内有效。</p>
              <label htmlFor="email-code" className="block text-base">邮箱验证码</label>
              <input id="email-code" className={inputClass} autoComplete="one-time-code" inputMode="numeric" maxLength={8}
                placeholder="请输入 6 位数字验证码"
                value={code} onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, ""))} required />
              <div className="flex flex-wrap gap-3">
                <button className={buttonClass} disabled={busy || code.length < 6 || code.length > 8}>{busy ? "正在验证…" : "确认并登录"}</button>
                <button type="button" className={linkClass} disabled={busy}
                  onClick={() => { setCode(""); setProof(""); setError(""); setChallengeId(""); }}>
                  返回重发
                </button>
              </div>
            </>
          ) : (
            <>
              <label htmlFor="email-address" className="block text-base">电子邮箱</label>
              <input id="email-address" className={inputClass} autoComplete="email" type="email" maxLength={254}
                value={email} onChange={(event) => setEmail(event.target.value)} required />
              <div ref={challengeElement} className="min-w-0" />
              {assisted && (
                <p role="status" className="text-sm text-amber-300">
                  人机验证组件无法加载，可直接发送验证码；本次会使用更严格的发送频率限制。
                </p>
              )}
              <button className={buttonClass} disabled={busy || (!proof && !assisted) || !email.trim()}>
                {busy ? "正在发送…" : "发送验证码"}
              </button>
              <button type="button" className={linkClass} disabled={busy} onClick={() => switchMode("password")}>
                改用用户名和密码登录
              </button>
            </>
          )}
          {error && <p role="alert" className="text-sm text-amber-300">{error}</p>}
          {!continuing && <a href="/#/home" className={linkClass}>使用订阅链接或令牌</a>}
        </form>
      </CardContent>
    </Card>
  );
}
