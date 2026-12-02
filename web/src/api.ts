export interface PlanRecord {
  id: number;
  code: string;
  name: string;
  tagline: string;
  price_cny: number;
  traffic_gb: number;
  duration_days: number;
  speed_limit_mbps: number;
  featured: boolean;
  enabled: boolean;
}

export interface UserRecord {
  id: number;
  username: string;
  email: string;
  uuid: string;
  sub_token: string;
  plan_name: string;
  upload_bytes: number;
  download_bytes: number;
  total_bytes: number;
  expire_at: number;
  enabled: boolean;
  created_at: number;
}

export interface NodeRecord {
  id: number;
  name: string;
  region: string;
  protocol: string;
  host: string;
  port: number;
  sni: string;
  latency_ms: number;
  load_pct: number;
  multiplier: number;
  enabled: boolean;
}

export interface OrderRecord {
  id: number;
  order_no: string;
  user_id: number;
  plan_code: string;
  plan_name: string;
  amount_cny: number;
  traffic_gb: number;
  duration_days: number;
  status: string;
  created_at: number;
}

export interface GiftCardRecord {
  id: number;
  code: string;
  traffic_gb: number;
  duration_days: number;
  plan_name: string;
  redeemed_by: number | null;
  redeemed_at: number | null;
  created_at: number;
}

export interface ReferralSummary {
  invite_code: string;
  invited_count: number;
  total_commission_cny: number;
}

export interface TicketRecord {
  id: number;
  user_id: number;
  username: string;
  subject: string;
  message: string;
  reply: string;
  status: string;
  created_at: number;
  updated_at: number;
}

export interface AuditLogRecord {
  id: number;
  action: string;
  target: string;
  detail: string;
  created_at: number;
}

export interface SubscriberPortal {
  user: UserRecord;
  used_bytes: number;
  remaining_bytes: number;
  usage_pct: number;
  subscription_userinfo: string;
  sub_path: string;
  orders: OrderRecord[];
  referral: ReferralSummary;
  tickets: TicketRecord[];
}

export interface CouponRecord {
  id: number;
  code: string;
  discount_type: string;
  discount_value: number;
  max_uses: number;
  used_count: number;
  enabled: boolean;
  created_at: number;
}

export interface AnnouncementRecord {
  id: number;
  title: string;
  body: string;
  level: string;
  pinned: boolean;
  created_at: number;
}

export interface AdminOverview {
  total_users: number;
  active_users: number;
  active_nodes: number;
  total_orders: number;
  total_revenue_cny: number;
  total_used_bytes: number;
}

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? "";

async function request<T>(path: string, init?: RequestInit, adminToken?: string): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (adminToken && adminToken.trim() !== "") {
    headers["X-Admin-Token"] = adminToken.trim();
  }
  const resp = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });
  const payload = (await resp.json().catch(() => null)) as {
    ok?: boolean;
    data?: T;
    message?: string;
  } | null;
  if (!resp.ok || !payload?.ok) {
    throw new Error(payload?.message ?? `HTTP ${resp.status}`);
  }
  return payload.data as T;
}

