import { lazy, Suspense } from "react";
import { AdminLabs } from "./pages/admin/AdminLabs";
import { AdminRolesPage } from "./pages/admin/AdminRolesPage";
import { AdminAccountsPage, WalletHistory } from "./pages/admin/AdminAccountsPage";
import { ResourcesPage } from "./pages/subscriber/ResourcesPage";
import { Toaster, toast } from "sonner";
import { Layout } from "./components/Layout";
import { ROUTES, useHashRoute } from "./lib/router";
import { useStudioData } from "./lib/useStudioData";
import { AdminAuditPage } from "./pages/admin/AdminAuditPage";
import { AdminAuthGate } from "./pages/admin/AdminAuthGate";
import { AdminCommercePage } from "./pages/admin/AdminCommercePage";
import { AdminNodesTrafficPage } from "./pages/admin/AdminNodesTrafficPage";
import { AdminOverviewPage } from "./pages/admin/AdminOverviewPage";
import { AdminPlansPage } from "./pages/admin/AdminPlansPage";
import { AdminUsersMarketingPage } from "./pages/admin/AdminUsersMarketingPage";
import { GuidePage } from "./pages/subscriber/GuidePage";
import { HomePage } from "./pages/subscriber/HomePage";
import { NodesPage } from "./pages/subscriber/NodesPage";
import { API_BASE } from "./api";
import { VpnPlansPage } from "./pages/subscriber/VpnPlansPage";
import { WalletPage } from "./pages/subscriber/WalletPage";
import { MembershipsPage } from "./pages/subscriber/MembershipsPage";

const WitchLab = lazy(() => import("./pages/admin/WitchLab"));
export function App() {
  const [route, navigate] = useHashRoute();
  const data = useStudioData(route);
  const isAdminRoute = ROUTES[route].section === "admin";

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
      <Toaster theme="dark" richColors position="top-right" />
      <Layout
        route={route}
        onNavigate={navigate}
        loading={data.publicLoading || data.adminLoading}
        onRefresh={() => void data.refreshAll()}
        username={data.portal?.user.username}
        adminAuthed={data.adminAuthed}
        onAdminLogout={data.lockAdmin}
        pendingOrderCount={pendingOrderCount}
        openTicketCount={openTicketCount}
        announcements={data.announcements}
      >
        {renderPage()}
      </Layout>
    </>
  );
}
