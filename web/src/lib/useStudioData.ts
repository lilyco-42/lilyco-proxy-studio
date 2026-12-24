import type { RoutePath } from "./router";
import { logoutApplications } from "./accountApps";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { showWallet } from "./wallet";
import {
  ACCOUNT_ADMIN,
  API_BASE,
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
} from "../api";

export interface StudioData {
  subToken: string;
  setSubToken: (token: string) => void;
  /** Username shown after a password sign-in, empty for link/token sign-ins. */
  loginName: string;
  setLoginName: (name: string) => void;
  signOut: () => Promise<void>;
  adminToken: string;
  adminAuthed: boolean;
  unlockAdmin: (token: string) => Promise<boolean>;
  lockAdmin: () => void;

  portal: SubscriberPortal | null;
  plans: PlanRecord[];
  nodes: NodeRecord[];
  announcements: AnnouncementRecord[];
  publicLoading: boolean;
  publicError: string | null;

  overview: AdminOverview | null;
  adminOrders: OrderRecord[];
  adminGiftCards: GiftCardRecord[];
  adminTickets: TicketRecord[];
  adminAuditLogs: AuditLogRecord[];
  users: UserRecord[];
  adminNodes: NodeRecord[];
  adminPlans: PlanRecord[];
  coupons: CouponRecord[];
  adminLoading: boolean;
  adminError: string | null;

  refreshAll: () => Promise<void>;
}

const ADMIN_TOKEN_KEY = "proxy_admin_token";
export const WALLET_SESSION_TOKEN = "lilyco42_wallet_session";
export const WALLET_LOGIN_KEY = "lilyco42_wallet_login";
const CACHE_PLANS_KEY = "lyco.public.plans.v1";
const CACHE_NODES_KEY = "lyco.public.nodes.v1";
const CACHE_NEWS_KEY = "lyco.public.news.v1";

function readCachedList<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeCachedList<T>(key: string, items: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    /* private mode or quota exceeded */
  }
}

/** Reads the saved subscriber token, migrating older session-only storage once. */
function readSubToken(): string {
  if (!showWallet) return "";
  const saved = localStorage.getItem(WALLET_SESSION_TOKEN);
  if (saved) return saved;
  const legacy = sessionStorage.getItem(WALLET_SESSION_TOKEN);
  if (legacy) {
    localStorage.setItem(WALLET_SESSION_TOKEN, legacy);
    sessionStorage.removeItem(WALLET_SESSION_TOKEN);
    return legacy;
  }
  return "";
}

