import { useNavigation } from "../lib/navigation";
import { useState, type ReactNode } from "react";
import {
  Activity,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Receipt,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  Wallet,
  Users,
  X,
} from "lucide-react";
import { SiteCommands } from "../portal/SiteCommands";
import { API_BASE } from "../api";
import { ROUTES, type RoutePath } from "../lib/router";
import type { AnnouncementRecord } from "../types";

interface NavItem {
  path: RoutePath;
  label: string;
  icon: typeof Activity;
  badge?: number;
}

interface LayoutProps {
  route: RoutePath;
  onNavigate: (path: RoutePath) => void;
  loading: boolean;
  onRefresh: () => void;
  signedIn: boolean;
  username?: string;
  adminAuthed: boolean;
  onAdminLogout: () => void;
  pendingOrderCount: number;
  openTicketCount: number;
  announcements: AnnouncementRecord[];
  children: ReactNode;
}

export function Layout({
  route,
  onNavigate,
  loading,
  onRefresh,
  signedIn,
  username,
  adminAuthed,
  onAdminLogout,
  pendingOrderCount,
  openTicketCount,
  announcements,
  children,
}: LayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const meta = ROUTES[route];
  const signingIn = location.pathname === "/account/" && route === "/home";

  const subscriberNav = useNavigation(signedIn).filter(item => "path" in item);

  const adminNav: NavItem[] = [
    { path: "/admin/accounts", label: "统一账号管理", icon: Users },
    { path: "/admin/payments", label: "积分充值", icon: Wallet },
    { path: "/admin/points", label: "积分流水", icon: Receipt },
    { path: "/admin/wallet-audit", label: "钱包审计", icon: ClipboardList },
    { path: "/admin/labs", label: "灰度测试中心", icon: Sparkles },
    { path: "/admin/roles", label: "权限管理", icon: ShieldCheck },
    { path: "/admin/overview", label: "运营概览", icon: LayoutDashboard, badge: pendingOrderCount },
    { path: "/admin/plans", label: "套餐管理", icon: Package },
    { path: "/admin/nodes", label: "节点与流量", icon: Server },
    {
      path: "/admin/commerce",
      label: "订单 · 工单 · 卡密",
      icon: Receipt,
      badge: pendingOrderCount + openTicketCount,
    },
    { path: "/admin/users", label: "VPN 额度与营销", icon: Users },
    { path: "/admin/audit", label: "审计日志", icon: ClipboardList },
  ];

  const handleSelect = (path: RoutePath) => {
    if (signingIn) location.assign("/#" + path);
    else onNavigate(path);
    setDrawerOpen(false);
  };

  const renderNavGroup = (title: string, items: NavItem[]) => (
    <div className="space-y-0.5">
      <div className="px-3 pb-1.5 text-[11px] font-medium text-[#8e8e8e]">
        {title}
      </div>
      {items.map((item) => {
        const Icon = item.icon;
        const active = !signingIn && route === item.path;
        return (
          <button
            key={item.path}
            type="button"
            onClick={() => handleSelect(item.path)}
            className={`group flex w-full items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium transition ${
              active
                ? "bg-[#2f2f2f] text-[#ececec]"
                : "text-[#b4b4b4] hover:bg-white/[0.05] hover:text-[#ececec]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Icon
                className={`h-4 w-4 ${active ? "text-[#ececec]" : "text-[#8e8e8e] group-hover:text-[#d4d4d4]"}`}
              />
              {item.label}
            </span>
            {item.badge !== undefined && item.badge > 0 && (
              <span className="rounded-full bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#ececec]">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#171717] border-r border-white/[0.06]">
      <div className="flex items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#171717]">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="text-[14px] font-semibold tracking-[-0.02em] text-[#ececec]">
            Lilyco
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="rounded-lg p-1.5 text-[#8e8e8e] hover:bg-white/[0.06] hover:text-[#ececec] lg:hidden"
          aria-label="关闭侧栏"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-2.5 py-2">
        {renderNavGroup("服务", subscriberNav)}
        <div className="space-y-0.5">
          <div className="px-3 pb-1.5 text-[11px] font-medium text-[#8e8e8e]">创作工坊</div>
          <a
            href="https://draw.lilyco42.top/"
            className="group flex min-h-10 w-full items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium text-[#b4b4b4] transition hover:bg-white/[0.05] hover:text-[#ececec]"
          >
            <span className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              AI 绘图
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-[#8e8e8e] group-hover:text-[#d4d4d4]" />
          </a>
        </div>
        {adminAuthed && renderNavGroup("管理后台", adminNav)}
      </nav>

      {adminAuthed && (
        <div className="border-t border-white/[0.06] p-3 space-y-2">
          <div className="flex items-center justify-between rounded-lg bg-[#212121] px-3 py-2 text-[11px]">
            <span className="text-[#9b9b9b]">管理会话</span>
            <button
              type="button"
              onClick={onAdminLogout}
              className="inline-flex items-center gap-1 font-medium text-rose-400 hover:text-rose-300"
            >
              <LogOut className="h-3 w-3" />
              退出
            </button>
          </div>
          <a
            href={`${API_BASE}/docs`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-lg border border-white/[0.08] px-3 py-2 text-[11px] font-medium text-[#b4b4b4] transition hover:bg-white/[0.05] hover:text-[#ececec]"
          >
            <span>OpenAPI 文档</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#212121] text-[#ececec]">
      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw]">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-h-screen flex-col lg:pl-60">
        {/* Topbar */}
        <header className="studio-topbar sticky top-0 z-20 border-b border-white/[0.06] bg-[#212121]/90 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="rounded-lg p-1.5 text-[#b4b4b4] hover:bg-white/[0.06] hover:text-[#ececec] lg:hidden"
                aria-label="打开导航"
              >
                <Menu className="h-4 w-4" />
              </button>
              <h1 className="truncate text-[15px] font-semibold tracking-[-0.02em] text-[#ececec]">
                {signingIn ? "Lilyco 账号登录" : meta.title}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!signingIn && <SiteCommands onNavigate={handleSelect} signedIn={signedIn}
                adminNav={adminAuthed ? adminNav : []} />}
              {username && (
                <span className="hidden items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#2a2a2a] px-3 py-1 text-xs text-[#d4d4d4] md:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10a37f]" />
                  {username}
                </span>
              )}
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-[#d4d4d4] transition hover:bg-white/[0.06] hover:text-[#ececec] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">刷新</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className={`mx-auto w-full flex-1 space-y-6 px-4 py-7 sm:px-6 ${route.startsWith("/admin/") ? "studio-admin max-w-6xl" : "max-w-4xl"}`}>
          {!signingIn && !route.startsWith("/admin/") && !["/resources", "/wallet", "/memberships"].includes(route) && announcements.length > 0 && (
            <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-[#2a2a2a]/70 px-4 py-2.5 text-xs text-[#d4d4d4]">
              <Megaphone className="h-3.5 w-3.5 shrink-0 text-[#9b9b9b]" />
              <span className="font-medium text-[#ececec] shrink-0">{announcements[0].title}</span>
              <span className="text-[#9b9b9b] truncate">{announcements[0].body}</span>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
