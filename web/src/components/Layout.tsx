import { useNavigation } from "../lib/navigation";
import { useState, type ReactNode } from "react";
import {
  Activity,
  BookOpen,
  ClipboardList,
  ExternalLink,
  Gamepad2,
  House,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Moon,
  Package,
  Receipt,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { SiteCommands } from "../portal/SiteCommands";
import type { usePreferences } from "../portal/preferences";
import { API_BASE } from "../api";
import { ROUTES, type RoutePath } from "../lib/router";
import type { AnnouncementRecord } from "../types";
import {
  StudioNavGroup,
  StudioNavItem,
  StudioShell,
} from "../vendor/lilyco-studio";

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
  prefs: ReturnType<typeof usePreferences>;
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
  prefs,
  children,
}: LayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const meta = ROUTES[route];
  const signingIn =
    (location.pathname === "/account" || location.pathname === "/account/") &&
    route === "/home";

  const subscriberNav = useNavigation(signedIn).filter(
    (item) => "path" in item,
  );

  const adminNav: NavItem[] = [
    { path: "/admin/accounts", label: "统一账号管理", icon: Users },
    { path: "/admin/payments", label: "积分充值", icon: Wallet },
    { path: "/admin/points", label: "积分流水", icon: Receipt },
    { path: "/admin/wallet-audit", label: "钱包审计", icon: ClipboardList },
    { path: "/admin/labs", label: "灰度测试中心", icon: Sparkles },
    { path: "/admin/roles", label: "权限管理", icon: ShieldCheck },
    {
      path: "/admin/overview",
      label: "运营概览",
      icon: LayoutDashboard,
      badge: pendingOrderCount,
    },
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

  const brand = (
    <a
      href="/"
      className="flex items-center gap-2.5 px-1 text-[15px] font-semibold tracking-[-0.02em] no-underline"
      style={{ color: "var(--lyco-sys-on-surface)" }}
      onClick={() => setDrawerOpen(false)}
    >
      <span
        className="inline-grid h-7 w-7 place-items-center rounded-lg"
        style={{
          background: "var(--lyco-sys-primary)",
          color: "var(--lyco-sys-on-primary)",
        }}
        aria-hidden="true"
      >
        <ShieldCheck className="h-4 w-4" />
      </span>
      <span>Lilyco</span>
    </a>
  );

  const rail = (
    <>
      <StudioNavGroup title="服务">
        {subscriberNav.map((item) => (
          <StudioNavItem
            key={item.path}
            icon={item.icon}
            label={item.label}
            active={!signingIn && route === item.path}
            onClick={() => handleSelect(item.path)}
          />
        ))}
      </StudioNavGroup>

      <StudioNavGroup title="创作与免费工具">
        <StudioNavItem
          href="/hub/"
          icon={Layers}
          label="创意广场首页"
          onClick={() => setDrawerOpen(false)}
        />
        <StudioNavItem
          href="https://draw.lilyco42.top/?tab=story"
          icon={BookOpen}
          label="AI 交互小说"
          badge="60-120点"
          external
          onClick={() => setDrawerOpen(false)}
        />
        <StudioNavItem
          href="https://draw.lilyco42.top/"
          icon={Sparkles}
          label="AI 绘图"
          external
          onClick={() => setDrawerOpen(false)}
        />
        <StudioNavItem
          href="/tools/"
          icon={Wrench}
          label="15合1 免费工具"
          onClick={() => setDrawerOpen(false)}
        />
        <StudioNavItem
          href="/games/"
          icon={Gamepad2}
          label="离线小游戏"
          onClick={() => setDrawerOpen(false)}
        />
      </StudioNavGroup>

      {adminAuthed && (
        <StudioNavGroup title="管理后台">
          {adminNav.map((item) => (
            <StudioNavItem
              key={item.path}
              icon={item.icon}
              label={item.label}
              badge={item.badge}
              active={!signingIn && route === item.path}
              onClick={() => handleSelect(item.path)}
            />
          ))}
        </StudioNavGroup>
      )}
    </>
  );

  const railFooter = (
    <>
      <StudioNavItem
        href="/"
        icon={House}
        label="返回应用工作台"
        onClick={() => setDrawerOpen(false)}
      />
      {adminAuthed && (
        <>
          <div className="studio-admin-session">
            <span>管理会话</span>
            <button
              type="button"
              onClick={onAdminLogout}
              className="studio-admin-logout"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden />
              退出
            </button>
          </div>
          <StudioNavItem
            href={`${API_BASE}/docs`}
            target="_blank"
            rel="noreferrer"
            icon={ExternalLink}
            label="OpenAPI 文档"
            external
          />
        </>
      )}
    </>
  );

  return (
    <StudioShell
      mode={prefs.mode}
      className="studio-root studio-topbar"
      brand={brand}
      rail={rail}
      railFooter={railFooter}
      width={route.startsWith("/admin/") ? "full" : "default"}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
      topbarTitle={
        <h1 className="lyco-studio-topbar-title">
          {signingIn ? "Lilyco 账号登录" : meta.title}
        </h1>
      }
      topbarActions={
        <>
          {!signingIn && (
            <SiteCommands
              state={prefs}
              onNavigate={handleSelect}
              signedIn={signedIn}
              adminNav={adminAuthed ? adminNav : []}
            />
          )}
          {username && (
            <span className="studio-user-pill hidden md:inline-flex">
              <span className="studio-user-dot" aria-hidden="true" />
              {username}
            </span>
          )}
          <button
            type="button"
            className="lyco-studio-icon-btn"
            style={{
              borderColor: "var(--lyco-sys-outline-card)",
              background: "var(--lyco-sys-surface-elevated)",
            }}
            onClick={() =>
              prefs.chooseMode(prefs.mode === "dark" ? "light" : "dark")
            }
            aria-label={prefs.mode === "dark" ? "切换到浅色模式" : "切换到深色模式"}
            title={prefs.mode === "dark" ? "切换到浅色模式" : "切换到深色模式"}
          >
            {prefs.mode === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden />
            ) : (
              <Moon className="h-4 w-4" aria-hidden />
            )}
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="studio-refresh-btn"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              aria-hidden
            />
            <span className="hidden sm:inline">刷新</span>
          </button>
        </>
      }
    >
      <div
        className={`w-full space-y-6 ${route.startsWith("/admin/") ? "studio-admin" : ""}`}
      >
        {!signingIn &&
          !route.startsWith("/admin/") &&
          !["/resources", "/wallet", "/memberships"].includes(route) &&
          announcements.length > 0 && (
            <div className="lyco-studio-banner" role="status">
              <Megaphone className="h-4 w-4 shrink-0" aria-hidden />
              <span
                className="font-semibold shrink-0"
                style={{ color: "var(--lyco-sys-on-surface)" }}
              >
                {announcements[0].title}
              </span>
              <span className="truncate flex-1">{announcements[0].body}</span>
              <a
                href="/downloads/lilyco42-app-android.apk"
                className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold"
                style={{
                  background: "var(--lyco-sys-primary)",
                  color: "var(--lyco-sys-on-primary)",
                  textDecoration: "none",
                }}
              >
                下载 App ↗
              </a>
            </div>
          )}
        {children}
      </div>
    </StudioShell>
  );
}
