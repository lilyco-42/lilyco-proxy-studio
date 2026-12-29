import { API_BASE } from "../api";

/**
 * Wallet checkout is live in production, so it is on unless explicitly disabled.
 * The old `=== "1"` check silently fell back to the removed `/pay/alipay/create`
 * route whenever the build did not define the variable, which returned HTTP 405.
 */
export const showWallet = import.meta.env.VITE_LILYCO42_WALLET !== "0";

export type WalletStatus = {
  mode: "disabled" | "test" | "live";
  stripe: boolean;
  usdt: boolean;
  alipay: boolean;
  afdian: boolean;
  wechat?: boolean;
};

export type WalletQuote = {
  amount_fen: number;
  points: number;
  trial_used?: boolean;
  coupon_skipped?: boolean;
};
export type WalletBalance = {
  balance: number;
  paid_balance: number;
  bonus_balance: number;
  paid_vpn_orders?: number;
  trial_used?: boolean;
};
export type StripePack = { product: string; price_cny: number; points_credit: number };
export type WechatTier = { product: string; name: string; price_fen: number; points_credit: number };
export type WechatIntent = { order_no: string; code_url: string; amount_fen: number; points_credit: number };
export type UsdtQuote = {
  order_id: string;
  amount: string;
  status: "pending" | "paid" | "expired";
  expires_at: number;
  address: string;
};

async function call<T>(path: string, token?: string, body?: object): Promise<T> {
  const headers = new Headers({ Accept: "application/json" });
  if (token) headers.set("Authorization", `Bearer ${token.trim()}`);
  if (body) headers.set("Content-Type", "application/json");
  const response = await fetch(`${API_BASE}/wallet-api${path}`, {
    headers,
    method: body ? "POST" : "GET",
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const result = (await response.json().catch(() => null)) as
    | (T & { ok?: boolean; message?: string })
    | null;
  if (!response.ok || result?.ok !== true) {
    throw new Error(result?.message || `钱包请求失败（${response.status}）`);
  }
  return result;
}

const stripe = "/api/payments/stripe";
const alipay = "/api/payments/alipay";
const afdian = "/api/payments/afdian";
const wechat = "/api/payments/wechat";

export const wallet = {
  status: () => call<WalletStatus>("/status"),
  balance: (token: string) => call<{ data: WalletBalance }>("/balance", token).then((r) => r.data),
  stripePacks: () => call<{ packs: StripePack[] }>(stripe).then((r) => r.packs),
  stripeCheckout: (token: string, product: string, reference: string) =>
    call<{ order_no: string; url: string }>(`${stripe}/intents`, token, { product, reference }),
  stripeCheck: (token: string, order: string) =>
    call<{ status: string }>(`${stripe}/orders/${encodeURIComponent(order)}/check`, token, {}),
  alipayTiers: () => call<{ topup_tiers_cny: number[] }>(alipay).then((r) => r.topup_tiers_cny),
  alipayCheckout: (
    token: string,
    amount: number,
    reference: string,
    opts?: { mode?: "exact"; planName?: string; returnTo?: "plans" },
  ) =>
    call<{ order_no: string; payment_url: string; amount_fen?: number; points_credit?: number }>(
      `${alipay}/intents`,
      token,
      {
        product: "points_topup",
        amount_cny: amount,
        amount_fen: Math.round(amount * 100),
        reference,
        ...(opts?.mode ? { mode: opts.mode } : {}),
        ...(opts?.planName ? { plan_name: opts.planName } : {}),
        ...(opts?.returnTo ? { return_to: opts.returnTo } : {}),
      },
    ),
  alipayCheck: (token: string, order: string) =>
    call<{ status: string }>(`${alipay}/orders/${encodeURIComponent(order)}/check`, token, {}),
  afdianPacks: () => call<{ products: StripePack[] }>(afdian).then((r) => r.products),
  afdianCheckout: (token: string, product: string, reference: string) =>
    call<{ intent_id: string; remark: string; automatic_checkout_url: string }>(
      `${afdian}/intents`, token, { product, reference },
    ),
  afdianCheck: (token: string, intent: string) =>
    call<{ status: string }>(`${afdian}/intents/${encodeURIComponent(intent)}/check`, token, {}),
  wechatInfo: () => call<{ configured: boolean; mode: string; points_per_cny: number; topup_tiers_fen: number[] }>(wechat),
  wechatCheckout: (
    token: string,
    amountFen: number,
    reference: string,
    opts?: { mode?: "exact"; planName?: string },
  ) =>
    call<WechatIntent>(`${wechat}/intents`, token, {
      product: "points_topup",
      amount_fen: amountFen,
      reference,
      ...(opts?.mode ? { mode: opts.mode } : {}),
      ...(opts?.planName ? { plan_name: opts.planName } : {}),
    }),
  wechatCheck: (token: string, order: string) =>
    call<{ status: string }>(`${wechat}/orders/${encodeURIComponent(order)}/check`, token, {}),
  usdtQuote: (token: string, wholeUsdt: number, reference: string) =>
    call<{ data: UsdtQuote }>("/usdt/intents", token, { whole_usdt: wholeUsdt, reference }),
  usdtStatus: (token: string, order: string) =>
    call<{ data: Pick<UsdtQuote, "status"> }>(`/usdt/intents/${encodeURIComponent(order)}`, token),
  price: (token: string, planCode: string, coupon: string) =>
    call<{ data: WalletQuote }>("/purchase/quote", token, { plan_code: planCode, coupon }),
  purchase: (token: string, order: { plan_code: string; coupon: string; reference: string; max_points: number }) =>
    call<{ data: { order_no: string; points_spent: number; node_delivery: string } }>("/purchase", token, order),
};
