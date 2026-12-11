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
  "h-9 rounded-xl border border-white/[0.1] bg-[#171717] px-3 text-xs text-[#ececec] placeholder:text-[#737373] outline-none transition focus:border-white/30";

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
    if (!regUser.trim()) return;
    try {
      const created = await proxyApi.registerSubscriber({
        username: regUser.trim(),
        email: regEmail.trim(),
        invite_code: regInvite.trim() || undefined,
      });
      toast.success(`注册成功：${created.username}（已赠 2GB/3天 体验额度）`);
      setRegUser("");
      setRegEmail("");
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
                className="h-9 rounded-xl rounded-full bg-white px-4 text-xs font-medium text-[#171717] transition hover:bg-[#e3e3e3]"
              >
                立即兑换
              </button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="邀请好友返流量"
            icon={<Share2 className="h-4 w-4 text-emerald-400" />}
            action={<Badge tone="success">每邀 1 人送 +10GB</Badge>}
          />
          <CardContent>
            <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#171717] px-3.5 py-2.5">
              <div>
                <div className="text-[11px] text-[#9b9b9b]">我的专属邀请码</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-[#ececec]">
                  {referral.invite_code}
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyText(referral.invite_code, "专属邀请码")}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-[#d4d4d4] hover:bg-slate-700"
              >
                <Copy className="h-3.5 w-3.5" />
                复制
              </button>
            </div>
            <div className="mt-3 flex justify-between text-xs text-[#9b9b9b]">
              <span>
                已成功邀请：<strong className="text-[#d4d4d4]">{referral.invited_count}</strong> 人
              </span>
              <span>
                累计返佣：
                <strong className="font-mono text-emerald-300">
                  ¥{referral.total_commission_cny.toFixed(2)}
                </strong>
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title={emailEnabled ? "切换账号" : "账号切换 / 新用户注册"}
            icon={
              authTab === "login" ? (
                <KeyRound className="h-4 w-4 text-cyan-400" />
              ) : (
                <UserPlus className="h-4 w-4 text-[#ececec]" />
              )
            }
            action={emailEnabled ? (
              <a href="/account/" className="inline-flex min-h-11 items-center text-base text-[#75d6b2] underline">邮箱登录或注册</a>
            ) : (
              <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#171717] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setAuthTab("login")}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    authTab === "login"
                      ? "bg-white text-[#171717]"
                      : "text-[#9b9b9b] hover:text-[#d4d4d4]"
                  }`}
                >
                  切换登录
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab("register")}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    authTab === "register"
                      ? "bg-white text-[#171717]"
                      : "text-[#9b9b9b] hover:text-[#d4d4d4]"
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
                  className="h-9 rounded-xl bg-slate-800 px-4 text-xs font-semibold text-[#ececec] ring-1 ring-slate-700 hover:bg-slate-700"
                >
                  切换账号
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  value={regUser}
                  onChange={(e) => setRegUser(e.target.value)}
                  placeholder="用户名 (英文/数字)"
                  className={INPUT_CLS}
                />
                <input
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="邮箱 (可选)"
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
                  className="h-9 rounded-xl rounded-full bg-white text-xs font-medium text-[#171717] hover:bg-[#e3e3e3] sm:col-span-3"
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
              className="w-full rounded-xl border border-white/[0.1] bg-[#171717] p-2.5 text-xs text-[#ececec] placeholder:text-[#737373] outline-none focus:border-white/30"
            />
            <button
              type="submit"
              className="rounded-xl rounded-full bg-white px-4 py-2 text-xs font-medium text-[#171717] transition hover:bg-[#e3e3e3]"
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
                  className="rounded-xl border border-white/[0.08] bg-[#1b1b1b] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#ececec]">{tk.subject}</span>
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
                  <p className="mt-1 text-[#9b9b9b]">{tk.message}</p>
                  {tk.reply && (
                    <div className="mt-2 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 text-[#d4d4d4]">
                      <strong className="text-[#ececec]">管理员回复：</strong>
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
