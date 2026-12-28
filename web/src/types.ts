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
  invite_url?: string;
  commission_rate_pct?: number;
  invited_count: number;
  paid_invited_count?: number;
  total_commission_cny: number;
  total_commission_points?: number;
}

export interface AdminGrowthSummary {
  revenue_7d_cny: number;
  revenue_30d_cny: number;
  cash_topup_30d_cny: number;
  paid_orders_30d: number;
  signups_7d: number;
  signups_30d: number;
  active_subscribers: number;
  expiring_7d: number;
  never_paid_users: number;
  referrals: {
    bindings: number;
    commissions: number;
    commission_cny: number;
  };
  email_automation: {
    daily_cap: number;
    sent_last_24h: number;
    unsubscribed_total: number;
    campaigns: { campaign_id: string; sent: number; failed: number }[];
  };
  daily_revenue: { day: string; orders: number; revenue_cny: number }[];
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

export interface SubscriptionLine {
  id: number; main: boolean; plan: string; label: string; paused: boolean;
  enabled: boolean; used: number; total: number; expires: number; path: string;
  order_suffix: string | null;
}

export interface SubscriberPortal {
  subscriptions?: SubscriptionLine[];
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

export interface NodeProbeResult {
  node_id: number;
  name: string;
  reachable: boolean;
  latency_ms: number;
  action: string;
}

export type TelemetryAction =
  | "allow"
  | "rate_limited"
  | "blocked"
  | "quota_exceeded"
  | (string & {});

export interface NodeHeartbeatRecord {
  node_id: string;
  region: string;
  online_users: number;
  up_bps: number;
  down_bps: number;
  cpu_pct: number;
  updated_at: number;
}

export interface TelemetryDomainRecord {
  domain: string;
  up_bytes: number;
  down_bytes: number;
  peak_bps: number;
  conn_count: number;
}

export interface TelemetryEventRecord {
  id: number;
  ts: number;
  node_id: string;
  sub_id: string;
  user_id: number | null;
  domain: string;
  up_bytes: number;
  down_bytes: number;
  peak_bps: number;
  conn_count: number;
  action: TelemetryAction;
}

export interface AdminTelemetryResponse {
  window_days: number;
  heartbeats: NodeHeartbeatRecord[];
  top_domains: TelemetryDomainRecord[];
  recent_events: TelemetryEventRecord[];
}
