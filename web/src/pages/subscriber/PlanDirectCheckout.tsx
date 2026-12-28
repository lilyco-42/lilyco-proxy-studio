import { CheckCircle2, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useRef, useState } from "react";
import { RiAlipayFill, RiWechatPayFill } from "react-icons/ri";
import { toast } from "sonner";
import { type WalletStatus, type WechatIntent, wallet } from "../../lib/wallet";

export const PENDING_ALIPAY_PLAN_KEY = "lilyco_pending_plan_alipay_v1";

export type PendingAlipayPlan = {
  order_no: string;
  plan_code: string;
  plan_name: string;
  coupon: string;
  reference: string;
  max_points: number;
  created_at: number;
};

interface PlanDirectCheckoutProps {
  token: string;
  walletStatus: WalletStatus | null;
  planCode: string;
  planName: string;
  coupon: string;
  purchaseReference: string;
  totalPoints: number;
  currentBalance: number;
  actionVerb?: string;
  returnTo?: "plans";
  onPaid: () => Promise<void>;
  onCancel: () => void;
}

export function PlanDirectCheckout({
  token,
  walletStatus,
  planCode,
  planName,
  coupon,
  purchaseReference,
  totalPoints,
  currentBalance,
  actionVerb = "开通",
  returnTo = "plans",
  onPaid,
  onCancel,
}: PlanDirectCheckoutProps) {
  const canWechat = Boolean(walletStatus?.wechat);
  const canAlipay = Boolean(walletStatus?.alipay);
  const [channel, setChannel] = useState<"wechat" | "alipay">(
    canWechat ? "wechat" : "alipay",
  );
  const [wechatIntent, setWechatIntent] = useState<WechatIntent | null>(null);
  const [alipayOrderNo, setAlipayOrderNo] = useState("");
  const [alipayUrl, setAlipayUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [note, setNote] = useState("");

  const shortfallPoints = Math.max(1, totalPoints - currentBalance);
  // 1 point = 10 fen (¥0.10); enforce ¥1.00 minimum so payment gateways accept it.
  const payFen = Math.max(100, shortfallPoints * 10);
  const payYuan = Number((payFen / 100).toFixed(2));
  const creditPoints = Math.round(payFen / 10);

  const wechatRef = useRef<string>("");
  const alipayRef = useRef<string>("");
  const checkingRef = useRef(false);
  const completedRef = useRef(false);
  const autoStartedWechat = useRef(false);

  const triggerAutoComplete = useCallback(async () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setCompleting(true);
    setNote(`付款已确认，正在自动为您${actionVerb}…`);
    try {
      sessionStorage.removeItem(PENDING_ALIPAY_PLAN_KEY);
      await onPaid();
    } catch (err) {
      completedRef.current = false;
      setCompleting(false);
      setNote(
        err instanceof Error
          ? `付款已到账，但自动${actionVerb}遇到问题：${err.message}。积分已存入余额，可重新点击确认，切勿重复付款。`
          : "付款已到账，积分已存入余额，请勿重复付款。",
      );
    }
  }, [actionVerb, onPaid]);

  const startWechat = useCallback(async () => {
    if (!canWechat || completedRef.current) return;
    setBusy(true);
    setNote("正在生成微信支付二维码…");
    try {
      if (!wechatRef.current) wechatRef.current = crypto.randomUUID();
      const result = await wallet.wechatCheckout(token, payFen, wechatRef.current, {
        mode: "exact",
        planName,
      });
      setWechatIntent(result);
      setNote(`请用微信扫一扫支付，付款成功后将自动${actionVerb}。`);
    } catch (err) {
      setNote(err instanceof Error ? err.message : "生成微信二维码失败，请重试");
    } finally {
      setBusy(false);
    }
  }, [canWechat, payFen, planName, token]);

  useEffect(() => {
    if (channel === "wechat" && canWechat && !wechatIntent && !autoStartedWechat.current) {
      autoStartedWechat.current = true;
      void startWechat();
    }
  }, [channel, canWechat, wechatIntent, startWechat]);

  const checkWechat = useCallback(
    async (manual = false) => {
      if (!wechatIntent || checkingRef.current || completedRef.current) return;
      checkingRef.current = true;
      if (manual) setBusy(true);
      try {
        const { status } = await wallet.wechatCheck(token, wechatIntent.order_no);
        if (status === "paid") {
          await triggerAutoComplete();
          return;
        }
        if (status === "closed") {
          wechatRef.current = "";
          setWechatIntent(null);
          setNote("微信订单已关闭，请重新生成二维码。");
          return;
        }
        if (manual) setNote("尚未收到微信付款确认，请稍后再试，切勿重复付款。");
      } catch {
        if (manual) setNote("暂时无法核验到账状态，请稍后重试，切勿重复付款。");
      } finally {
        checkingRef.current = false;
        if (manual) setBusy(false);
      }
    },
    [token, triggerAutoComplete, wechatIntent],
  );

  useEffect(() => {
    if (!wechatIntent || completedRef.current) return;
    const deadline = Date.now() + 10 * 60_000;
    const poll = () => {
      if (!document.hidden && Date.now() < deadline) void checkWechat(false);
    };
    const timer = window.setInterval(poll, 4_000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [wechatIntent, checkWechat]);

  const startAlipay = async () => {
    if (!canAlipay || completedRef.current) return;
    setBusy(true);
    setNote("");
    try {
      if (!alipayRef.current) alipayRef.current = crypto.randomUUID();
      const order = await wallet.alipayCheckout(token, payYuan, alipayRef.current, {
        mode: "exact",
        planName,
        ...(returnTo ? { returnTo } : {}),
      });
      const link = new URL(order.payment_url);
      if (link.protocol !== "https:" || link.hostname !== "openapi.alipay.com") {
        throw new Error("支付宝返回了无效的收银台地址");
      }
      setAlipayOrderNo(order.order_no);
      setAlipayUrl(link.href);
      const pending: PendingAlipayPlan = {
        order_no: order.order_no,
        plan_code: planCode,
        plan_name: planName,
        coupon,
        reference: purchaseReference,
        max_points: totalPoints,
        created_at: Date.now(),
      };
      try {
        sessionStorage.setItem(PENDING_ALIPAY_PLAN_KEY, JSON.stringify(pending));
      } catch {
        // ignore private browsing quota errors
      }
      const win = window.open(link.href, "_blank", "noopener,noreferrer");
      if (!win) {
        location.assign(link.href);
        return;
      }
      setNote(`已在新标签页打开支付宝收银台，付款完成后本页会自动${actionVerb}。`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "发起支付宝支付失败";
      toast.error(msg);
      setNote(msg);
    } finally {
      setBusy(false);
    }
  };

  const checkAlipay = useCallback(
    async (manual = false) => {
      if (!alipayOrderNo || checkingRef.current || completedRef.current) return;
      checkingRef.current = true;
      if (manual) setBusy(true);
      try {
        const { status } = await wallet.alipayCheck(token, alipayOrderNo);
        if (status === "paid") {
          await triggerAutoComplete();
          return;
        }
        if (status === "closed") {
          alipayRef.current = "";
          setAlipayOrderNo("");
          setAlipayUrl("");
          setNote("支付宝订单已关闭，可重新发起支付。");
          return;
        }
        if (manual) setNote("支付宝尚未确认到账，请稍后再试，切勿重复付款。");
      } catch {
        if (manual) setNote("暂时无法核验支付宝订单，请稍后重试。");
      } finally {
        checkingRef.current = false;
        if (manual) setBusy(false);
      }
    },
    [alipayOrderNo, token, triggerAutoComplete],
  );

  useEffect(() => {
    if (!alipayOrderNo || completedRef.current) return;
    const deadline = Date.now() + 10 * 60_000;
    const poll = () => {
      if (!document.hidden && Date.now() < deadline) void checkAlipay(false);
    };
    const timer = window.setInterval(poll, 4_000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [alipayOrderNo, checkAlipay]);

  if (!canWechat && !canAlipay) {
    return (
      <div className="space-y-3">
        <p className="rounded-xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-warning-container)] p-3 text-sm text-[var(--lyco-sys-on-warning-container)]">
          实付积分不足，还差 {shortfallPoints} 积分，请前往钱包充值后兑换。
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className="min-h-11 rounded-xl border border-[var(--lyco-sys-outline-variant)] px-4 text-sm text-[var(--lyco-sys-on-surface)] hover:bg-[var(--lyco-sys-hover)]"
            onClick={onCancel}
          >
            取消
          </button>
          <a
            href="#/wallet"
            onClick={onCancel}
            className="inline-flex min-h-11 items-center rounded-xl bg-[var(--lyco-sys-primary)] px-4 text-sm font-semibold text-[var(--lyco-sys-on-primary)] hover:bg-[var(--lyco-sys-primary-hover)]"
          >
            前往钱包充值 →
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container-low)] p-3 text-xs text-[var(--lyco-sys-on-surface-variant)]">
        <div className="flex items-center justify-between gap-2">
          <span>一步扫码补齐差额并自动{actionVerb}</span>
          <strong className="text-base font-semibold text-[var(--lyco-sys-on-surface)]">
            ¥{payYuan.toFixed(2)}
          </strong>
        </div>
        {currentBalance > 0 && (
          <p className="mt-1">
            将抵扣已有 {currentBalance} 积分，本次仅补付 ¥{payYuan.toFixed(2)}（到账{" "}
            {creditPoints} 积分，付完自动{actionVerb}）。
          </p>
        )}
      </div>

      {canWechat && canAlipay && (
        <div role="group" aria-label="直购支付方式" className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={completing}
            aria-pressed={channel === "wechat"}
            onClick={() => setChannel("wechat")}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition ${
              channel === "wechat"
                ? "border-[var(--lyco-sys-accent)] bg-[var(--lyco-sys-accent-container)] text-[var(--lyco-sys-on-surface)]"
                : "border-[var(--lyco-sys-outline-variant)] text-[var(--lyco-sys-on-surface-variant)] hover:bg-[var(--lyco-sys-hover)]"
            }`}
          >
            <RiWechatPayFill size={18} style={{ color: "#07b865" }} aria-hidden />
            微信扫码
            {channel === "wechat" && <CheckCircle2 size={15} className="text-[var(--lyco-sys-accent)]" />}
          </button>
          <button
            type="button"
            disabled={completing}
            aria-pressed={channel === "alipay"}
            onClick={() => setChannel("alipay")}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition ${
              channel === "alipay"
                ? "border-[var(--lyco-sys-accent)] bg-[var(--lyco-sys-accent-container)] text-[var(--lyco-sys-on-surface)]"
                : "border-[var(--lyco-sys-outline-variant)] text-[var(--lyco-sys-on-surface-variant)] hover:bg-[var(--lyco-sys-hover)]"
            }`}
          >
            <RiAlipayFill size={18} style={{ color: "#1677ff" }} aria-hidden />
            支付宝
            {channel === "alipay" && <CheckCircle2 size={15} className="text-[var(--lyco-sys-accent)]" />}
          </button>
        </div>
      )}

      {channel === "wechat" && canWechat && (
        <div className="space-y-3">
          {wechatIntent ? (
            <div className="flex flex-col items-center gap-2 rounded-xl bg-white p-4 text-[#111]">
              <QRCodeSVG
                value={wechatIntent.code_url}
                size={196}
                level="M"
                marginSize={4}
                title="微信支付二维码"
              />
              <p className="text-sm font-semibold">
                微信扫一扫支付 ¥{(wechatIntent.amount_fen / 100).toFixed(2)}
              </p>
              <code className="break-all text-center text-[11px] text-neutral-500">
                {wechatIntent.order_no}
              </code>
            </div>
          ) : (
            <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--lyco-sys-outline-variant)] p-4">
              {busy ? (
                <Loader2 className="h-6 w-6 animate-spin text-[var(--lyco-sys-accent)]" />
              ) : (
                <button
                  type="button"
                  onClick={() => void startWechat()}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--lyco-sys-primary)] px-4 text-sm font-semibold text-[var(--lyco-sys-on-primary)] hover:bg-[var(--lyco-sys-primary-hover)]"
                >
                  <RefreshCw size={16} />
                  重新生成微信二维码
                </button>
              )}
            </div>
          )}
          {wechatIntent && (
            <button
              type="button"
              disabled={busy || completing}
              onClick={() => void checkWechat(true)}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--lyco-sys-primary)] px-4 text-sm font-semibold text-[var(--lyco-sys-on-primary)] hover:bg-[var(--lyco-sys-primary-hover)] disabled:opacity-50"
            >
              {completing ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  正在自动{actionVerb}…
                </>
              ) : busy ? (
                "正在核验到账…"
              ) : (
                `我已微信付款，立即${actionVerb}`
              )}
            </button>
          )}
        </div>
      )}

      {channel === "alipay" && canAlipay && (
        <div className="space-y-2.5">
          {!alipayOrderNo ? (
            <button
              type="button"
              disabled={busy || completing}
              onClick={() => void startAlipay()}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1677ff] px-4 text-sm font-semibold text-white transition hover:bg-[#1677ff]/90 disabled:opacity-50"
            >
              <ExternalLink size={16} />
              {busy ? "正在打开支付宝…" : `打开支付宝支付 ¥${payYuan.toFixed(2)}`}
            </button>
          ) : (
            <div className="space-y-2">
              <div className="rounded-xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface)] p-3 text-xs">
                <p className="font-medium text-[var(--lyco-sys-on-surface)]">
                  支付宝收银台已就绪 · 订单号 <code className="font-mono">{alipayOrderNo}</code>
                </p>
                <p className="mt-1 text-[var(--lyco-sys-on-surface-variant)]">
                  支付完成后本窗口会自动检测到账并立即{actionVerb}「{planName}」。
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {alipayUrl && (
                  <a
                    href={alipayUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--lyco-sys-outline-variant)] px-3 text-sm font-medium text-[var(--lyco-sys-on-surface)] hover:bg-[var(--lyco-sys-hover)]"
                  >
                    <ExternalLink size={15} />
                    重新打开收银台
                  </a>
                )}
                <button
                  type="button"
                  disabled={busy || completing}
                  onClick={() => void checkAlipay(true)}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[var(--lyco-sys-primary)] px-3 text-sm font-semibold text-[var(--lyco-sys-on-primary)] hover:bg-[var(--lyco-sys-primary-hover)] disabled:opacity-50"
                >
                  {completing ? `正在${actionVerb}…` : busy ? "核验中…" : `我已付款，立即${actionVerb}`}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {note && (
        <p role="status" className="text-xs leading-relaxed text-[var(--lyco-sys-on-surface-variant)]">
          {note}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <a
          href="#/wallet"
          onClick={onCancel}
          className="text-xs text-[var(--lyco-sys-on-surface-variant)] underline-offset-2 hover:underline"
        >
          其他方式充值（爱发电 / 钱包）→
        </a>
        <button
          type="button"
          disabled={completing}
          className="min-h-10 rounded-xl border border-[var(--lyco-sys-outline-variant)] px-4 text-sm text-[var(--lyco-sys-on-surface)] hover:bg-[var(--lyco-sys-hover)] disabled:opacity-50"
          onClick={onCancel}
        >
          关闭
        </button>
      </div>
    </div>
  );
}
