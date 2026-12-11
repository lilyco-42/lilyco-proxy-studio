import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { showWallet } from "./wallet";
import {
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
  signOut: () => void;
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
const WALLET_SESSION_TOKEN = "lilyco42_wallet_session";
const WALLET_LOGIN_KEY = "lilyco42_wallet_login";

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

export function useStudioData(): StudioData {
  const [subToken, setSubToken] = useState(readSubToken);
  const [loginName, setLoginName] = useState(() => (showWallet ? localStorage.getItem(WALLET_LOGIN_KEY) ?? "" : ""));
  const [adminToken, setAdminToken] = useState(() => sessionStorage.getItem(ADMIN_TOKEN_KEY) ?? "");
  const [adminAuthed, setAdminAuthed] = useState(false);

  const [portal, setPortal] = useState<SubscriberPortal | null>(null);
  const [plans, setPlans] = useState<PlanRecord[]>([]);
  const [nodes, setNodes] = useState<NodeRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [publicLoading, setPublicLoading] = useState(true);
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

  const signOut = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/api/v1/account/logout`, { method: "POST" });
      if (!response.ok) throw new Error();
    } catch {
      toast.error("统一账号会话未退出，请稍后重试。");
      return;
    }
    localStorage.removeItem(WALLET_SESSION_TOKEN);
    localStorage.removeItem(WALLET_LOGIN_KEY);
    sessionStorage.removeItem(WALLET_SESSION_TOKEN);
    setSubToken("");
    setLoginName("");
    setPortal(null);
    toast.info("已退出登录");
  }, []);

  const fetchPublic = useCallback(async () => {
    setPublicLoading(true);
    setPublicError(null);
    try {
      const [p, pl, nd, anns] = await Promise.all([
        subToken ? proxyApi.getPortal(subToken).catch(() => null) : Promise.resolve(null),
        proxyApi.listPlans(),
        proxyApi.listNodes(),
        proxyApi.listAnnouncements().catch(() => []),
      ]);
      setPortal(p);
      setPlans(pl);
      setNodes(nd);
      setAnnouncements(anns);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "加载公共数据失败";
      setPublicError(msg);
      toast.error(msg);
    } finally {
      setPublicLoading(false);
    }
  }, [subToken]);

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
    await Promise.all([fetchPublic(), fetchAdmin(adminToken)]);
  }, [fetchPublic, fetchAdmin, adminToken]);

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
      sessionStorage.setItem(ADMIN_TOKEN_KEY, trimmed);
      setAdminToken(trimmed);
      setAdminAuthed(true);
      setAdminError(null);
      toast.success("管理员令牌验证通过");
      return true;
    } catch {
      toast.error("管理员令牌无效（401 Unauthorized）");
      return false;
    }
  }, []);

  const lockAdmin = useCallback(() => {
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
    toast.info("已锁定管理后台会话");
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
    publicLoading,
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
