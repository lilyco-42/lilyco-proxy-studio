import { useEffect, useState, useRef } from "react";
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

// Keep only the fields needed by the list. No session, device or order identifiers.
function useLookup<T, R>(
  key: string,
  token: string,
  path: string,
  read: (raw: R) => T,
  revision: number,
) {
  const cache = useRef(new Map<number, T | null>());
  const [, redraw] = useState(0);
  useEffect(() => {
    cache.current.clear();
    redraw((n) => n + 1);
  }, [token, revision]);
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController(),
      signal = controller.signal;
    const todo = key
      .split(",")
      .map(Number)
      .filter((id) => !cache.current.has(id));
    async function worker() {
      while (todo.length && !signal.aborted) {
        const id = todo.shift()!;
        let value: T | null = null;
        try {
          const raw = await request<R>(
            "/api/v1/admin/accounts/" + id + path,
            { signal },
            token,
          );
          value = read(raw);
        } catch {
          if (signal.aborted) return;
        }
        if (!signal.aborted) {
          cache.current.set(id, value);
          redraw((n) => n + 1);
        }
      }
    }
    const count = Math.min(3, todo.length);
    for (let i = 0; i < count; i++) void worker();
    return () => controller.abort();
  }, [key, token, path, read, revision]);
  return cache.current;
}
export function useMembership(
  users: UserRecord[],
  visible: number[],
  token: string,
  f: Filters,
  revision: number,
  paused: boolean,
  page: number,
) {
  const bought = f.status === "bought",
    verified = f.status === "verified";
  const needsOrder = bought || verified;
  const filterPlan = !!(f.app || f.tier || f.status);
  const needApps = filterPlan && !bought && f.app !== "vpn";
  const all = users.map((u) => u.id).join(",");
  const needsBill = needsOrder || !!f.payment;
  const bills = useLookup<Billing, Detail>(
    paused || !needsBill ? "" : all,
    token,
    "",
    billing,
    revision,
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
  const ready = !needsBill || users.every((u) => bills.has(u.id));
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
  // Resolve local payment filters before requesting cross-site membership lookups.
  const targets = needApps
    ? candidates
    : filterPlan || needsBill
      ? candidates.slice(page * 25, page * 25 + 25)
      : null;
  const ids = targets ? targets.map((u) => u.id) : visible;
  const apps = useLookup<Summary, Apps>(
    paused || !ready ? "" : ids.join(","),
    token,
    "/apps",
    remote,
    revision,
  );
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
          订单、墨页和抠图兑换，不含音乐站独立付款。订单和充值各取最近 25
          条，渠道只筛选充值用户。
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
