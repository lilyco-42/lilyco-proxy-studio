import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Globe,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Server,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
  Zap,
} from "lucide-react";
import { Toaster, toast } from "sonner";
import {
  formatBytes,
  formatDate,
  proxyApi,
  type AdminOverview,
  type AnnouncementRecord,
  type AuditLogRecord,
  type CouponRecord,
  type GiftCardRecord,
  type NodeRecord,
  type OrderRecord,
  type PlanRecord,
  type SubscriberPortal,
  type TicketRecord,
  type UserRecord,
} from "./api";
import { AdminCommercialPanels } from "./components/AdminCommercialPanels";
import { AdminXboardPanels } from "./components/AdminXboardPanels";
import { SubscriberExtras } from "./components/SubscriberExtras";

type Tab = "home" | "shop" | "guide" | "nodes" | "admin";
type GuideOs = "desktop" | "android" | "ios";

export function App() {
  const [tab, setTab] = useState<Tab>("home");
  const [guideOs, setGuideOs] = useState<GuideOs>("desktop");
  const [subToken, setSubToken] = useState("demo_token_2026");
  const [adminToken, setAdminToken] = useState(() => sessionStorage.getItem("proxy_admin_token") ?? "");
  const [adminTokenInput, setAdminTokenInput] = useState("");
  const [adminAuthed, setAdminAuthed] = useState(false);
  const [portal, setPortal] = useState<SubscriberPortal | null>(null);
  const [plans, setPlans] = useState<PlanRecord[]>([]);
  const [adminPlans, setAdminPlans] = useState<PlanRecord[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [couponInput, setCouponInput] = useState("");
  const [couponPreview, setCouponPreview] = useState<{
    code: string;
    discount_type: string;
    discount_value: number;
  } | null>(null);
  const [nodes, setNodes] = useState<NodeRecord[]>([]);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [adminOrders, setAdminOrders] = useState<OrderRecord[]>([]);
  const [adminGiftCards, setAdminGiftCards] = useState<GiftCardRecord[]>([]);
  const [adminTickets, setAdminTickets] = useState<TicketRecord[]>([]);
  const [adminAuditLogs, setAdminAuditLogs] = useState<AuditLogRecord[]>([]);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [adminNodes, setAdminNodes] = useState<NodeRecord[]>([]);
  const [loading, setLoading] = useState(false);

  // Quick-add user form
  const [newUsername, setNewUsername] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newGb, setNewGb] = useState("100");
  const [newDays, setNewDays] = useState("30");

  // Quick-add node form
  const [nodeName, setNodeName] = useState("");
  const [nodeRegion, setNodeRegion] = useState("HK");
  const [nodeProtocol, setNodeProtocol] = useState("vless");
  const [nodeHost, setNodeHost] = useState("");
  const [nodePort, setNodePort] = useState("443");

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const [p, pl, nd, anns] = await Promise.all([
        proxyApi.getPortal(subToken).catch(() => null),
        proxyApi.listPlans(),
        proxyApi.listNodes(),
        proxyApi.listAnnouncements().catch(() => []),
      ]);
      setPortal(p);
      setPlans(pl);
      setNodes(nd);
      setAnnouncements(anns);

      if (adminToken.trim() !== "") {
        try {
          const [ov, ords, us, an, apl, cps, gcs, tks, logs] = await Promise.all([
            proxyApi.adminOverview(adminToken),
            proxyApi.adminListOrders(adminToken),
            proxyApi.adminListUsers(adminToken),
            proxyApi.adminListNodes(adminToken),
            proxyApi.adminListPlans(adminToken),
            proxyApi.adminListCoupons(adminToken),
            proxyApi.adminListGiftCards(adminToken),
            proxyApi.adminListTickets(adminToken),
            proxyApi.adminListAuditLogs(adminToken),
          ]);
          setOverview(ov);
          setAdminOrders(ords);
          setUsers(us);
          setAdminNodes(an);
          setAdminPlans(apl);
          setCoupons(cps);
          setAdminGiftCards(gcs);
          setAdminTickets(tks);
          setAdminAuditLogs(logs);
          setAdminAuthed(true);
        } catch {
          setAdminAuthed(false);
        }
      } else {
        setAdminAuthed(false);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "加载数据失败");
    } finally {
      setLoading(false);
    }
  }, [subToken, adminToken]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const fullSubUrl = portal
    ? `${window.location.origin}${portal.sub_path}`
    : `${window.location.origin}/sub/${subToken}`;

  const clashVergeUri = `clash://install-config?url=${encodeURIComponent(fullSubUrl)}&name=${encodeURIComponent("Lilyco-Proxy")}`;

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text).then(
      () => toast.success(`已复制${label}`),
      () => toast.error("复制失败，请手动选中复制"),
    );
  };

  const handleCheckCoupon = async () => {
    const code = couponInput.trim();
    const firstPlan = plans[0];
    if (!code || !firstPlan) return;
    try {
      const res = await proxyApi.checkCoupon(firstPlan.code, code);
      setCouponPreview({
        code: res.coupon.code,
        discount_type: res.coupon.discount_type,
        discount_value: res.coupon.discount_value,
      });
      toast.success(
        `优惠码 ${res.coupon.code} 可用（${
          res.coupon.discount_type === "fixed"
            ? `立减 ¥${res.coupon.discount_value}`
            : `享 ${(10 - res.coupon.discount_value / 10).toFixed(1)} 折`
        }）`,
      );
    } catch (err) {
      setCouponPreview(null);
      toast.error(err instanceof Error ? err.message : "优惠码无效");
    }
  };

  const handleCancelOrder = async (orderNo: string) => {
    try {
      await proxyApi.cancelPendingOrder(subToken, orderNo);
      toast.success(`已取消待支付订单 ${orderNo}`);
      await refreshAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "取消订单失败");
    }
  };

  const handleResetMySub = async () => {
    if (!window.confirm("重置订阅链接后旧链接立即失效，确认重置？")) return;
    try {
      const updated = await proxyApi.resetMySecurity(subToken);
      setSubToken(updated.sub_token);
      toast.success("已重置专属订阅链接与 UUID，请重新导入 Clash Verge");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "重置失败");
    }
  };

  const handleCheckout = async (plan: PlanRecord) => {
    try {
      const order = await proxyApi.checkoutPending(subToken, plan.code, couponInput);
      toast.success(`已创建待支付订单 ${order.order_no}（实付 ¥${order.amount_cny.toFixed(2)}）`, {
        description: `${plan.name} · 完成支付回调或管理员确认收款后立即发放额度`,
      });
      setCouponInput("");
      setTab("home");
      await refreshAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "下单失败");
    }
  };

  const handleAdminUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const tok = adminTokenInput.trim();
    if (!tok) return;
    try {
      await proxyApi.adminOverview(tok);
      sessionStorage.setItem("proxy_admin_token", tok);
      setAdminToken(tok);
      setAdminTokenInput("");
      setAdminAuthed(true);
      toast.success("管理员令牌验证通过");
    } catch {
      toast.error("管理员令牌无效（401 Unauthorized）");
    }
  };

  const handleConfirmOrder = async (orderNo: string) => {
    try {
      const res = await proxyApi.confirmOrder(adminToken, orderNo);
      toast.success(`订单 ${res.order.order_no} 已确认收款并发货`, {
        description: `已发放 +${res.order.traffic_gb} GB / +${res.order.duration_days} 天`,
      });
      await refreshAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "确认订单失败");
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim()) return;
    try {
      const created = await proxyApi.adminCreateUser(adminToken, {
        username: newUsername.trim(),
        email: newEmail.trim(),
        traffic_gb: Number(newGb) || 100,
        duration_days: Number(newDays) || 30,
        plan_name: "管理员开通",
      });
      toast.success(`已创建用户 ${created.username}`);
      setNewUsername("");
      setNewEmail("");
      await refreshAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "创建用户失败");
    }
  };

  const handleCreateNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nodeName.trim() || !nodeHost.trim()) return;
    try {
      await proxyApi.adminCreateNode(adminToken, {
        name: nodeName.trim(),
        region: nodeRegion.trim() || "HK",
        protocol: nodeProtocol,
        host: nodeHost.trim(),
        port: Number(nodePort) || 443,
        sni: "www.cloudflare.com",
      });
      toast.success(`已添加节点 ${nodeName.trim()}`);
      setNodeName("");
      setNodeHost("");
      await refreshAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "添加节点失败");
    }
  };

  const isRunning = portal ? portal.user.enabled && portal.remaining_bytes > 0 : false;

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <Toaster richColors position="top-right" />

      {/* Top NapCat / Shizuku Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold tracking-tight text-slate-900">
                  Lilyco Proxy Studio
                </h1>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  单账本精确计费
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Shizuku × NapCat 极简设计 · Clash Verge 实时同步
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            {(
              [
                { id: "home", label: "我的订阅", icon: Activity },
                { id: "shop", label: "购买套餐", icon: ShoppingBag },
                { id: "guide", label: "使用引导", icon: BookOpen },
                { id: "nodes", label: "节点状态", icon: Globe },
                { id: "admin", label: "管理后台", icon: Users },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-white text-indigo-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href="/docs"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              OpenAPI
              <ExternalLink className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={() => void refreshAll()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              刷新
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
        {/* Pinned Announcement Banner */}
        {announcements.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200/70 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-950">
            <div>
              <span className="mr-2 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                公告
              </span>
              <strong className="mr-1.5">{announcements[0].title}</strong>
              <span className="text-indigo-900/80">{announcements[0].body}</span>
            </div>
          </div>
        )}

        {/* TAB 1: Shizuku-style Subscriber Home */}
        {tab === "home" && portal && (
          <div className="space-y-5">
            {/* Signature Shizuku Tonal Status Card */}
            <section
              className={`rounded-2xl border p-6 shadow-xs transition ${
                isRunning
                  ? "border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 via-white to-indigo-50/40"
                  : "border-amber-200 bg-amber-50/60"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                      isRunning ? "bg-emerald-600 text-white" : "bg-amber-500 text-white"
                    }`}
                  >
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900">
                        {isRunning ? "专线服务运行中" : "订阅已暂停或额度耗尽"}
                      </h2>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-indigo-700 shadow-2xs ring-1 ring-indigo-100">
                        {portal.user.plan_name}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      用户 <span className="font-mono font-semibold">{portal.user.username}</span> ·
                      到期日 <strong>{formatDate(portal.user.expire_at)}</strong> · 可用节点{" "}
                      <strong>{nodes.length}</strong> 个
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={clashVergeUri}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
                  >
                    <Zap className="h-4 w-4" />
                    一键导入 Clash Verge
                  </a>
                  <button
                    type="button"
                    onClick={() => copyText(fullSubUrl, "订阅链接")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    复制订阅链接
                  </button>
                </div>
              </div>

              {/* Exact Quota Progress Bar */}
              <div className="mt-6 rounded-xl bg-white/90 p-4 ring-1 ring-slate-200/70">
                <div className="mb-2 flex items-baseline justify-between text-xs">
                  <span className="font-semibold text-slate-700">
                    已用流量 {formatBytes(portal.used_bytes)} / {formatBytes(portal.user.total_bytes)}
                  </span>
                  <span className="font-bold text-indigo-700">
                    剩余 {formatBytes(portal.remaining_bytes)} ({(100 - portal.usage_pct).toFixed(1)}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      portal.usage_pct > 85 ? "bg-rose-500" : "bg-indigo-600"
                    }`}
                    style={{ width: `${Math.max(2, portal.usage_pct)}%` }}
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="font-mono">
                    Clash Verge Header: {portal.subscription_userinfo}
                  </span>
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                    单账本精确同步
                  </span>
                </div>
              </div>
            </section>

            {/* Quick Bento Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">订阅链接与客户端</h3>
                  <button
                    type="button"
                    onClick={() => void handleResetMySub()}
                    className="text-[11px] font-medium text-rose-600 hover:underline"
                  >
                    重置订阅链接
                  </button>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 font-mono text-xs break-all text-slate-700">
                  {fullSubUrl}
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span>支持 Clash Verge Rev / FlClash / Shadowrocket</span>
                  <button
                    type="button"
                    onClick={() => setTab("shop")}
                    className="font-semibold text-indigo-600 hover:underline"
                  >
                    续费 / 扩容 →
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">最近订单记录</h3>
                  <span className="text-[11px] text-slate-400">{portal.orders.length} 笔</span>
                </div>
                {portal.orders.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">
                    暂无购买记录，前往「购买套餐」体验秒级自动发货
                  </p>
                ) : (
                  <div className="space-y-2">
                    {portal.orders.slice(0, 4).map((o) => (
                      <div
                        key={o.id}
                        className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-800">{o.plan_name}</div>
                          <div className="font-mono text-[10px] text-slate-400">{o.order_no}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-slate-900">¥{o.amount_cny.toFixed(2)}</div>
                          <div className="flex items-center justify-end gap-1.5 text-[10px]">
                            <span
                              className={
                                o.status === "paid"
                                  ? "text-emerald-600"
                                  : o.status === "pending"
                                    ? "text-amber-600"
                                    : "text-slate-400"
                              }
                            >
                              {o.status}
                            </span>
                            {o.status === "pending" && (
                              <button
                                type="button"
                                onClick={() => void handleCancelOrder(o.order_no)}
                                className="text-rose-600 hover:underline"
                              >
                                取消
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {/* 3-Step Quick Onboarding Strip */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">3 步极速上手（新手必看）</h3>
                <button
                  type="button"
                  onClick={() => setTab("guide")}
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  查看图文教程 & 客户端下载 →
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                    1
                  </span>
                  <div className="mt-2 text-xs font-bold text-slate-900">安装 Clash Verge Rev</div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    支持 Windows / macOS / Linux，手机端推荐 FlClash 或 Shadowrocket。
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                    2
                  </span>
                  <div className="mt-2 text-xs font-bold text-slate-900">一键导入或粘贴订阅</div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    点击上方「一键导入 Clash Verge」，即可自动拉取全部节点与精确剩余流量。
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                    3
                  </span>
                  <div className="mt-2 text-xs font-bold text-slate-900">开启系统代理即可使用</div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    在 Clash Verge 启用「系统代理」，默认「⚡ 自动测速」自动切到最快线路。
                  </p>
                </div>
              </div>
            </section>
            {/* Gift Card Redemption, Referral, Registration & Support Tickets */}
            <SubscriberExtras
              subToken={subToken}
              referral={portal.referral}
              tickets={portal.tickets}
              onSwitchToken={(nextTok) => setSubToken(nextTok)}
              onRefresh={refreshAll}
            />
          </div>
        )}

        {/* TAB 2: High-Conversion Plan Shop */}
        {tab === "shop" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
              <div>
                <h2 className="text-base font-bold text-slate-900">选择高速专线套餐</h2>
                <p className="mt-1 text-xs text-slate-500">
                  下单后单账本秒级生成订单，支持优惠码自动折算，确认收款即刻叠加流量与天数。
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value);
                    setCouponPreview(null);
                  }}
                  placeholder="优惠码（如 WELCOME20）"
                  className="h-9 w-44 rounded-xl border border-slate-200 px-3 font-mono text-xs uppercase outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => void handleCheckCoupon()}
                  className="h-9 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  验证优惠码
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-2xs transition ${
                    plan.featured
                      ? "border-indigo-500 ring-2 ring-indigo-100"
                      : "border-slate-200/80"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900">{plan.name}</h3>
                      {plan.featured && (
                        <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          主推高性价比
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">{plan.tagline}</p>
                    <div className="mt-4 flex items-baseline gap-1.5">
                      {couponPreview ? (
                        <>
                          <span className="text-3xl font-extrabold text-emerald-600">
                            ¥
                            {(couponPreview.discount_type === "fixed"
                              ? Math.max(0.01, plan.price_cny - couponPreview.discount_value)
                              : Math.max(
                                  0.01,
                                  plan.price_cny * (1 - couponPreview.discount_value / 100),
                                )
                            ).toFixed(2)}
                          </span>
                          <span className="text-xs text-slate-400 line-through">
                            ¥{plan.price_cny}
                          </span>
                        </>
                      ) : (
                        <span className="text-3xl font-extrabold text-slate-900">
                          ¥{plan.price_cny}
                        </span>
                      )}
                      <span className="text-xs text-slate-500">/ {plan.duration_days} 天</span>
                    </div>
                    <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-700">
                      <li>✓ 每期流量额度：<strong>{plan.traffic_gb} GB</strong></li>
                      <li>
                        ✓ 峰值速率：
                        <strong>
                          {plan.speed_limit_mbps === 0 ? "不限速" : `${plan.speed_limit_mbps} Mbps`}
                        </strong>
                      </li>
                      <li>✓ 全节点自动测速 + Clash Verge 精确计费</li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCheckout(plan)}
                    className={`mt-5 w-full rounded-xl py-2.5 text-xs font-semibold transition ${
                      plan.featured
                        ? "bg-indigo-600 text-white hover:bg-indigo-700"
                        : "bg-slate-900 text-white hover:bg-slate-800"
                    }`}
                  >
                    立即开通 / 续费
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: User Onboarding Guide */}
        {tab === "guide" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">客户端配置与 Clash Verge 使用引导</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    按你的设备类型切换教程，30 秒完成导入并在客户端内实时查看剩余流量与到期日。
                  </p>
                </div>
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  {(
                    [
                      { id: "desktop", label: "Windows / macOS / Linux" },
                      { id: "android", label: "Android (FlClash)" },
                      { id: "ios", label: "iOS (Shadowrocket)" },
                    ] as const
                  ).map((os) => (
                    <button
                      key={os.id}
                      type="button"
                      onClick={() => setGuideOs(os.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        guideOs === os.id
                          ? "bg-white text-indigo-700 shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {os.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {guideOs === "desktop" && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                  <div className="text-xs font-bold text-indigo-600">STEP 1 · 下载客户端</div>
                  <h3 className="mt-1.5 text-sm font-bold text-slate-900">安装 Clash Verge Rev</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    推荐使用开源 Mihomo 内核的 Clash Verge Rev，原生支持本平台下发的字节级流量进度条与自动更新。
                  </p>
                  <a
                    href="https://github.com/clash-verge-rev/clash-verge-rev/releases"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    前往 GitHub 官方下载
                  </a>
                </div>
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                  <div className="text-xs font-bold text-indigo-600">STEP 2 · 导入订阅</div>
                  <h3 className="mt-1.5 text-sm font-bold text-slate-900">一键唤起或手动粘贴</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    点击下方按钮直接唤起 Clash Verge；若浏览器拦截，复制订阅链接 → 打开左侧「订阅」→ 粘贴 URL → 点击「导入」。
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a
                      href={clashVergeUri}
                      className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      一键导入
                    </a>
                    <button
                      type="button"
                      onClick={() => copyText(fullSubUrl, "订阅链接")}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      复制链接
                    </button>
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                  <div className="text-xs font-bold text-emerald-600">STEP 3 · 启用与核对额度</div>
                  <h3 className="mt-1.5 text-sm font-bold text-slate-900">开启系统代理 & 实时看流量</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    在「设置」中打开「系统代理」。订阅卡片会自动显示精确的<strong>已用 / 总流量</strong>与<strong>到期日期</strong>，续费后点一下订阅卡片右上角刷新图标即刻同步。
                  </p>
                </div>
              </div>
            )}

            {guideOs === "android" && (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 text-xs leading-relaxed text-slate-600 shadow-2xs">
                <h3 className="mb-2 text-sm font-bold text-slate-900">Android 推荐使用 FlClash / Clash Meta for Android</h3>
                <ol className="list-decimal space-y-2 pl-4">
                  <li>下载安装 <strong>FlClash</strong>（同样基于 Mihomo 内核，完整支持 `Subscription-Userinfo` 额度展示）。</li>
                  <li>点击本页「复制订阅链接」，打开 FlClash → 配置 → 通过 URL 导入并粘贴。</li>
                  <li>回到首页点击右下角启动按钮即可自动测速连接。</li>
                </ol>
              </div>
            )}

            {guideOs === "ios" && (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 text-xs leading-relaxed text-slate-600 shadow-2xs">
                <h3 className="mb-2 text-sm font-bold text-slate-900">iOS 推荐使用 Shadowrocket（小火箭）或 Stash</h3>
                <ol className="list-decimal space-y-2 pl-4">
                  <li>在非国区 App Store 安装 Shadowrocket 或 Stash。</li>
                  <li>复制本平台订阅链接 → 点击右上角 `+` → 类型选择「Subscribe」→ 粘贴 URL 并保存。</li>
                  <li>开启顶部连接开关，下滑刷新订阅即可同步最新流量与到期时间。</li>
                </ol>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Node Health List */}
        {tab === "nodes" && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">全网在线节点 ({nodes.length})</h2>
                <p className="text-xs text-slate-500">所有节点自动下发至你的 Clash Verge 订阅</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {nodes.map((n) => (
                <div
                  key={n.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">{n.name}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                      {n.protocol.toUpperCase()} · {n.multiplier}x 倍率
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      {n.latency_ms} ms
                    </span>
                    <div className="mt-1 text-[10px] text-slate-400">负载 {n.load_pct}%</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: NapCat-style Admin Console (Fail-Closed Token Protected) */}
        {tab === "admin" && !adminAuthed && (
          <section className="mx-auto max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">管理员鉴权</h2>
                <p className="text-xs text-slate-500">
                  输入服务器配置的 Admin Token 以解锁用户、订单与节点管理
                </p>
              </div>
            </div>
            <form onSubmit={handleAdminUnlock} className="space-y-3">
              <input
                type="password"
                value={adminTokenInput}
                onChange={(e) => setAdminTokenInput(e.target.value)}
                placeholder="输入 PROXY_STUDIO_ADMIN_TOKEN…"
                className="h-10 w-full rounded-xl border border-slate-200 px-3 font-mono text-xs outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                验证并进入管理后台
              </button>
            </form>
          </section>
        )}

        {tab === "admin" && adminAuthed && (
          <div className="space-y-5">
            {/* Pending Orders Confirmation Panel */}
            {adminOrders.some((o) => o.status === "pending") && (
              <section className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 shadow-2xs">
                <h2 className="mb-3 text-sm font-bold text-slate-900">
                  待确认收款订单 ({adminOrders.filter((o) => o.status === "pending").length})
                </h2>
                <div className="space-y-2">
                  {adminOrders
                    .filter((o) => o.status === "pending")
                    .map((o) => (
                      <div
                        key={o.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-white px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-mono font-bold text-slate-900">{o.order_no}</span>
                          <span className="ml-2 text-slate-600">
                            {o.plan_name} · ¥{o.amount_cny.toFixed(2)} (+{o.traffic_gb}GB / +
                            {o.duration_days}天)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleConfirmOrder(o.order_no)}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                        >
                          确认收款并发货
                        </button>
                      </div>
                    ))}
                </div>
              </section>
            )}

            {/* Bento Metrics */}
            {overview && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                  <div className="text-xs text-slate-500">活跃 / 总用户</div>
                  <div className="mt-1 text-2xl font-bold text-slate-900">
                    {overview.active_users} / {overview.total_users}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                  <div className="text-xs text-slate-500">累计营收</div>
                  <div className="mt-1 text-2xl font-bold text-emerald-600">
                    ¥{overview.total_revenue_cny.toFixed(2)}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                  <div className="text-xs text-slate-500">全网消耗流量</div>
                  <div className="mt-1 text-2xl font-bold text-indigo-600">
                    {formatBytes(overview.total_used_bytes)}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                  <div className="text-xs text-slate-500">在线节点</div>
                  <div className="mt-1 text-2xl font-bold text-slate-900">
                    {overview.active_nodes}
                  </div>
                </div>
              </div>
            )}

            {/* User Management */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">用户与额度管理 ({users.length})</h2>
                  <p className="text-xs text-slate-500">
                    任意改动额度、天数或流量后，Clash Verge 下次更新订阅即刻同步
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreateUser} className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                <input
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="用户名 (如 alice)"
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-indigo-500"
                />
                <input
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="邮箱 (可选)"
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-indigo-500"
                />
                <input
                  type="number"
                  value={newGb}
                  onChange={(e) => setNewGb(e.target.value)}
                  placeholder="流量 GB"
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-indigo-500"
                />
                <input
                  type="number"
                  value={newDays}
                  onChange={(e) => setNewDays(e.target.value)}
                  placeholder="有效天数"
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  新建用户
                </button>
              </form>

              <div className="space-y-2.5">
                {users.map((u) => {
                  const used = u.upload_bytes + u.download_bytes;
                  const totalGb = Math.round(u.total_bytes / 1_073_741_824);
                  return (
                    <div
                      key={u.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">{u.username}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              u.enabled
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {u.enabled ? "启用" : "已停用"}
                          </span>
                          <span className="text-[11px] text-slate-500">{u.plan_name}</span>
                        </div>
                        <div className="mt-1 font-mono text-[11px] text-slate-500">
                          已用 {formatBytes(used)} / 总额 {formatBytes(u.total_bytes)} · 到期{" "}
                          {formatDate(u.expire_at)}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSubToken(u.sub_token);
                            setTab("home");
                            toast.success(`已切换预览用户：${u.username}`);
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-50"
                        >
                          查看门户
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const raw = window.prompt(
                              `设置 ${u.username} 的目标总流量 (GB)`,
                              String(totalGb),
                            );
                            if (raw === null) return;
                            const nextGb = Number(raw);
                            if (!Number.isFinite(nextGb) || nextGb < 0) return;
                            await proxyApi.adminUpdateUser(adminToken, u.id, {
                              total_gb: Math.round(nextGb),
                            });
                            toast.success(`已调整 ${u.username} 总额度为 ${Math.round(nextGb)} GB`);
                            await refreshAll();
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          调额
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await proxyApi.adminUpdateUser(adminToken, u.id, {
                              total_gb: totalGb + 50,
                            });
                            toast.success(`已为 ${u.username} 增加 +50GB`);
                            await refreshAll();
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          +50GB
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await proxyApi.adminUpdateUser(adminToken, u.id, { add_days: 30 });
                            toast.success(`已为 ${u.username} 续期 +30天`);
                            await refreshAll();
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          +30天
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await proxyApi.adminUpdateUser(adminToken, u.id, {
                              reset_traffic: true,
                            });
                            toast.success(`已清零 ${u.username} 已用流量`);
                            await refreshAll();
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          清零流量
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await proxyApi.adminUpdateUser(adminToken, u.id, {
                              enabled: !u.enabled,
                            });
                            await refreshAll();
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-amber-700 hover:bg-amber-50"
                        >
                          {u.enabled ? "停用" : "启用"}
                        </button>
                        <button
                          type="button"
                          title="重置订阅 Token 与 UUID"
                          onClick={async () => {
                            await proxyApi.adminResetToken(adminToken, u.id);
                            toast.success(`已重置 ${u.username} 订阅链接`);
                            await refreshAll();
                          }}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="删除用户"
                          onClick={async () => {
                            if (!window.confirm(`确认永久删除用户 ${u.username}？`)) return;
                            await proxyApi.adminDeleteUser(adminToken, u.id);
                            toast.success(`已删除用户 ${u.username}`);
                            await refreshAll();
                          }}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Node Management */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-sm font-bold text-slate-900">
                    节点线路管理 ({adminNodes.length})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    toast.info("正在探测所有节点连通性与延迟…");
                    try {
                      const res = await proxyApi.adminProbeNodes(adminToken);
                      const okCount = res.filter((r) => r.reachable).length;
                      const evicted = res.filter((r) => r.action === "evicted").length;
                      toast.success(
                        `巡检完成：${okCount}/${res.length} 节点健康${evicted > 0 ? `，已自动摘除 ${evicted} 个坏节点` : ""}`,
                      );
                      await refreshAll();
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "巡检失败");
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  <Activity className="h-3.5 w-3.5" />
                  立即测速巡检（坏节点自动摘除）
                </button>
              </div>

              <form onSubmit={handleCreateNode} className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-6">
                <input
                  value={nodeName}
                  onChange={(e) => setNodeName(e.target.value)}
                  placeholder="节点名 (如 🇯🇵 东京 01)"
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-indigo-500 sm:col-span-2"
                />
                <input
                  value={nodeHost}
                  onChange={(e) => setNodeHost(e.target.value)}
                  placeholder="域名或 IP"
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-indigo-500"
                />
                <input
                  type="number"
                  value={nodePort}
                  onChange={(e) => setNodePort(e.target.value)}
                  placeholder="端口"
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-indigo-500"
                />
                <select
                  value={nodeProtocol}
                  onChange={(e) => setNodeProtocol(e.target.value)}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs outline-none focus:border-indigo-500"
                >
                  <option value="vless">VLESS</option>
                  <option value="hysteria2">Hysteria2</option>
                  <option value="trojan">Trojan</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  添加节点
                </button>
              </form>

              <div className="space-y-2">
                {adminNodes.map((n) => (
                  <div
                    key={n.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-900">{n.name}</span>
                      <span className="ml-2 font-mono text-[11px] text-slate-500">
                        {n.protocol}://{n.host}:{n.port}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await proxyApi.adminToggleNode(adminToken, n.id, !n.enabled);
                          await refreshAll();
                        }}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                          n.enabled
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {n.enabled ? "已上架" : "已下架"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await proxyApi.adminDeleteNode(adminToken, n.id);
                          toast.success(`已删除节点 ${n.name}`);
                          await refreshAll();
                        }}
                        className="rounded-lg border border-slate-200 bg-white p-1 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
            {/* Commercial Plan Pricing, Coupons & Announcements */}
            <AdminCommercialPanels
              adminToken={adminToken}
              plans={adminPlans}
              coupons={coupons}
              announcements={announcements}
              onRefresh={refreshAll}
            />

            {/* Xboard Parity: Gift Cards, Tickets & Audit Logs */}
            <AdminXboardPanels
              adminToken={adminToken}
              giftCards={adminGiftCards}
              tickets={adminTickets}
              auditLogs={adminAuditLogs}
              onRefresh={refreshAll}
            />
          </div>
        )}
      </main>
    </div>
  );
}
