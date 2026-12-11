import { API_BASE } from "../api";

export const showWallet = import.meta.env.VITE_LILYCO42_WALLET === "1";

export type WalletStatus = {
  mode: "disabled" | "test" | "live";
  stripe: boolean;
  usdt: boolean;
};

export type WalletBalance = { balance: number; paid_balance: number; bonus_balance: number };
export type StripePack = { product: string; price_cny: number; points_credit: number };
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

export const wallet = {
  status: () => call<WalletStatus>("/status"),
  balance: (token: string) => call<{ data: WalletBalance }>("/balance", token).then((r) => r.data),
  stripePacks: () => call<{ packs: StripePack[] }>(stripe).then((r) => r.packs),
  stripeCheckout: (token: string, product: string, reference: string) =>
    call<{ order_no: string; url: string }>(`${stripe}/intents`, token, { product, reference }),
  stripeCheck: (token: string, order: string) =>
    call<{ status: string }>(`${stripe}/orders/${encodeURIComponent(order)}/check`, token, {}),
  usdtQuote: (token: string, wholeUsdt: number, reference: string) =>
    call<{ data: UsdtQuote }>("/usdt/intents", token, { whole_usdt: wholeUsdt, reference }),
  usdtStatus: (token: string, order: string) =>
    call<{ data: Pick<UsdtQuote, "status"> }>(`/usdt/intents/${encodeURIComponent(order)}`, token),
  price: (token: string, planCode: string, coupon: string) =>
    call<{ data: { points: number } }>("/purchase/quote", token, { plan_code: planCode, coupon }),
  purchase: (token: string, order: { plan_code: string; coupon: string; reference: string; max_points: number }) =>
    call<{ data: { order_no: string; points_spent: number; node_delivery: string } }>("/purchase", token, order),
};
