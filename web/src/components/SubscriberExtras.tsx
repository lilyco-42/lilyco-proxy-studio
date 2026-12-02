import { useState } from "react";
import { Copy, Gift, LifeBuoy, Share2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { proxyApi, type ReferralSummary, type TicketRecord } from "../api";

interface SubscriberExtrasProps {
  subToken: string;
  referral: ReferralSummary;
  tickets: TicketRecord[];
  onSwitchToken: (nextToken: string) => void;
  onRefresh: () => Promise<void>;
}

export function SubscriberExtras({
  subToken,
  referral,
  tickets,
  onSwitchToken,
  onRefresh,
}: SubscriberExtrasProps) {
  const [cardCode, setCardCode] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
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
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Gift Card Redemption + Referral */}
      <div className="space-y-4">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center gap-2">
            <Gift className="h-4 w-4 text-rose-500" />
            <h3 className="text-sm font-bold text-slate-900">卡密 / 礼品卡秒充</h3>
          </div>
          <form onSubmit={handleRedeem} className="flex gap-2">
            <input
              value={cardCode}
              onChange={(e) => setCardCode(e.target.value)}
              placeholder="输入卡密（如 LILY-XXXX-XXXX）"
              className="h-9 flex-1 rounded-xl border border-slate-200 px-3 font-mono text-xs uppercase outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="h-9 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              立即兑换
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Share2 className="h-4 w-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">邀请好友返流量</h3>
            </div>
            <span className="text-[11px] font-semibold text-emerald-700">
              每邀 1 人送 +10GB
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
            <div>
              <div className="text-[11px] text-slate-500">我的专属邀请码</div>
              <div className="font-mono text-sm font-bold text-slate-900">
                {referral.invite_code}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(referral.invite_code).catch(() => {});
                toast.success("已复制专属邀请码");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Copy className="h-3.5 w-3.5" />
              复制
            </button>
          </div>
          <div className="mt-2.5 flex justify-between text-xs text-slate-500">
            <span>已成功邀请：{referral.invited_count} 人</span>
            <span>累计奖励：¥{referral.total_commission_cny.toFixed(2)}</span>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">新用户自助注册（赠 2GB 体验）</h3>
          </div>
          <form onSubmit={handleRegister} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              value={regUser}
              onChange={(e) => setRegUser(e.target.value)}
              placeholder="用户名 (英文/数字)"
              className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
            />
            <input
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              placeholder="邮箱 (可选)"
              className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
            />
            <input
              value={regInvite}
              onChange={(e) => setRegInvite(e.target.value)}
              placeholder="邀请码 (可选)"
              className="h-9 rounded-lg border border-slate-200 px-2.5 font-mono text-xs uppercase"
            />
            <button
              type="submit"
              className="h-9 rounded-lg bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 sm:col-span-3"
            >
              立即注册并切换至新账号
            </button>
          </form>
        </section>
      </div>

      {/* Support Tickets */}
      <section className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <LifeBuoy className="h-4 w-4 text-sky-600" />
            <h3 className="text-sm font-bold text-slate-900">站内客服工单 ({tickets.length})</h3>
          </div>
          <form onSubmit={handleTicket} className="mb-4 space-y-2">
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="问题主题（如：Clash Verge 节点超时）"
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-indigo-500"
            />
            <textarea
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="详细描述你的问题…"
              className="w-full rounded-lg border border-slate-200 p-2.5 text-xs outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              提交工单
            </button>
          </form>

          <div className="space-y-2">
            {tickets.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">暂无工单记录</p>
            ) : (
              tickets.slice(0, 5).map((tk) => (
                <div key={tk.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{tk.subject}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        tk.status === "open"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {tk.status}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600">{tk.message}</p>
                  {tk.reply && (
                    <div className="mt-2 rounded-lg bg-indigo-50/70 px-2.5 py-1.5 text-indigo-900">
                      <strong>管理员回复：</strong>
                      {tk.reply}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
