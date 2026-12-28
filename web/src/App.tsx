import { lazy, Suspense, useEffect } from "react";
import { ResourcesPage } from "./pages/subscriber/ResourcesPage";
import { Toaster, toast } from "sonner";
import { Layout } from "./components/Layout";
import { usePreferences } from "./portal/preferences";
import { ROUTES, useHashRoute } from "./lib/router";
import { useStudioData } from "./lib/useStudioData";
import { GuidePage } from "./pages/subscriber/GuidePage";
import { HomePage } from "./pages/subscriber/HomePage";
import { NodesPage } from "./pages/subscriber/NodesPage";
import { API_BASE } from "./api";
import { VpnPlansPage } from "./pages/subscriber/VpnPlansPage";
import { WalletPage } from "./pages/subscriber/WalletPage";
import { MembershipsPage } from "./pages/subscriber/MembershipsPage";

const AdminLabs = lazy(() => import("./pages/admin/AdminLabs").then(m => ({default:m.AdminLabs})));
const AdminRolesPage = lazy(() => import("./pages/admin/AdminRolesPage").then(m => ({default:m.AdminRolesPage})));
const AdminAccountsPage = lazy(() => import("./pages/admin/AdminAccountsPage").then(m => ({default:m.AdminAccountsPage})));
const WalletHistory = lazy(() => import("./pages/admin/AdminAccountsPage").then(m => ({default:m.WalletHistory})));
const AdminAuditPage = lazy(() => import("./pages/admin/AdminAuditPage").then(m => ({default:m.AdminAuditPage})));
const AdminAuthGate = lazy(() => import("./pages/admin/AdminAuthGate").then(m => ({default:m.AdminAuthGate})));
const AdminCommercePage = lazy(() => import("./pages/admin/AdminCommercePage").then(m => ({default:m.AdminCommercePage})));
const AdminNodesTrafficPage = lazy(() => import("./pages/admin/AdminNodesTrafficPage").then(m => ({default:m.AdminNodesTrafficPage})));
const AdminOverviewPage = lazy(() => import("./pages/admin/AdminOverviewPage").then(m => ({default:m.AdminOverviewPage})));
const AdminPlansPage = lazy(() => import("./pages/admin/AdminPlansPage").then(m => ({default:m.AdminPlansPage})));
const AdminUsersMarketingPage = lazy(() => import("./pages/admin/AdminUsersMarketingPage").then(m => ({default:m.AdminUsersMarketingPage})));
const WitchLab = lazy(() => import("./pages/admin/WitchLab"));
export function App() {
  const [route, navigate] = useHashRoute();
  const data = useStudioData(route);
  const prefs = usePreferences();
  const isAdminRoute = ROUTES[route].section === "admin";

  // Capture ?ref=LYC... into localStorage and auto-bind once signed in.
  useEffect(() => {
    try {
      const fromSearch = new URLSearchParams(window.location.search).get("ref") || "";
      const hashQuery = window.location.hash.includes("?")
        ? window.location.hash.slice(window.location.hash.indexOf("?") + 1)
        : "";
      const fromHash = new URLSearchParams(hashQuery).get("ref") || "";
      const code = (fromSearch || fromHash).trim().toUpperCase();
      if (/^LYC[0-9A-Z]{2,10}$/.test(code)) {
        localStorage.setItem("lilyco_ref_code", code);
      }
    } catch {
      /* ignore storage errors */
    }
  }, [route]);

  useEffect(() => {
    if (!data.subToken) return;
    let code = "";
    try {
      code = (localStorage.getItem("lilyco_ref_code") || "").trim().toUpperCase();
    } catch {
      return;
    }
    if (!/^LYC[0-9A-Z]{2,10}$/.test(code)) return;
    void fetch(`${API_BASE}/api/v1/referral/bind`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${data.subToken.trim()}`,
      },
      body: JSON.stringify({ code }),
    })
      .then((res) => {
        if (res.ok || res.status === 400) {
          try {
            localStorage.removeItem("lilyco_ref_code");
          } catch {
            /* ignore */
          }
        }
      })
      .catch(() => {});
  }, [data.subToken]);

  const pendingOrderCount = data.adminOrders.filter((o) => o.status === "pending").length;
  const openTicketCount = data.adminTickets.filter((t) => t.status === "open").length;
  const fullSubUrl = data.portal
    ? `${window.location.origin}${API_BASE}${data.portal.sub_path}`
    : undefined;

  const renderPage = () => {
    if (isAdminRoute && !data.adminAuthed) {
      return (
        <AdminAuthGate
          onUnlock={async (tok) => {
            await data.unlockAdmin(tok);
          }}
        />
      );
    }

    switch (route) {
      case "/home":
        return (
          <HomePage
            subToken={data.subToken}
            portal={data.portal}
            nodes={data.nodes}
            loading={data.publicLoading}
            error={data.publicError}
            loginName={data.loginName}
            onNavigate={navigate}
            onSwitchToken={data.setSubToken}
            onSignIn={(token, login) => {
              data.setSubToken(token);
              data.setLoginName(login);
            }}
            onSignOut={data.signOut}
            onRefresh={data.refreshAll}
          />
        );
      case "/wallet":
        return <WalletPage key={data.subToken} subToken={data.subToken} />;
      case "/memberships":
        return <MembershipsPage key={data.subToken} subToken={data.subToken} />;
      case "/vpn/plans":
        return (
          <VpnPlansPage
            key={data.subToken}
            subToken={data.subToken}
            plans={data.plans}
            loading={data.publicLoading}
            onRefresh={data.refreshAll}
          />
        );
      case "/nodes":
        return <NodesPage nodes={data.nodes} loading={data.publicLoading} />;
      case "/resources":
        return <ResourcesPage onSignOut={data.signOut} subToken={data.subToken} loginName={data.loginName}
          onSignIn={(token, login) => { data.setSubToken(token); data.setLoginName(login); }} />;
      case "/guide":
        return <GuidePage fullSubUrl={fullSubUrl} />;

      case "/admin/labs": return <AdminLabs />;
      case "/admin/labs/witch": return <Suspense fallback={<p role="status">正在加载动效…</p>}><WitchLab /></Suspense>;
      case "/admin/roles":
        return <AdminRolesPage token={data.adminToken} users={data.users} refresh={data.refreshAll} />;
      case "/admin/payments":
      case "/admin/points":
      case "/admin/wallet-audit":
        return <WalletHistory key={route} token={data.adminToken} users={data.users} tab={route==="/admin/payments"?"payments":route==="/admin/points"?"points":"audit"} />;
      case "/admin/accounts":
        return <AdminAccountsPage users={data.users} orders={data.adminOrders} cards={data.adminGiftCards} token={data.adminToken} onRefresh={data.refreshAll} />;
      case "/admin/overview":
        return (
          <AdminOverviewPage
            adminToken={data.adminToken}
            overview={data.overview}
            orders={data.adminOrders}
            loading={data.adminLoading}
            onNavigate={navigate}
            onRefresh={data.refreshAll}
          />
        );
      case "/admin/plans":
        return (
          <AdminPlansPage
            adminToken={data.adminToken}
            plans={data.adminPlans}
            onRefresh={data.refreshAll}
          />
        );
      case "/admin/nodes":
        return (
          <AdminNodesTrafficPage
            adminToken={data.adminToken}
            nodes={data.adminNodes}
            users={data.users}
            overview={data.overview}
            onRefresh={data.refreshAll}
          />
        );
      case "/admin/commerce":
        return (
          <AdminCommercePage
            adminToken={data.adminToken}
            orders={data.adminOrders}
            tickets={data.adminTickets}
            giftCards={data.adminGiftCards}
            loading={data.adminLoading}
            error={data.adminError}
            onRefresh={data.refreshAll}
          />
        );
      case "/admin/users":
        return (
          <AdminUsersMarketingPage
            adminToken={data.adminToken}
            users={data.users}
            coupons={data.coupons}
            announcements={data.announcements}
            onPreviewUser={(tok, username) => {
              data.setSubToken(tok);
              toast.success(`已切换预览用户：${username}`);
            }}
            onNavigate={navigate}
            onRefresh={data.refreshAll}
          />
        );
      case "/admin/audit":
        return <AdminAuditPage auditLogs={data.adminAuditLogs} loading={data.adminLoading} />;
    }
  };

  return (
    <>
      <Toaster theme={prefs.mode} richColors position="top-right" />
      <Layout
        route={route}
        onNavigate={navigate}
        loading={data.publicLoading || data.adminLoading}
        onRefresh={() => void data.refreshAll()}
        signedIn={Boolean(data.subToken)}
        username={data.portal?.user.username}
        adminAuthed={data.adminAuthed}
        onAdminLogout={data.lockAdmin}
        pendingOrderCount={pendingOrderCount}
        openTicketCount={openTicketCount}
        announcements={data.announcements}
        prefs={prefs}
      >
        <Suspense fallback={<p role="status">正在加载页面…</p>}>{renderPage()}</Suspense>
      </Layout>
    </>
  );
}
