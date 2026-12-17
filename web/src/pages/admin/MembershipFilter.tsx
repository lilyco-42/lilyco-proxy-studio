import { useEffect, useState, useMemo } from "react";
import { request } from "../../api";
import type { UserRecord } from "../../types";
import type { Apps, Detail } from "./AdminAccountsPage";
import { human } from "./AccountPurchases";

const names = { vpn: "VPN", moji: "墨页", music: "音乐", cutout: "抠图" };
type App = keyof typeof names;
type Plan = { app: App; name: string; active: boolean };
type Summary = { plans: Plan[]; unknown: App[] };
type Billing = {
  orders: Plan[];
  channels: string[];
  paymentsKnown: boolean;
  ordersKnown: boolean;
  redemptionsKnown: boolean;
};
export const initial = { app: "", tier: "", status: "", payment: "" };
type Filters = typeof initial;
function remote(a: Apps): Summary {
  const plans: Plan[] = [],
    unknown: App[] = [];
  if (a.linked) {
    if (!a.tier) unknown.push("moji");
    else if (a.tier !== "free")
      plans.push({
        app: "moji",
        name: a.tier.toUpperCase(),
        active: !a.ban && !!a.until && a.until > Date.now(),
      });
    if (!a.cutout) unknown.push("cutout");
    else if (a.cutout.active || (a.cutout.tier && a.cutout.tier !== "free"))
      plans.push({
        app: "cutout",
        name: (a.cutout.tier || "会员").toUpperCase(),
        active: a.cutout.active,
      });
  }
  if (a.music === null) unknown.push("music");
  else if (a.music?.linked)
    plans.push({
      app: "music",
      name: (a.music.plan || "会员").toUpperCase(),
      active: a.music.active,
    });
  return { plans, unknown };
}
function billing(d: Detail): Billing {
  const orders: Plan[] = [];
  for (const o of d.orders ?? [])
    if (o.status === "paid")
      orders.push({ app: "vpn", name: o.kind.toUpperCase(), active: false });
  for (const r of d.redemptions ?? []) {
    const match = /^(moji|cutout|music)_(.+)$/i.exec(r.kind);
    if (match)
      orders.push({
        app: match[1].toLowerCase() as App,
        name: match[2].toUpperCase(),
        active: false,
      });
  }
  return {
    orders,
    channels: [
      ...new Set(
        (d.payments ?? [])
          .filter((p) => p.status === "paid")
          .map((p) => p.kind),
      ),
    ],
    paymentsKnown: !!d.payments,
    ordersKnown: !!d.orders,
    redemptionsKnown: !!d.redemptions,
  };
}

