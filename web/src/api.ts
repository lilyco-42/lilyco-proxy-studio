import {
  type AdminOverview,
  type AdminTelemetryResponse,
  type AnnouncementRecord,
  type AuditLogRecord,
  type CouponRecord,
  type GiftCardRecord,
  type NodeProbeResult,
  type NodeRecord,
  type OrderRecord,
  type PlanRecord,
  type SubscriberPortal,
  type TicketRecord,
  type UserRecord,
} from "./types";

export * from "./types";
export {
  copyText,
  formatBps,
  formatBytes,
  formatDate,
  formatDateTime,
  formatRelativeTime,
} from "./lib/format";

export const API_BASE =
  (import.meta.env.VITE_API_BASE as string | undefined) ??
  (typeof window !== "undefined" && window.location.pathname.startsWith("/proxy-studio")
    ? "/proxy-studio"
    : "");

export const ACCOUNT_ADMIN = "@lilyco-session";

export async function request<T>(path: string, init?: RequestInit, adminToken?: string): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (adminToken === ACCOUNT_ADMIN) {
    headers["X-Lilyco-Admin"] = "session";
    try {
      const sessionToken = localStorage.getItem("lilyco42_wallet_session");
      if (sessionToken && !/\s/.test(sessionToken)) headers["Authorization"] = `Bearer ${sessionToken}`;
    } catch {
      /* storage unavailable */
    }
  } else if (adminToken && adminToken.trim() !== "") {
    headers["X-Admin-Token"] = adminToken.trim();
  }
  const resp = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    ...init,
    headers,
  });
  // Read the body once as text so a bot-check or proxy error page (which can even
  // answer 200 with HTML) is reported as the real cause instead of "HTTP 200".
  // Axum also returns plain-text 4xx bodies, so only the HTML case is special.
  const body = await resp.text().catch(() => "");
  let payload: { ok?: boolean; data?: T; message?: string } | null = null;
  try {
    payload = JSON.parse(body) as { ok?: boolean; data?: T; message?: string } | null;
  } catch {
    payload = null;
  }
  if (adminToken && !resp.ok) {
    if (resp.status === 404) throw new Error("管理接口未开放或资源不存在（404）");
    if (resp.status === 403) throw new Error("当前账号无管理权限或请求来源不受信任（403）");
    if (resp.status === 401) throw new Error(adminToken === ACCOUNT_ADMIN
      ? "请先登录 Lilyco 账号，再进入后台（401）" : "管理员令牌无效（401）");
  }
  if (payload === null) {
    if (body.includes("within.website") || body.includes("Making sure you")) {
      throw new Error("请求被人机验证拦截，请刷新页面后重试。");
    }
    if (!resp.ok) {
      throw new Error(`请求失败（HTTP ${resp.status}），请稍后重试。`);
    }
    throw new Error("服务返回了非预期内容，请稍后重试。");
  }
  if (!resp.ok || !payload.ok) {
    throw new Error(payload.message ?? `HTTP ${resp.status}`);
  }
  return payload.data as T;
}

