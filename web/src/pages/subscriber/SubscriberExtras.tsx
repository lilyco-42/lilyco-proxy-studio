import { useState } from "react";
import { Copy, Gift, KeyRound, LifeBuoy, Share2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { copyText, proxyApi, type ReferralSummary, type TicketRecord } from "../../api";
import { Badge, Card, CardContent, CardHeader, EmptyState } from "../../components/ui";

interface SubscriberExtrasProps {
  emailEnabled: boolean;
  subToken: string;
  referral: ReferralSummary;
  tickets: TicketRecord[];
  onSwitchToken: (nextToken: string) => void;
  onRefresh: () => Promise<void>;
}

const INPUT_CLS =
  "h-9 rounded-xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-control)] px-3 text-xs text-[var(--lyco-sys-on-surface)] placeholder:text-[var(--lyco-sys-on-surface-muted)] outline-none transition focus:border-[var(--lyco-sys-focus-ring)]";

export function SubscriberExtras({
  emailEnabled,
  subToken,
  referral,
  tickets,
  onSwitchToken,
  onRefresh,
}: SubscriberExtrasProps) {
  const [cardCode, setCardCode] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [loginInput, setLoginInput] = useState("");
  const [regUser, setRegUser] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regInvite, setRegInvite] = useState("");

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardCode.trim()) return;
    try {
      const res = await proxyApi.redeemGiftCard(subToken, cardCode.trim());
      toast.success(`卡密兑换成功：+${res.card.traffic_gb} GB / +${res.card.duration_days} 天`, {
        description: "Clash Verge 刷新订阅即刻生效",
      });
      setCardCode("");
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "卡密兑换失败");
    }
  };

  const handleTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    try {
      await proxyApi.createTicket(subToken, subject.trim(), message.trim());
      toast.success("工单已提交，管理员将在后台尽快回复");
      setSubject("");
      setMessage("");
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "提交工单失败");
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginInput.trim()) return;
    try {
      const user = await proxyApi.loginSubscriber(loginInput.trim());
      toast.success(`已切换账号：${user.username}`);
      setLoginInput("");
      onSwitchToken(user.sub_token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "账号登录失败");
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regUser.trim() || regPassword.length < 8) {
      toast.error("请填写用户名并设置至少 8 位密码");
      return;
    }
    try {
      const created = await proxyApi.registerSubscriber({
        username: regUser.trim(),
        email: regEmail.trim(),
        password: regPassword,
        invite_code: regInvite.trim() || undefined,
      });
      toast.success(`注册成功：${created.username}（已赠 2GB/3天 体验额度）`);
      setRegUser("");
      setRegEmail("");
      setRegPassword("");
      setRegInvite("");
      onSwitchToken(created.sub_token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "注册失败");
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <Card>
          <CardHeader
            title="卡密 / 礼品卡秒充"
            icon={<Gift className="h-4 w-4 text-rose-400" />}
          />
          <CardContent>
            <form onSubmit={handleRedeem} className="flex gap-2">
              <input
                value={cardCode}
                onChange={(e) => setCardCode(e.target.value)}
                placeholder="输入卡密（如 LILY-XXXX-XXXX）"
                className={`${INPUT_CLS} flex-1 font-mono uppercase`}
              />
              <button
                type="submit"
                className="h-9 rounded-full bg-[var(--lyco-sys-primary)] px-4 text-xs font-medium text-[var(--lyco-sys-on-primary)] transition hover:bg-[var(--lyco-sys-primary-hover)]"
              >
                立即兑换
              </button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="邀请好友赚 25% 返佣"
            icon={<Share2 className="h-4 w-4 text-emerald-400" />}
            action={<Badge tone="success">好友 8 折 · 你得 25% 积分</Badge>}
          />
          <CardContent>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container-low)] px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="text-[11px] text-[var(--lyco-sys-on-surface-variant)]">
                    专属带券推广链接（好友点开自动带 8 折码 WELCOME20）
                  </div>
                  <div className="mt-0.5 truncate font-mono text-xs font-semibold text-[var(--lyco-sys-on-surface)]">
                    {referral.invite_url ||
                      (referral.invite_code
                        ? `https://lilyco42.top/?ref=${referral.invite_code}&coupon=WELCOME20#/vpn/plans`
                        : "登录后生成专属推广链接")}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!referral.invite_code}
                  onClick={() =>
                    copyText(
                      referral.invite_url ||
                        `https://lilyco42.top/?ref=${referral.invite_code}&coupon=WELCOME20#/vpn/plans`,
                      "带券推广链接",
                    )
                  }
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[var(--lyco-sys-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--lyco-sys-on-primary)] hover:bg-[var(--lyco-sys-primary-hover)] disabled:opacity-50"
                >
                  <Copy className="h-3.5 w-3.5" />
                  复制链接
                </button>
              </div>
              <div className="flex items-center justify-between text-xs text-[var(--lyco-sys-on-surface-variant)]">
                <span>
                  邀请码：
                  <strong className="font-mono text-[var(--lyco-sys-on-surface)]">
                    {referral.invite_code || "—"}
                  </strong>
                </span>
                <span>
                  已邀{" "}
                  <strong className="text-[var(--lyco-sys-on-surface)]">
                    {referral.invited_count}
                  </strong>{" "}
                  人 · 累计返佣{" "}
                  <strong className="font-mono text-[var(--lyco-sys-success)]">
                    ¥{referral.total_commission_cny.toFixed(2)}
                  </strong>
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title={emailEnabled ? "切换账号" : "账号切换 / 新用户注册"}
            icon={
              authTab === "login" ? (
                <KeyRound className="h-4 w-4 text-[var(--lyco-sys-accent)]" />
              ) : (
                <UserPlus className="h-4 w-4 text-[var(--lyco-sys-on-surface)]" />
              )
            }
            action={emailEnabled ? (
              <a href="/account/" className="inline-flex min-h-11 items-center text-base text-[var(--lyco-sys-link)] underline">邮箱登录或注册</a>
            ) : (
              <div className="inline-flex rounded-xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-container)] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setAuthTab("login")}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    authTab === "login"
                      ? "bg-[var(--lyco-sys-primary)] text-[var(--lyco-sys-on-primary)]"
                      : "text-[var(--lyco-sys-on-surface-variant)] hover:text-[var(--lyco-sys-on-surface)]"
                  }`}
                >
                  切换登录
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab("register")}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    authTab === "register"
                      ? "bg-[var(--lyco-sys-primary)] text-[var(--lyco-sys-on-primary)]"
                      : "text-[var(--lyco-sys-on-surface-variant)] hover:text-[var(--lyco-sys-on-surface)]"
                  }`}
                >
                  自助注册
                </button>
              </div>
            )}
          />
          <CardContent>
            {emailEnabled || authTab === "login" ? (
              <form onSubmit={handleLogin} className="flex gap-2">
                <input
                  value={loginInput}
                  onChange={(e) => setLoginInput(e.target.value)}
                  placeholder="输入订阅 Token"
                  className={`${INPUT_CLS} flex-1 font-mono`}
                />
                <button
                  type="submit"
                  className="h-9 rounded-xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-container)] px-4 text-xs font-semibold text-[var(--lyco-sys-on-surface)] hover:bg-[var(--lyco-sys-hover)]"
                >
                  切换账号
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  value={regUser}
                  onChange={(e) => setRegUser(e.target.value)}
                  placeholder="用户名 (3-32 位字母/数字)"
                  minLength={3}
                  maxLength={32}
                  required
                  className={INPUT_CLS}
                />
                <input
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="设置密码 (至少 8 位)"
                  minLength={8}
                  maxLength={128}
                  required
                  className={INPUT_CLS}
                />
                <input
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="邮箱 (可选)"
                  type="email"
                  className={INPUT_CLS}
                />
                <input
                  value={regInvite}
                  onChange={(e) => setRegInvite(e.target.value)}
                  placeholder="邀请码 (可选)"
                  className={`${INPUT_CLS} font-mono uppercase`}
                />
                <button
                  type="submit"
                  className="h-9 rounded-full bg-[var(--lyco-sys-primary)] text-xs font-medium text-[var(--lyco-sys-on-primary)] hover:bg-[var(--lyco-sys-primary-hover)] sm:col-span-2"
                >
                  立即注册（赠 2GB 体验额度）
                </button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="flex flex-col">
        <CardHeader
          title={`站内客服工单 (${tickets.length})`}
          description="节点异常或计费问题可随时提交工单"
          icon={<LifeBuoy className="h-4 w-4 text-cyan-400" />}
        />
        <CardContent className="flex flex-1 flex-col gap-4">
          <form onSubmit={handleTicket} className="space-y-2.5">
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="问题主题（如：Clash Verge 节点超时）"
              className={`${INPUT_CLS} w-full`}
            />
            <textarea
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="详细描述你的问题…"
              className="w-full rounded-xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-control)] p-2.5 text-xs text-[var(--lyco-sys-on-surface)] placeholder:text-[var(--lyco-sys-on-surface-muted)] outline-none focus:border-[var(--lyco-sys-focus-ring)]"
            />
            <button
              type="submit"
              className="rounded-full bg-[var(--lyco-sys-primary)] px-4 py-2 text-xs font-medium text-[var(--lyco-sys-on-primary)] transition hover:bg-[var(--lyco-sys-primary-hover)]"
            >
              提交工单
            </button>
          </form>

          {tickets.length === 0 ? (
            <EmptyState title="暂无工单记录" description="遇到使用问题可在上方快速提交" />
          ) : (
            <div className="space-y-2.5">
              {tickets.slice(0, 5).map((tk) => (
                <div
                  key={tk.id}
                  className="rounded-xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container-low)] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--lyco-sys-on-surface)]">{tk.subject}</span>
                    <Badge
                      tone={
                        tk.status === "open"
                          ? "warning"
                          : tk.status === "answered"
                            ? "info"
                            : "success"
                      }
                    >
                      {tk.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[var(--lyco-sys-on-surface-variant)]">{tk.message}</p>
                  {tk.reply && (
                    <div className="mt-2 rounded-lg border border-[var(--lyco-sys-outline-subtle)] bg-[var(--lyco-sys-surface-container)] px-2.5 py-1.5 text-[var(--lyco-sys-on-surface)]">
                      <strong className="text-[var(--lyco-sys-on-surface)]">管理员回复：</strong>
                      {tk.reply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