type Snapshot = {
  rows: Record<string, Detail & { apps?: Apps | null }>;
  refreshing: number;
};
function useSnapshot(
  users: UserRecord[],
  token: string,
  revision: number,
  paused: boolean,
) {
  const [data, setData] = useState<{
    token: string;
    revision: number;
    value: Snapshot | null;
  }>();
  useEffect(() => {
    if (paused || !token) return;
    const controller = new AbortController();
    let timer: number | undefined;
    async function load() {
      try {
        const value = await request<Snapshot>(
          "/api/v1/admin/accounts/memberships",
          { signal: controller.signal },
          token,
        );
        if (controller.signal.aborted) return;
        setData({ token, revision, value });
        if (value.refreshing) timer = window.setTimeout(load, 2500);
      } catch {
        if (!controller.signal.aborted)
          setData({ token, revision, value: null });
      }
    }
    void load();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [token, revision, paused]);
  const value =
    data?.token === token && data.revision === revision
      ? data.value
      : undefined;
  return useMemo(() => {
    const apps = new Map<number, Summary | null>(),
      bills = new Map<number, Billing | null>();
    for (const u of users) {
      const row = value?.rows[u.id];
      if (row) bills.set(u.id, billing(row));
      else if (value !== undefined) bills.set(u.id, null);
      if (row?.apps) apps.set(u.id, remote(row.apps));
      else if (
        value !== undefined &&
        (!value?.refreshing || row?.apps === null)
      )
        apps.set(u.id, null);
    }
    return { apps, bills, refreshing: value?.refreshing };
  }, [value, users]);
}
export function useMembership(
  users: UserRecord[],
  token: string,
  f: Filters,
  revision: number,
  paused: boolean,
) {
  const bought = f.status === "bought",
    verified = f.status === "verified";
  const needsOrder = bought || verified;
  const filterPlan = !!(f.app || f.tier || f.status);
  const needApps = filterPlan && !bought && f.app !== "vpn";
  const needsBill = needsOrder || !!f.payment;
  const { apps, bills, refreshing } = useSnapshot(
    users,
    token,
    revision,
    paused,
  );
  function vpn(u: UserRecord): Plan[] {
    if (
      !u.plan_name ||
      ["未开通", "未设置", "free", "none"].includes(u.plan_name.toLowerCase())
    )
      return [];
    return [
      {
        app: "vpn",
        name: u.plan_name.toUpperCase(),
        active: u.enabled && u.expire_at > Date.now() / 1000,
      },
    ];
  }
  function planMatch(p: Plan) {
    return (!f.app || p.app === f.app) && (!f.tier || f.tier === p.name);
  }
  function stateMatch(p: Plan) {
    return bought || !f.status || p.active === (f.status !== "inactive");
  }
  function paymentMatch(b?: Billing | null) {
    return (
      !f.payment ||
      !!b?.channels.some((c) => f.payment === "paid" || f.payment === c)
    );
  }
  const candidates = users.filter((u) => {
    const b = bills.get(u.id);
    if (!paymentMatch(b) || (needsOrder && !b?.orders.some(planMatch)))
      return false;
    return (
      f.app !== "vpn" ||
      bought ||
      vpn(u).some((p) => planMatch(p) && stateMatch(p))
    );
  });
  const wanted = new Set(candidates.map((u) => u.id));
  const selected = new Set<number>(),
    tiers = new Set<string>(),
    summaries = new Map<number, Plan[]>(),
    badges = new Map<number, string[]>();
  if (f.app === "moji") for (const t of ["GO", "PLUS", "PRO"]) tiers.add(t);
  if (f.app === "cutout") tiers.add("PRO");
  if (f.app === "vpn") for (const name of ["GO", "PLUS"]) tiers.add(name);
  let pending = 0,
    failed = 0;
  for (const u of users) {
    const a = apps.get(u.id),
      b = bills.get(u.id);
    const plans = [...(a?.plans ?? []), ...vpn(u)];
    summaries.set(
      u.id,
      plans.sort((a, b) => Number(b.app === f.app) - Number(a.app === f.app)),
    );
    const options = (bought ? (b?.orders ?? []) : plans).filter(
      (p) => !f.app || p.app === f.app,
    );
    for (const p of options) tiers.add(p.name);
    const hits = options.filter(
      (p) =>
        planMatch(p) &&
        stateMatch(p) &&
        (!verified ||
          b?.orders.some((o) => o.app === p.app && o.name === p.name)),
    );
    const matched = (!filterPlan || hits.length > 0) && paymentMatch(b);
    if (matched) selected.add(u.id);
    const needsRemote = needApps && wanted.has(u.id);
    const unknownApp =
      needsRemote && (!a || a.unknown.some((k) => !f.app || k === f.app));
    const unknownOrder =
      needsOrder &&
      (!b ||
        (!b.ordersKnown && (!f.app || f.app === "vpn")) ||
        (!b.redemptionsKnown && f.app !== "vpn"));
    if ((needsRemote && a === undefined) || (needsBill && b === undefined))
      pending++;
    else if (
      !matched &&
      (unknownApp || (f.payment && !b?.paymentsKnown) || unknownOrder)
    )
      failed++;
    badges.set(u.id, [
      ...new Set([
        ...(needsOrder
          ? hits.map((p) => "已购/兑换 · " + names[p.app] + " " + p.name)
          : []),
        ...(f.payment ? (b?.channels ?? []).map((c) => human(c) + "充值") : []),
      ]),
    ]);
  }
  return {
    selected,
    tiers: [...tiers].sort(),
    summaries,
    badges,
    apps,
    refreshing,
    pending,
    failed,
  };
}
type Result = ReturnType<typeof useMembership>;
export function MembershipTags({ id, result }: { id: number; result: Result }) {
  const app = result.apps.get(id);
  return (
    <div className="mt-1 flex flex-wrap gap-1 text-xs">
      {result.summaries.get(id)?.map((p) => (
        <span
          key={p.app}
          className={
            p.active
              ? "rounded-md bg-emerald-300/10 px-2 py-1 text-emerald-200"
              : "rounded-md bg-white/5 px-2 py-1 text-neutral-300"
          }
        >
          {names[p.app]} {p.name} · {p.active ? "有效" : "未生效"}
        </span>
      ))}
      {result.badges.get(id)?.map((x) => (
        <span
          key={x}
          className="rounded-md bg-sky-300/10 px-2 py-1 text-sky-200"
        >
          {x}
        </span>
      ))}
      {app === undefined ? (
        <span>正在核对应用…</span>
      ) : !app ? (
        <span className="text-amber-200">子站暂不可查</span>
      ) : (
        <>
          {app.unknown.length > 0 && (
            <span className="text-amber-200">
              {app.unknown.map((k) => names[k]).join("、")}待核对
            </span>
          )}
          {!app.unknown.length && !app.plans.length && (
            <span className="text-neutral-400">子站暂无会员记录</span>
          )}
        </>
      )}
    </div>
  );
}
export function MembershipFilter({
  value: f,
  change,
  result,
}: {
  value: Filters;
  change: (next: Filters) => void;
  result: Result;
}) {
  const fields: [keyof Filters, string, Record<string, string>][] = [
    ["app", "应用", { "": "全部应用", ...names }],
    [
      "tier",
      "套餐",
      {
        "": "全部套餐",
        ...Object.fromEntries(
          [...result.tiers, ...(f.tier ? [f.tier] : [])].map((t) => [t, t]),
        ),
      },
    ],
    [
      "status",
      "会员状态",
      {
        "": "不限状态",
        active: "当前有效",
        inactive: "有套餐 · 未生效",
        bought: "已购买或兑换",
        verified: "有效且买过同套餐",
      },
    ],
    [
      "payment",
      "钱包充值",
      {
        "": "不限充值",
        paid: "有成功充值",
        wechat: "微信支付",
        alipay: "支付宝",
        afdian: "爱发电",
      },
    ],
  ];
  return (
    <div className="mb-4 rounded-xl bg-black/20 p-3">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {fields.map(([key, title, options]) => (
          <label key={key} className="min-w-0 text-xs text-neutral-300">
            {title}
            <select
              className="mt-1 block min-h-11 w-full rounded-lg border border-white/15 bg-[#202020] px-2 text-sm text-white"
              value={f[key]}
              onChange={(e) =>
                change({
                  ...f,
                  ...(key === "app" ? { tier: "" } : {}),
                  [key]: e.target.value,
                })
              }
            >
              {Object.entries(options).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
        <p>
          已购查主站 VPN
          订单、墨页和抠图兑换，不含音乐站独立付款。按全部已支付记录筛选，渠道仅指钱包充值。应用状态缓存
          5 分钟。
        </p>
        {Object.values(f).some(Boolean) && (
          <button
            className="min-h-8 text-emerald-200"
            onClick={() => change(initial)}
          >
            清除会员筛选
          </button>
        )}
      </div>
      {f.app === "music" && ["verified", "bought"].includes(f.status) && (
        <p className="text-sm text-amber-200">
          音乐独立订单未接入，请选「当前有效」查看音乐会员。
        </p>
      )}
      {!!result.refreshing && !result.pending && (
        <span>正在后台更新应用状态</span>
      )}
      {result.pending > 0 && (
        <p role="status" className="text-sm text-sky-200">
          正在核对，剩余 {result.pending} 人，结果仍在更新
        </p>
      )}
      {result.failed > 0 && (
        <p className="text-sm text-amber-200">
          {result.failed} 人数据不完整，未计入匹配结果。可刷新重试。
        </p>
      )}
    </div>
  );
}