export const proxyApi = {
  getPortal: (token: string) =>
    request<SubscriberPortal>(`/api/v1/me/${encodeURIComponent(token)}`),
  listPlans: () => request<PlanRecord[]>("/api/v1/plans"),
  listNodes: () => request<NodeRecord[]>("/api/v1/nodes"),
  listAnnouncements: (live = false) => request<AnnouncementRecord[]>(
    live ? "/api/v1/announcements?live=1" : "/api/v1/announcements",
  ),
  registerSubscriber: (body: { username: string; email: string; password?: string; invite_code?: string }) =>
    request<UserRecord & { login?: string; backend?: string; email_confirmation_required?: boolean }>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  loginSubscriber: (usernameOrToken: string) =>
    request<UserRecord>("/api/v1/passport/auth/login", {
      method: "POST",
      body: JSON.stringify({ username_or_token: usernameOrToken }),
    }),
  emailAuthSettings: () =>
    request<{ site_key: string; action: string }>("/api/v1/auth/email/settings"),
  requestEmailCode: (email: string, turnstileToken: string) =>
    request<{ challenge_id: string; expires_in: number }>("/api/v1/auth/email/code", {
      method: "POST",
      body: JSON.stringify({ email, turnstile_token: turnstileToken }),
    }),
  verifyEmailCode: (challengeId: string, code: string) =>
    request<{ sub_token: string }>("/api/v1/auth/email/verify", {
      method: "POST",
      body: JSON.stringify({ challenge_id: challengeId, code }),
    }),
  passwordLogin: (account: string, password: string) =>
    request<{ sub_token: string; login: string }>("/api/v1/auth/password/login", {
      method: "POST",
      body: JSON.stringify({ account, password }),
    }),
  setPassword: (subToken: string, password: string) =>
    request<{ sub_token: string; login: string }>("/api/v1/auth/password/set", {
      method: "POST",
      body: JSON.stringify({ sub_token: subToken, password }),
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
  checkoutPending: (subToken: string, planCode: string, couponCode?: string) =>
    request<OrderRecord>("/api/v1/orders/checkout", {
      method: "POST",
      body: JSON.stringify({
        sub_token: subToken,
        plan_code: planCode,
        coupon_code: couponCode?.trim() || undefined,
      }),
    }),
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
      multiplier?: number;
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
    request<NodeProbeResult[]>("/api/v1/admin/nodes/probe", { method: "POST" }, adminToken),
  adminTelemetry: async (
    adminToken: string,
    opts?: { days?: number; nodeId?: string },
  ): Promise<AdminTelemetryResponse> => {
    const params = new URLSearchParams();
    if (opts?.days) params.set("days", String(opts.days));
    if (opts?.nodeId && opts.nodeId.trim() !== "") params.set("node_id", opts.nodeId.trim());
    const qs = params.toString();
    const path = `/api/v1/admin/telemetry${qs ? `?${qs}` : ""}`;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (adminToken === ACCOUNT_ADMIN) {
      headers["X-Lilyco-Admin"] = "session";
      try {
        const sessionToken = localStorage.getItem("lilyco42_wallet_session");
        if (sessionToken && !/\s/.test(sessionToken)) {
          headers["Authorization"] = `Bearer ${sessionToken}`;
        }
      } catch {
        /* storage unavailable */
      }
    } else if (adminToken && adminToken.trim() !== "") {
      const trimmed = adminToken.trim();
      headers["X-Admin-Token"] = trimmed;
      if (!/\s/.test(trimmed)) headers["Authorization"] = `Bearer ${trimmed}`;
    }
    const resp = await fetch(`${API_BASE}${path}`, { headers });
    const body = await resp.text().catch(() => "");
    type RawTelemetry = Partial<AdminTelemetryResponse> & {
      ok?: boolean;
      message?: string;
      data?: Partial<AdminTelemetryResponse>;
    };
    let payload: RawTelemetry | null = null;
    try {
      payload = JSON.parse(body) as RawTelemetry | null;
    } catch {
      payload = null;
    }
    if (!resp.ok) {
      if (resp.status === 404) throw new Error("遥测接口未开放或资源不存在（404）");
      if (resp.status === 403) throw new Error("当前账号无遥测查看权限（403）");
      if (resp.status === 401) {
        throw new Error(
          adminToken === ACCOUNT_ADMIN
            ? "请先登录 Lilyco 账号，再进入后台（401）"
            : "管理员令牌无效（401）",
        );
      }
      throw new Error(payload?.message ?? `遥测请求失败（HTTP ${resp.status}）`);
    }
    if (!payload || payload.ok === false) {
      throw new Error(payload?.message ?? "遥测接口返回异常");
    }
    const source = payload.data ?? payload;
    return {
      window_days: Number(source.window_days ?? opts?.days ?? 7),
      heartbeats: Array.isArray(source.heartbeats) ? source.heartbeats : [],
      top_domains: Array.isArray(source.top_domains) ? source.top_domains : [],
      recent_events: Array.isArray(source.recent_events) ? source.recent_events : [],
    };
  },
};