export const proxyApi = {
  getPortal: (token: string) =>
    request<SubscriberPortal>(`/api/v1/me/${encodeURIComponent(token)}`),
  listPlans: () => request<PlanRecord[]>("/api/v1/plans"),
  listNodes: () => request<NodeRecord[]>("/api/v1/nodes"),
  listAnnouncements: () => request<AnnouncementRecord[]>("/api/v1/announcements"),
  registerSubscriber: (body: { username: string; email: string; invite_code?: string }) =>
    request<UserRecord>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  loginSubscriber: (usernameOrToken: string) =>
    request<UserRecord>("/api/v1/passport/auth/login", {
      method: "POST",
      body: JSON.stringify({ username_or_token: usernameOrToken }),
    }),
  checkCoupon: (planCode: string, code: string) =>
    request<{
      original_price: number;
      final_price: number;
      saved_cny: number;
      coupon: CouponRecord;
    }>("/api/v1/user/coupon/check", {
      method: "POST",
      body: JSON.stringify({ plan_code: planCode, code }),
    }),
  cancelPendingOrder: (subToken: string, orderNo: string) =>
    request<OrderRecord>("/api/v1/user/order/cancel", {
      method: "POST",
      body: JSON.stringify({ sub_token: subToken, order_no: orderNo }),
    }),
  resetMySecurity: (subToken: string) =>
    request<UserRecord>("/api/v1/user/resetSecurity", {
      method: "POST",
      body: JSON.stringify({ sub_token: subToken }),
    }),
  redeemGiftCard: (subToken: string, code: string) =>
    request<{ card: GiftCardRecord; user: UserRecord; subscription_userinfo: string }>(
      "/api/v1/gift-cards/redeem",
      { method: "POST", body: JSON.stringify({ sub_token: subToken, code }) },
    ),
  createTicket: (subToken: string, subject: string, message: string) =>
    request<TicketRecord>("/api/v1/tickets", {
      method: "POST",
      body: JSON.stringify({ sub_token: subToken, subject, message }),
    }),
  adminListGiftCards: (adminToken: string) =>
    request<GiftCardRecord[]>("/api/v1/admin/gift-cards", undefined, adminToken),
  adminBatchGiftCards: (
    adminToken: string,
    body: { count: number; traffic_gb: number; duration_days: number; plan_name: string },
  ) =>
    request<GiftCardRecord[]>(
      "/api/v1/admin/gift-cards/batch",
      { method: "POST", body: JSON.stringify(body) },
      adminToken,
    ),
  adminListTickets: (adminToken: string) =>
    request<TicketRecord[]>("/api/v1/admin/tickets", undefined, adminToken),
  adminReplyTicket: (adminToken: string, id: number, reply: string, status: string) =>
    request<TicketRecord>(
      `/api/v1/admin/tickets/${id}`,
      { method: "PUT", body: JSON.stringify({ reply, status }) },
      adminToken,
    ),
  adminListAuditLogs: (adminToken: string) =>
    request<AuditLogRecord[]>("/api/v1/admin/audit-logs", undefined, adminToken),
  checkoutPending: (subToken: string, planCode: string, couponCode?: string) =>
    request<OrderRecord>("/api/v1/orders/checkout", {
      method: "POST",
      body: JSON.stringify({
        sub_token: subToken,
        plan_code: planCode,
        coupon_code: couponCode?.trim() || undefined,
      }),
    }),
  adminListPlans: (adminToken: string) =>
    request<PlanRecord[]>("/api/v1/admin/plans", undefined, adminToken),
  adminCreatePlan: (
    adminToken: string,
    body: {
      code: string;
      name: string;
      tagline: string;
      price_cny: number;
      traffic_gb: number;
      duration_days: number;
      speed_limit_mbps: number;
      featured: boolean;
    },
  ) =>
    request<PlanRecord>(
      "/api/v1/admin/plans",
      { method: "POST", body: JSON.stringify(body) },
      adminToken,
    ),
  adminUpdatePlan: (
    adminToken: string,
    id: number,
    body: {
      name?: string;
      tagline?: string;
      price_cny?: number;
      traffic_gb?: number;
      duration_days?: number;
      speed_limit_mbps?: number;
      featured?: boolean;
      enabled?: boolean;
    },
  ) =>
    request<PlanRecord>(
      `/api/v1/admin/plans/${id}`,
      { method: "PUT", body: JSON.stringify(body) },
      adminToken,
    ),
  adminDeletePlan: (adminToken: string, id: number) =>
    request<unknown>(`/api/v1/admin/plans/${id}`, { method: "DELETE" }, adminToken),
  adminListCoupons: (adminToken: string) =>
    request<CouponRecord[]>("/api/v1/admin/coupons", undefined, adminToken),
  adminCreateCoupon: (
    adminToken: string,
    body: { code: string; discount_type: string; discount_value: number; max_uses: number },
  ) =>
    request<CouponRecord>(
      "/api/v1/admin/coupons",
      { method: "POST", body: JSON.stringify(body) },
      adminToken,
    ),
  adminDeleteCoupon: (adminToken: string, id: number) =>
    request<unknown>(`/api/v1/admin/coupons/${id}`, { method: "DELETE" }, adminToken),
  adminCreateAnnouncement: (
    adminToken: string,
    body: { title: string; body: string; level: string; pinned: boolean },
  ) =>
    request<AnnouncementRecord>(
      "/api/v1/admin/announcements",
      { method: "POST", body: JSON.stringify(body) },
      adminToken,
    ),
  adminDeleteAnnouncement: (adminToken: string, id: number) =>
    request<unknown>(`/api/v1/admin/announcements/${id}`, { method: "DELETE" }, adminToken),
  confirmOrder: (adminToken: string, orderNo: string) =>
    request<{ order: OrderRecord; user: UserRecord; subscription_userinfo: string }>(
      `/api/v1/orders/${encodeURIComponent(orderNo)}/confirm`,
      { method: "POST" },
      adminToken,
    ),
  adminOverview: (adminToken: string) =>
    request<AdminOverview>("/api/v1/admin/overview", undefined, adminToken),
  adminListOrders: (adminToken: string) =>
    request<OrderRecord[]>("/api/v1/admin/orders", undefined, adminToken),
  adminListUsers: (adminToken: string) =>
    request<UserRecord[]>("/api/v1/admin/users", undefined, adminToken),
  adminCreateUser: (
    adminToken: string,
    body: {
      username: string;
      email: string;
      traffic_gb: number;
      duration_days: number;
      plan_name: string;
    },
  ) =>
    request<UserRecord>(
      "/api/v1/admin/users",
      { method: "POST", body: JSON.stringify(body) },
      adminToken,
    ),
  adminUpdateUser: (
    adminToken: string,
    id: number,
    body: {
      total_gb?: number;
      add_days?: number;
      enabled?: boolean;
      reset_traffic?: boolean;
      plan_name?: string;
    },
  ) =>
    request<UserRecord>(
      `/api/v1/admin/users/${id}`,
      { method: "PUT", body: JSON.stringify(body) },
      adminToken,
    ),
  adminResetToken: (adminToken: string, id: number) =>
    request<UserRecord>(`/api/v1/admin/users/${id}/reset-token`, { method: "POST" }, adminToken),
  adminDeleteUser: (adminToken: string, id: number) =>
    request<unknown>(`/api/v1/admin/users/${id}`, { method: "DELETE" }, adminToken),
  adminListNodes: (adminToken: string) =>
    request<NodeRecord[]>("/api/v1/admin/nodes", undefined, adminToken),
  adminCreateNode: (
    adminToken: string,
    body: {
      name: string;
      region: string;
      protocol: string;
      host: string;
      port: number;
      sni: string;
    },
  ) =>
    request<NodeRecord>(
      "/api/v1/admin/nodes",
      { method: "POST", body: JSON.stringify(body) },
      adminToken,
    ),
  adminToggleNode: (adminToken: string, id: number, enabled: boolean) =>
    request<unknown>(
      `/api/v1/admin/nodes/${id}`,
      { method: "PUT", body: JSON.stringify({ enabled }) },
      adminToken,
    ),
  adminDeleteNode: (adminToken: string, id: number) =>
    request<unknown>(`/api/v1/admin/nodes/${id}`, { method: "DELETE" }, adminToken),
  adminProbeNodes: (adminToken: string) =>
    request<
      { node_id: number; name: string; reachable: boolean; latency_ms: number; action: string }[]
    >("/api/v1/admin/nodes/probe", { method: "POST" }, adminToken),
};

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val.toFixed(idx >= 2 ? 2 : 0)} ${units[idx]}`;
}

export function formatDate(unixSec: number): string {
  if (!unixSec) return "长期有效";
  return new Date(unixSec * 1000).toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}