export function useStudioData(route: RoutePath): StudioData {
  const [subToken, setSubToken] = useState(readSubToken);
  const [loginName, setLoginName] = useState(() => (showWallet ? localStorage.getItem(WALLET_LOGIN_KEY) ?? "" : ""));
  const [adminToken, setAdminToken] = useState(() => sessionStorage.getItem(ADMIN_TOKEN_KEY) ?? "");
  const [adminAuthed, setAdminAuthed] = useState(false);

  const [portal, setPortal] = useState<SubscriberPortal | null>(null);
  const [plans, setPlans] = useState<PlanRecord[]>(() => readCachedList<PlanRecord>(CACHE_PLANS_KEY));
  const [nodes, setNodes] = useState<NodeRecord[]>(() => readCachedList<NodeRecord>(CACHE_NODES_KEY));
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>(() =>
    readCachedList<AnnouncementRecord>(CACHE_NEWS_KEY),
  );
  const [publicLoading, setPublicLoading] = useState(false);
  const [publicError, setPublicError] = useState<string | null>(null);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [adminOrders, setAdminOrders] = useState<OrderRecord[]>([]);
  const [adminGiftCards, setAdminGiftCards] = useState<GiftCardRecord[]>([]);
  const [adminTickets, setAdminTickets] = useState<TicketRecord[]>([]);
  const [adminAuditLogs, setAdminAuditLogs] = useState<AuditLogRecord[]>([]);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [adminNodes, setAdminNodes] = useState<NodeRecord[]>([]);
  const [adminPlans, setAdminPlans] = useState<PlanRecord[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);

  useEffect(() => {
    if (!showWallet) return;
    if (subToken) localStorage.setItem(WALLET_SESSION_TOKEN, subToken);
    else localStorage.removeItem(WALLET_SESSION_TOKEN);
  }, [subToken]);

  useEffect(() => {
    if (!showWallet) return;
    if (loginName) localStorage.setItem(WALLET_LOGIN_KEY, loginName);
    else localStorage.removeItem(WALLET_LOGIN_KEY);
  }, [loginName]);

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.storageArea !== localStorage || !showWallet) return;
      if (event.key === WALLET_SESSION_TOKEN || event.key === null) {
        setPortal(null);
        setSubToken(localStorage.getItem(WALLET_SESSION_TOKEN) ?? "");
      }
      if (event.key === WALLET_LOGIN_KEY || event.key === null) setLoginName(localStorage.getItem(WALLET_LOGIN_KEY) ?? "");
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  // Bidirectional SSO hydration: if the user signed in on draw/moji/music (setting the
  // shared .lilyco42.top HttpOnly cookie) while lilyco42.top localStorage is empty,
  // hydrate subToken & username automatically without asking them to sign in again.
  useEffect(() => {
    if (!showWallet || subToken) return;
    let active = true;
    void fetch(`${API_BASE}/api/v1/account/session`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; sub_token?: string; user?: { username?: string } } | null) => {
        if (!active || !data?.ok || !data.sub_token) return;
        setSubToken(data.sub_token);
        if (data.user?.username) setLoginName(data.user.username);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [subToken]);

  const lockAdmin = useCallback((silent = false) => {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdminToken("");
    setAdminAuthed(false);
    setOverview(null);
    setAdminOrders([]);
    setUsers([]);
    setAdminNodes([]);
    setAdminPlans([]);
    setCoupons([]);
    setAdminGiftCards([]);
    setAdminTickets([]);
    setAdminAuditLogs([]);
    if (!silent) toast.info("已锁定管理后台会话");
  }, []);

  const signOut = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/api/v1/account/logout`, { method: "POST" });
      if (!response.ok) throw new Error();
    } catch {
      toast.error("统一账号会话未退出，请稍后重试。");
      return;
    }
    lockAdmin(true);
    localStorage.removeItem(WALLET_SESSION_TOKEN);
    localStorage.removeItem(WALLET_LOGIN_KEY);
    sessionStorage.removeItem(WALLET_SESSION_TOKEN);
    setSubToken("");
    setLoginName("");
    setPortal(null);
    if (location.origin !== "https://lilyco42.top") {
      toast.info("已退出当前站点");
      return;
    }
    const failed = await logoutApplications();
    if (failed.length) toast.warning("主站已退出，以下应用未确认退出，请分别检查：" + failed.join("、"), { duration: 12000 });
    else toast.info("本浏览器的主站与三个应用均已退出");
  }, [lockAdmin]);

  // Route changes must not trigger another private subscription lookup.
  const portalRevision = useRef(0);
  const [portalLoading, setPortalLoading] = useState(Boolean(subToken));
  const fetchPortal = useCallback(async () => {
    const revision = ++portalRevision.current;
    setPortalLoading(Boolean(subToken));
    const value = subToken ? await proxyApi.getPortal(subToken).catch(() => null) : null;
    if (revision === portalRevision.current) {
      setPortal(value);
      setPortalLoading(false);
    }
  }, [subToken]);

  useEffect(() => { void fetchPortal(); }, [fetchPortal]);

  const publicRevision = useRef(0);
  const fetchPublic = useCallback(async () => {
    const revision = ++publicRevision.current;
    const needsNodes = route === "/nodes" || route === "/home";
    const needsPlans = route === "/vpn/plans";
    const needsNews = needsNodes || needsPlans || route === "/guide" || route === "/admin/users";
    const hasWarmCache =
      (!needsPlans || readCachedList<PlanRecord>(CACHE_PLANS_KEY).length > 0) &&
      (!needsNodes || readCachedList<NodeRecord>(CACHE_NODES_KEY).length > 0);
    if (!hasWarmCache) setPublicLoading(true);
    setPublicError(null);
    try {
      const [pl, nd, anns] = await Promise.all([
        needsPlans ? proxyApi.listPlans() : null,
        needsNodes ? proxyApi.listNodes() : null,
        needsNews ? proxyApi.listAnnouncements(route === "/admin/users").catch(() => []) : null,
      ]);
      if (revision !== publicRevision.current) return;
      if (pl) {
        setPlans(pl);
        writeCachedList(CACHE_PLANS_KEY, pl);
      }
      if (nd) {
        setNodes(nd);
        writeCachedList(CACHE_NODES_KEY, nd);
      }
      if (anns) {
        setAnnouncements(anns);
        if (route !== "/admin/users") writeCachedList(CACHE_NEWS_KEY, anns);
      }
    } catch (err) {
      if (revision !== publicRevision.current) return;
      const msg = err instanceof Error ? err.message : "加载公共数据失败";
      setPublicError(msg);
      toast.error(msg);
    } finally {
      if (revision === publicRevision.current) setPublicLoading(false);
    }
  }, [route]);

  const fetchAdmin = useCallback(async (tok: string) => {
    const trimmed = tok.trim();
    if (!trimmed) {
      setAdminAuthed(false);
      setAdminError(null);
      return;
    }
    setAdminLoading(true);
    setAdminError(null);
    try {
      const [ov, ords, us, an, apl, cps, gcs, tks, logs] = await Promise.all([
        proxyApi.adminOverview(trimmed),
        proxyApi.adminListOrders(trimmed),
        proxyApi.adminListUsers(trimmed),
        proxyApi.adminListNodes(trimmed),
        proxyApi.adminListPlans(trimmed),
        proxyApi.adminListCoupons(trimmed),
        proxyApi.adminListGiftCards(trimmed),
        proxyApi.adminListTickets(trimmed),
        proxyApi.adminListAuditLogs(trimmed),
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
    } catch (err) {
      const msg = err instanceof Error ? err.message : "管理员鉴权失败";
      setAdminAuthed(false);
      setAdminError(msg);
    } finally {
      setAdminLoading(false);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchPortal(), fetchPublic(), fetchAdmin(adminToken)]);
  }, [fetchPortal, fetchPublic, fetchAdmin, adminToken]);

  useEffect(() => {
    void fetchPublic();
  }, [fetchPublic]);

  useEffect(() => {
    void fetchAdmin(adminToken);
  }, [fetchAdmin, adminToken]);

  const unlockAdmin = useCallback(async (tok: string): Promise<boolean> => {
    const trimmed = tok.trim();
    if (!trimmed) return false;
    try {
      await proxyApi.adminOverview(trimmed);
      if (trimmed === ACCOUNT_ADMIN) sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      else sessionStorage.setItem(ADMIN_TOKEN_KEY, trimmed);
      setAdminToken(trimmed);
      setAdminAuthed(true);
      setAdminError(null);
      toast.success("管理员身份验证通过");
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "管理员鉴权失败");
      return false;
    }
  }, []);

  return {
    subToken,
    setSubToken,
    loginName,
    setLoginName,
    signOut,
    adminToken,
    adminAuthed,
    unlockAdmin,
    lockAdmin,
    portal: portal?.user.sub_token === subToken ? portal : null,
    plans,
    nodes,
    announcements,
    publicLoading: publicLoading || portalLoading,
    publicError,
    overview,
    adminOrders,
    adminGiftCards,
    adminTickets,
    adminAuditLogs,
    users,
    adminNodes,
    adminPlans,
    coupons,
    adminLoading,
    adminError,
    refreshAll,
  };
}
