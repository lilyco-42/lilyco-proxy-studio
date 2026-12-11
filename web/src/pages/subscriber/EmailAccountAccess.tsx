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
const verificationError = "人机验证未完成，请按组件提示重试。";

export function EmailAccountAccess({ onSignIn }: { onSignIn: (token: string) => void }) {
  const challengeElement = useRef<HTMLDivElement>(null);
  const widget = useRef<string | undefined>(undefined);
  const [email, setEmail] = useState("");
  const [proof, setProof] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [expiresIn, setExpiresIn] = useState(0);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (challengeId) return;
    let active = true;
    let resize: ResizeObserver | undefined;
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onerror = () => { if (active) setError("无法加载人机验证，请刷新后重试。"); };
    const render = async () => {
      try {
        const settings = await proxyApi.emailAuthSettings();
        const element = challengeElement.current;
        if (!active || !element) return;
        const service = turnstile();
        if (!service) throw new Error("无法加载人机验证，请刷新后重试。");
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
              setError((message) => message === verificationError ? "" : message);
            },
            "expired-callback": () => setProof(""),
            "error-callback": () => {
              setProof("");
              setError((message) => message || verificationError);
            },
          });
        };
        updateSize();
        if (typeof ResizeObserver === "function") {
          resize = new ResizeObserver(updateSize);
          resize.observe(element);
        }
      } catch (error) {
        if (active) setError(error instanceof Error ? error.message : "人机验证暂不可用。");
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
      resize?.disconnect();
      script.remove();
      if (widget.current) turnstile()?.remove(widget.current);
      widget.current = undefined;
    };
  }, [challengeId]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (challengeId) {
        const account = await proxyApi.verifyEmailCode(challengeId, code);
        onSignIn(account.sub_token);
      } else {
        const challenge = await proxyApi.requestEmailCode(email.trim(), proof);
        setExpiresIn(challenge.expires_in);
        setChallengeId(challenge.challenge_id);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "请求失败，请稍后重试。");
      if (!challengeId) {
        setProof("");
        if (widget.current) turnstile()?.reset(widget.current);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="max-w-xl">
      <CardHeader title="邮箱登录或注册" description="验证邮箱即可登录已有账户，首次使用此邮箱会创建账户。" />
      <CardContent>
        <form onSubmit={submit} className="space-y-3">
          {challengeId ? (
            <>
              <p role="status" className="break-all text-sm">验证码已发送至 {email}，{Math.ceil(expiresIn / 60)} 分钟内有效。</p>
              <label htmlFor="email-code" className="block text-base">邮箱验证码</label>
              <input id="email-code" className={inputClass} autoComplete="one-time-code" inputMode="numeric" maxLength={8}
                value={code} onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, ""))} required />
              <div className="flex flex-wrap gap-3">
                <button className={buttonClass} disabled={busy || code.length !== 8}>{busy ? "正在验证…" : "确认并登录"}</button>
                <button type="button" className="min-h-11 text-base text-[#75d6b2] underline" disabled={busy}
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
              <button className={buttonClass} disabled={busy || !proof || !email.trim()}>
                {busy ? "正在发送…" : "发送验证码"}
              </button>
            </>
          )}
          {error && <p role="alert" className="text-sm text-amber-300">{error}</p>}
          <a href="/#/home" className="block min-h-11 content-center text-base text-[#75d6b2] underline">使用订阅链接或令牌</a>
        </form>
      </CardContent>
    </Card>
  );
}
