import {
  initial,
  MembershipFilter,
  MembershipTags,
  useMembership,
} from "./MembershipFilter";
import {
  UsersRound,
  UserRoundPlus,
  Fingerprint,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import { displayName, generated, human, Purchases } from "./AccountPurchases";
import type { UserRecord, OrderRecord, GiftCardRecord } from "../../types";
import { lazy, Suspense, useEffect, useState } from "react";
import { ArrowLeft, ChevronRight, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { request } from "../../api";

const base = "/api/v1/admin/accounts";
const box = "rounded-2xl border border-white/10 bg-[#252525] p-4 sm:p-5";
const button =
  "min-h-11 rounded-xl border border-white/15 px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-40";
const primary =
  button + " bg-[#a0e7ce] text-[#12271f] font-semibold hover:bg-[#c0f4e2]";
const field =
  "min-h-11 min-w-0 rounded-xl border border-white/15 bg-[#171717] px-3 text-base text-white";
const note = "text-sm text-[#b6b6b6]";
const date = (n?: number) =>
  n ? new Date(n * 1000).toLocaleString("zh-CN", { hour12: false }) : "—";
const gb = (n: number) => (n / 1073741824).toFixed(1);
type Row = {
  id: number | null;
  credential: number | null;
  created?: number;
  username: string;
  login?: string;
  email: string;
  enabled: boolean | null;
  plan?: string;
  expires?: number;
};
type Entry = {
  time: number;
  kind: string;
  reference: string;
  amount: number | null;
  status: string;
};
export type Detail = Row & {
  id: number;
  loginEmail?: string;
  identified?: boolean;
  sessions: number;
  failures: number;
  created: number;
  total: number;
  used: number;
  wallet?: { paid: number; bonus: number };
  legacy?: number;
  payments?: Entry[];
  points?: Entry[];
  redemptions?: Entry[];
  orders?: Entry[];
  audit?: Entry[];
};
export type Apps = {
  linked: boolean;
  username?: string;
  canManage?: boolean;
  tier?: string;
  until?: number;
  legacy?: number;
  ban?: boolean;
  device?: { system: string; kind: string; browser: string; loggedAt: number };
  music?: { linked: boolean; plan?: string; active: boolean } | null;
  cutout?: { tier: string; active: boolean; expiresAt: number };
};
type Props = {
  users: UserRecord[];
  orders: OrderRecord[];
  cards: GiftCardRecord[];
  token: string;
  onRefresh: () => Promise<void>;
};
const labels = {
  disable: "停用主站账号",
  enable: "恢复主站账号",
  revoke: "撤销主站登录",
  "vpn.extend": "专线延长 30 天",
  "points.adjust": "调整积分",
  "moji.cancel": "取消墨页会员",
};

function Badge({ row }: { row: Row }) {
  return (
    <span
      className={
        "inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs " +
        (row.enabled === null
          ? "bg-amber-400/10 text-amber-200"
          : row.enabled
            ? "bg-emerald-400/10 text-[#93dfc0]"
            : "bg-rose-400/10 text-rose-300")
      }
    >
      <span className="size-1.5 rounded-full bg-current" />
      {row.enabled === null ? "待关联" : row.enabled ? "正常" : "已停用"}
    </span>
  );
}

const PaymentPreview = lazy(() =>
  import("./PaymentPreview").catch(() => ({
    default: () => <p role="status">概览暂时无法加载，订单列表仍可使用。</p>,
  })),
);
export type LedgerRow = {
  id: number;
  user: number | null;
  time: number;
  kind: string;
  reference: string | null;
  delta: number | null;
  balance: number | null;
  amount: number | null;
  status: string;
};
const ledgerLabels: Record<string, string> = {
  points: "积分流水",
  payments: "积分充值",
  audit: "钱包审计",
  "payment.alipay": "支付宝充值",
  "payment.wechat": "微信充值",
  "payment.afdian": "爱发电充值",
  "wallet.buy": "钱包购买",
  in: "入账",
  out: "扣款",
};
export function WalletHistory({
  token,
  users,
  tab,
}: Pick<Props, "token" | "users"> & { tab: "payments" | "points" | "audit" }) {
  const [preview, togglePreview] = useState(
    () =>
      tab === "payments" &&
      new URLSearchParams(location.hash.split("?")[1]).get("preview") === "1",
  );
  const channels = ["afdian", "wechat", "alipay"];
  const channel =
    tab === "payments"
      ? new URLSearchParams(location.hash.split("?")[1]).get("channel") || ""
      : "";
  const [filters, apply] = useState({
    user: "",
    q: channels.includes(channel) ? human(channel) : "",
    status: "",
  });
  const [pages, move] = useState<number[]>([]);
  const [result, set] = useState<{
    items: LedgerRow[];
    more: boolean;
  } | null>();
  const before = pages.at(-1) ?? 0;
  useEffect(() => {
    const controller = new AbortController();
    set(undefined);
    const args = new URLSearchParams({
      ...filters,
      q:
        tab === "points"
          ? filters.q
          : (channels.find(
              (c) =>
                human(c) === filters.q ||
                c === filters.q.toLowerCase() ||
                (c === "wechat" && filters.q === "微信"),
            ) ?? filters.q),
      user: filters.user || "0",
      tab,
      before: String(before),
    });
    void request<{ items: LedgerRow[]; more: boolean }>(
      base + "/ledger?" + args,
      { signal: controller.signal },
      token,
    )
      .then((data) => {
        if (!controller.signal.aborted) set(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) set(null);
      });
    return () => controller.abort();
  }, [tab, filters, before, token]);
  return (
    <section className={box}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto font-semibold">{ledgerLabels[tab]}</h2>
        {tab==="payments" && <a href="#/admin/labs" className={button}>灰度测试中心</a>}
        {tab === "payments" && (
          <button
            className={preview ? primary : button}
            aria-pressed={preview}
            onClick={() => {
              const url = new URL(location.href);
              const query = new URLSearchParams(location.hash.split("?")[1]);
              if (preview) query.delete("preview");
              else query.set("preview", "1");
              url.hash = "/admin/payments" + (query.size ? "?" + query : "");
              history.replaceState(history.state, "", url);
              togglePreview(!preview);
            }}
          >
            {preview ? "切回旧版" : "试用新版概览"}
          </button>
        )}
        {(["payments", "points", "audit"] as const)
          .filter((t) => t !== tab)
          .map((t) => (
            <a
              key={t}
              href={"#/admin/" + (t === "audit" ? "wallet-audit" : t)}
              className={button}
            >
              {ledgerLabels[t]}
            </a>
          ))}
      </div>
      {tab !== "points" && (
        <div className="mt-4 flex flex-wrap gap-2">
          {["", ...channels].map((c) => (
            <button
              type="button"
              key={c}
              className={filters.q === human(c) ? primary : button}
              aria-pressed={filters.q === human(c)}
              onClick={() => {
                move([]);
                apply({ ...filters, q: human(c) });
              }}
            >
              {c ? human(c) : "全部渠道"}
            </button>
          ))}
        </div>
      )}
      <form
        key={tab + filters.q + filters.status}
        className="my-4 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          move([]);
          apply({
            user: String(fd.get("user") || ""),
            q:
              String(fd.get("q") || "").trim() ||
              (tab !== "points" && channels.some((c) => human(c) === filters.q)
                ? filters.q
                : ""),
            status: String(fd.get("status") || ""),
          });
        }}
      >
        <input
          className={field + " w-32"}
          aria-label="用户编号"
          name="user"
          defaultValue={filters.user}
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder="用户编号"
        />
        <input
          className={field + " flex-1 basis-48"}
          name="q"
          defaultValue={
            tab !== "points" && channels.some((c) => human(c) === filters.q)
              ? ""
              : filters.q
          }
          aria-label="流水关键词"
          placeholder={
            tab === "points" ? "关联单号或变动原因" : "关联单号或支付渠道"
          }
        />
        {tab !== "audit" && (
          <select
            className={field}
            name="status"
            aria-label="流水类型"
            defaultValue={filters.status}
          >
            <option value="">全部</option>
            {(tab === "points"
              ? ["in", "out"]
              : [
                  "paid",
                  "pending",
                  "refunded",
                  "cancelled",
                  "expired",
                  "failed",
                  "closed",
                ]
            ).map((s) => (
              <option key={s} value={s}>
                {ledgerLabels[s] || human(s)}
              </option>
            ))}
          </select>
        )}
        <button className={primary}>查询流水</button>
        <button
          type="reset"
          className={button}
          onClick={(e) => {
            e.preventDefault();
            const form = e.currentTarget.form!;
            for (const el of Array.from(form.elements))
              if (
                el instanceof HTMLInputElement ||
                el instanceof HTMLSelectElement
              )
                el.value = "";
            move([]);
            apply({ user: "", q: "", status: "" });
          }}
        >
          重置
        </button>
      </form>
      <p className={note}>
        {tab === "audit"
          ? "记录钱包支付与购买事件。未关联的事件仅在全部账号中显示。"
          : tab === "payments"
            ? "已支付按付款时间显示，其余按下单时间显示。待支付积分未计入余额。"
            : "按入账顺序倒序显示，余额为该笔变动后的积分。"}
      </p>
      {preview && result && (
        <Suspense fallback={<p role="status">正在加载新版概览…</p>}>
          <PaymentPreview
            items={result.items}
            paidOnly={filters.status === "paid"}
            onFilter={() => {
              move([]);
              apply({
                ...filters,
                status: filters.status === "paid" ? "" : "paid",
              });
            }}
          />
        </Suspense>
      )}
      <div aria-live="polite">
        {result === null ? (
          <p className="py-4">读取失败，请重新查询。</p>
        ) : !result ? (
          <p className="py-4">正在查询流水…</p>
        ) : !result.items.length ? (
          <p className="py-4">没有符合条件的记录</p>
        ) : (
          result.items.map((r) => {
            const u = users.find((v) => v.id === r.user);
            return (
              <div
                key={r.id}
                className="flex flex-wrap justify-between gap-2 border-b border-white/10 py-3 text-sm [overflow-wrap:anywhere]"
              >
                <div className="min-w-0">
                  <strong>{ledgerLabels[r.kind] || human(r.kind)}</strong> ·{" "}
                  {r.user ? "#" + r.user : "未关联账号"} {u && displayName(u)}
                  <div className={note}>
                    {date(r.time)} · 流水 #{r.id}
                  </div>
                  {r.reference && <div className={note}>{r.reference}</div>}
                </div>
                <div className="text-right tabular-nums">
                  {r.amount != null && (
                    <strong>
                      ¥{r.amount.toFixed(2)} · {human(r.status)}
                    </strong>
                  )}
                  {r.delta != null && (
                    <div
                      className={
                        tab === "payments" && r.status !== "paid"
                          ? note
                          : r.delta > 0
                            ? "text-emerald-300"
                            : "text-orange-200"
                      }
                    >
                      {tab === "payments" && r.status !== "paid"
                        ? "订单积分 "
                        : r.delta > 0
                          ? "+"
                          : ""}
                      {r.delta} 积分
                    </div>
                  )}
                  {r.balance != null && (
                    <div className={note}>余额 {r.balance}</div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
      {(pages.length > 0 || result?.more) && (
        <div className="mt-4 flex items-center justify-between">
          <button
            className={button}
            disabled={!before}
            onClick={() => move(pages.slice(0, -1))}
          >
            上一页
          </button>
          第 {pages.length + 1} 页
          <button
            className={button}
            disabled={!result?.more}
            onClick={() =>
              result?.more &&
              move([...pages, result.items[result.items.length - 1].id])
            }
          >
            下一页
          </button>
        </div>
      )}
    </section>
  );
}

function Records({ data }: { data: Detail }) {
  const groups = [
    ["payments", "钱包订单", "¥"],
    ["points", "积分流水", "积分"],
    ["redemptions", "会员兑换", "积分"],
    ["orders", "VPN 订单", "¥"],
    ["audit", "管理记录", ""],
  ] as const;
  const [tab, setTab] = useState<(typeof groups)[number]>(groups[0]);
  const entries = data[tab[0]];
  return (
    <section className={box}>
      <div className="flex flex-wrap gap-1">
        {groups.map((t) => (
          <button
            type="button"
            aria-pressed={tab[0] === t[0]}
            key={t[0]}
            className={tab[0] === t[0] ? primary : button}
            onClick={() => setTab(t)}
          >
            {t[1]}
          </button>
        ))}
      </div>
      <p className={note + " mt-3"}>
        最近 25 条{tab[0] === "redemptions" ? " · 兑换记录不代表已经激活" : ""}
      </p>
      {!entries?.length ? (
        <p className="py-5 text-center text-sm">
          {entries ? "暂无记录" : "数据源未接入"}
        </p>
      ) : (
        entries.map((r, i) => (
          <div
            key={i}
            className="mt-3 flex flex-wrap justify-between gap-2 border-t border-white/10 pt-3 text-sm"
          >
            <div className="min-w-0">
              <strong>{human(r.kind)}</strong>
              <p className={note}>
                {date(r.time)} · {r.reference}
              </p>
            </div>
            <div className="text-right">
              {r.amount !== null && (
                <strong>
                  {tab[2] === "¥"
                    ? "¥" + r.amount.toFixed(2)
                    : r.amount + " 积分"}
                </strong>
              )}
              <p>{human(r.status)}</p>
            </div>
          </div>
        ))
      )}
    </section>
  );
}

function Account({
  id,
  orders,
  cards,
  token,
  onRefresh,
  back,
  changed,
}: Props & { id: number; back: () => void; changed: () => void }) {
  const [data, setData] = useState<Detail>();
  const [apps, setApps] = useState<Apps>();
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const [revision, refresh] = useState(0);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [points, setPoints] = useState("");
  const [choice, choose] = useState<{ kind: string; title: string }>();
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setError("");
    setData(undefined);
    setApps(undefined);
    setOffline(false);
    choose(undefined);
    void request<Detail>(base + "/" + id, { signal }, token)
      .then((d) => {
        if (!signal.aborted) setData(d);
      })
      .catch((e) => {
        if (!signal.aborted) setError(e.message);
      });
    void request<Apps>(base + "/" + id + "/apps", { signal }, token)
      .then((d) => {
        if (!signal.aborted) setApps(d);
      })
      .catch(() => {
        if (!signal.aborted) setOffline(true);
      });
    return () => controller.abort();
  }, [id, token, revision]);
  async function confirm() {
    if (!choice || !data || busy || reason.trim().length < 2) return;
    const delta = Math.trunc(Number(points));
    if (choice.kind === "points.adjust" && (!Number.isFinite(delta) || delta === 0)) {
      toast.error("请填写非零的积分数（正数增加，负数扣减）");
      return;
    }
    setBusy(true);
    try {
      await request(
        base + "/" + id + "/action",
        {
          method: "POST",
          body: JSON.stringify({
            kind: choice.kind,
            reason: reason.trim(),
            expected: data.enabled,
            until: choice.kind === "vpn.extend" ? data.expires : apps?.until,
            previous: apps?.tier,
            points: choice.kind === "points.adjust" ? delta : undefined,
          }),
        },
        token,
      );
      toast.success(choice.title + "已完成");
      changed();
      void onRefresh().catch(() => toast.warning("请刷新后台数据"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "未能确认结果，请刷新核对");
    } finally {
      setBusy(false);
      choose(undefined);
      setReason("");
      setPoints("");
      refresh((n) => n + 1);
    }
  }
  function action(kind: string, title: string) {
    return (
      <button
        type="button"
        disabled={busy}
        key={kind}
        className={button}
        onClick={() => {
          setReason("");
          setPoints("");
          choose({ kind, title });
        }}
      >
        {title}
      </button>
    );
  }
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);
  const walletFirst =
    new URLSearchParams(location.hash.split("?")[1]).get("view") === "wallet";
  const device = apps?.device;
  return (
    <div className="space-y-4 [overflow-wrap:anywhere]">
      <div className="flex justify-between">
        <button className={button} disabled={busy} onClick={back}>
          <ArrowLeft className="mr-2 inline h-4 w-4" />
          返回账号列表
        </button>
        <button
          className={button}
          disabled={busy}
          onClick={() => refresh((n) => n + 1)}
        >
          刷新详情
        </button>
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p role="status">正在读取账号…</p>
      ) : (
        <>
          {walletFirst && (
            <div className="space-y-3">
              <h2 className="text-xl font-semibold">
                钱包流水 · {displayName(data)} #{id}
              </h2>
              <Records data={data} />
            </div>
          )}
          <section className={box}>
            <p className={note}>
              账号 #{id} · <Badge row={data} /> · 创建于 {date(data.created)}
            </p>
            <div className="my-3 flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-semibold">{displayName(data)}</h2>
              {data.identified && (
                <span className="rounded-lg bg-sky-300/10 px-2 py-1 text-xs text-sky-200">
                  已关联统一身份
                </span>
              )}
              {data.points?.some((p) => p.kind.includes("积分迁移")) && (
                <span className="rounded-lg bg-violet-300/10 px-2 py-1 text-xs text-violet-200">
                  有积分迁移记录
                </span>
              )}
            </div>
            <p className={note}>
              {generated(data.username) ? "系统生成编号" : "主站用户名"} ·{" "}
              {data.username}
            </p>
            <p className={note}>
              登录名 {data.login || "未设置"} ·{" "}
              {data.loginEmail || data.email || "未绑定邮箱"}
            </p>
            {data.loginEmail &&
              data.email &&
              data.loginEmail !== data.email && (
                <p className="text-amber-200">订阅资料邮箱 {data.email}</p>
              )}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["实付积分", data.wallet?.paid],
                ["赠送积分", data.wallet?.bonus],
                ["主站有效会话", data.sessions],
                ["15 分钟内登录失败", data.failures],
              ].map(([name, n]) => (
                <div key={name} className="rounded-xl bg-black/20 p-3">
                  <p className={note}>{name}</p>
                  <strong className="text-xl tabular-nums">{n ?? "—"}</strong>
                </div>
              ))}
            </div>
            <p className={note + " mt-3"}>
              原会员积分 {data.legacy ?? "—"} · 墨页旧积分 {apps?.legacy ?? "—"}
            </p>
            <p className={note}>
              社区最近登录设备 ·{" "}
              {device
                ? [
                    device.kind,
                    device.system,
                    device.browser,
                    date(device.loggedAt),
                  ].join(" / ")
                : "暂无可用记录"}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {data.enabled
                ? action("disable", labels.disable)
                : action("enable", labels.enable)}
              {data.sessions > 0 && action("revoke", labels.revoke)}
              {action("points.adjust", labels["points.adjust"])}
              <a
                className={button}
                href="/account/?from=password"
                onClick={(e) => {
                  e.preventDefault();
                  void navigator.clipboard
                    .writeText("https://lilyco42.top/account/?from=password")
                    .then(() => toast.success("已复制找回密码地址"))
                    .catch(() => toast.error("请复制链接地址"));
                }}
              >
                复制找回密码地址
              </a>
            </div>
            <p className={note + " mt-2"}>
              停用会关闭主站登录、钱包访问与
              VPN，保留余额和历史记录。子站已有会话由各站管理。
            </p>
          </section>
          <Purchases data={data} orders={orders} cards={cards} />
          <section className={box + " space-y-4"}>
            <h3 className="font-semibold">应用权益</h3>
            <div>
              <p>
                VPN · {data.plan} · {date(data.expires)} 到期
              </p>
              <p className={note}>
                已使用 {gb(data.used)} / {gb(data.total)} GB
              </p>
              {data.enabled &&
                data.total > 0 &&
                !!data.expires &&
                action("vpn.extend", labels["vpn.extend"])}
            </div>
            {offline ? (
              <p role="alert" className="text-amber-200">
                暂时无法读取子站权益，请刷新详情重试。
              </p>
            ) : !apps ? (
              <p role="status">正在核对各应用权益…</p>
            ) : (
              <>
                <div className="border-t border-white/10 pt-3">
                  <p>
                    墨页 ·{" "}
                    {apps.linked
                      ? apps.username + " · " + apps.tier?.toUpperCase()
                      : "未关联社区账号"}
                  </p>
                  {apps.linked && (
                    <p className={note}>
                      会员到期 {date((apps.until || 0) / 1000)} · 社区状态{" "}
                      {apps.ban == null ? "未知" : apps.ban ? "已封禁" : "正常"}
                    </p>
                  )}
                  {data.enabled && apps.canManage && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {["go", "plus", "pro"].map((t) =>
                        action(
                          "moji." + t,
                          (apps.tier === "free"
                            ? "开通 "
                            : apps.tier === t
                              ? "续期 "
                              : "切换至 ") +
                            t.toUpperCase() +
                            (apps.tier === "free" || apps.tier === t
                              ? " 30 天"
                              : "（保留到期日）"),
                        ),
                      )}
                      {apps.tier !== "free" &&
                        action("moji.cancel", labels["moji.cancel"])}
                    </div>
                  )}
                </div>
                <p className="border-t border-white/10 pt-3">
                  音乐 ·{" "}
                  {apps.music === null
                    ? "查询暂不可用"
                    : !apps.music?.linked
                      ? "未关联音乐会员"
                      : (apps.music.plan || "已关联") +
                        (apps.music.active ? " · 有效" : " · 未生效")}
                </p>
                <p className="border-t border-white/10 pt-3">
                  抠图 ·{" "}
                  {apps.cutout
                    ? apps.cutout.active
                      ? apps.cutout.tier + " · " + date(apps.cutout.expiresAt)
                      : "无有效付费权益"
                    : apps.linked
                      ? "暂无可用记录"
                      : "未关联社区账号"}
                </p>
              </>
            )}
          </section>
          {!walletFirst && <Records data={data} />}
          {choice && (
            <dialog
              ref={(el) => {
                if (el && !el.open) el.showModal();
              }}
              onCancel={(e) => {
                e.preventDefault();
                if (!busy) choose(undefined);
              }}
              aria-label="确认账号操作"
              className="m-auto w-[min(92vw,420px)] rounded-2xl bg-[#262626] p-5 text-white backdrop:bg-black/65"
            >
              <h2 className="text-lg font-semibold">{choice.title}</h2>
              <p className="my-3">
                账号 #{id} · {displayName(data)}
              </p>
              <p className={note}>
                {choice.kind.startsWith("moji.")
                  ? "将直接修改墨页会员，不扣积分，不自动退款。"
                  : choice.kind === "disable"
                    ? "账号将无法登录主站，现有主站登录会话将失效。"
                    : "本次操作会写入管理记录。"}
              </p>
              {choice.kind === "points.adjust" && (
                <label className="mt-4 block">
                  积分数（正数增加，负数扣减）
                  <input
                    autoFocus
                    type="number"
                    step={1}
                    className={field + " mt-2 w-full"}
                    value={points}
                    onChange={(e) => setPoints(e.target.value)}
                  />
                </label>
              )}
              <label className="mt-4 block">
                操作原因
                <input
                  autoFocus={choice.kind !== "points.adjust"}
                  className={field + " mt-2 w-full"}
                  value={reason}
                  maxLength={160}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  disabled={busy}
                  className={button}
                  onClick={() => choose(undefined)}
                >
                  取消
                </button>
                <button
                  className={primary}
                  disabled={busy || reason.trim().length < 2}
                  onClick={() => void confirm()}
                >
                  {busy ? "提交中…" : "确认操作"}
                </button>
              </div>
            </dialog>
          )}
        </>
      )}
    </div>
  );
}

export function AdminAccountsPage(props: Props) {
  const [q, setQ] = useState("");
  const [query, setQuery] = useState({ q: "", filter: "", page: 0 });
  const [result, setResult] = useState<{ total: number; items: Row[] }>();
  const [error, setError] = useState("");
  const [id, select] = useState<number | undefined>(() => {
    const n = Number(
      new URLSearchParams(location.hash.split("?")[1]).get("user"),
    );
    return Number.isSafeInteger(n) && n > 0 ? n : undefined;
  });
  const [scope, setScope] = useState("directory");
  const paid = new Map<number, OrderRecord>();
  const paidVpn = new Map<number, OrderRecord>();
  for (const o of props.orders)
    if (o.status === "paid") {
      if (o.created_at > (paid.get(o.user_id)?.created_at ?? -1)) paid.set(o.user_id, o);
      if (o.traffic_gb > 0 && o.created_at > (paidVpn.get(o.user_id)?.created_at ?? -1))
        paidVpn.set(o.user_id, o);
    }
  const since = Date.now() / 1000 - 86400;
  const icons = [UsersRound, UserRoundPlus, Fingerprint, ShoppingBag];
  const groups = [
    { key: "users", label: "主站账号", people: props.users },
    {
      key: "recent",
      label: "近 24 小时新增",
      people: props.users.filter((u) => u.created_at >= since),
    },
    {
      key: "auto",
      label: "系统编号",
      people: props.users.filter((u) => generated(u.username)),
    },
    {
      key: "paid",
      label: "近期套餐买家 · VPN",
      people: props.users
        .filter((u) => paidVpn.has(u.id))
        .sort(
          (a, b) =>
            (paidVpn.get(b.id)?.created_at ?? 0) - (paidVpn.get(a.id)?.created_at ?? 0),
        ),
    },
  ];
  const group = groups.find((g) => g.key === scope);
  const orderFor = (id: number) => (scope === "paid" ? paidVpn.get(id) : paid.get(id));
  const [filters, setFilters] = useState(initial);
  const [revision, recheck] = useState(0);
  const filtering = Object.values(filters).some(Boolean);
  const candidates = (group?.people ?? props.users).filter(
    (u) =>
      (!query.filter || (query.filter === "active" ? u.enabled : !u.enabled)) &&
      (!query.q ||
        String(u.id) === query.q ||
        [u.username, u.email].some((v) =>
          v.toLowerCase().includes(query.q.toLowerCase()),
        )),
  );
  const membership = useMembership(
    candidates,
    props.token,
    filters,
    revision,
    !!id,
  );
  const matches = filtering
    ? candidates.filter((u) => membership.selected.has(u.id))
    : group
      ? candidates
      : undefined;
  const view: { total: number; items: Row[] } | undefined = matches
    ? {
        total: matches.length,
        items: matches
          .slice(query.page * 25, query.page * 25 + 25)
          .map((u) => ({
            id: u.id,
            credential: null,
            username: u.username,
            email: u.email,
            enabled: u.enabled,
            plan: u.plan_name,
            created: u.created_at,
            expires: u.expire_at,
          })),
      }
    : result;
  function switchScope(next: string) {
    if (next === "directory") setFilters(initial);
    setScope(next);
    setQ("");
    setQuery({ q: "", page: 0, filter: "" });
  }
  useEffect(() => {
    setError("");
    if (id || filtering || scope !== "directory") return;
    const controller = new AbortController();
    const { signal } = controller;
    setResult(undefined);
    const params = new URLSearchParams({ ...query, page: String(query.page) });
    void request<{ total: number; items: Row[] }>(
      base + "?" + params,
      { signal },
      props.token,
    )
      .then((data) => {
        if (!signal.aborted) setResult(data);
      })
      .catch((e) => {
        if (!signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [id, query, props.token, scope, filtering]);
  if (id)
    return (
      <Account
        key={id}
        {...props}
        id={id}
        changed={() => {
          recheck((v) => v + 1);
          setQuery({ ...query });
        }}
        back={() => {
          history.replaceState(null, "", "#/admin/accounts");
          select(undefined);
        }}
      />
    );
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {groups.map(({ key, label, people }, i) => {
          const Icon = icons[i];
          return (
            <button
              key={key}
              aria-pressed={key === scope}
              onClick={() => switchScope(scope === key ? "directory" : key)}
              className={
                "rounded-2xl border p-4 text-left transition-colors " +
                (scope === key
                  ? "border-[#93dfc0] bg-[#203932]"
                  : "border-white/10 bg-[#222629] hover:border-[#93dfc0]/60")
              }
            >
              <span className="flex items-center justify-between gap-1 text-sm text-[#c5cecf]">
                {label}
                <Icon aria-hidden size={17} className="shrink-0 opacity-75" />
              </span>
              <span
                className={
                  "mt-1 block text-3xl font-semibold tabular-nums " +
                  [
                    "text-white",
                    "text-emerald-300",
                    "text-sky-300",
                    "text-amber-200",
                  ][i]
                }
              >
                {people.length}
              </span>
            </button>
          );
        })}
      </div>
      <section className={box}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">
            {group?.label ?? "账号目录"}{" "}
            <span className={note}>
              {!view?.total && (membership.pending || membership.failed)
                ? "—"
                : (view?.total ?? "—")}
            </span>
          </h2>
          <button
            className={button}
            aria-label="刷新账号"
            onClick={() => {
              setQuery({ ...query });
              recheck((v) => v + 1);
              void props.onRefresh();
            }}
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
        <form
          className="my-4 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery({ ...query, q: q.trim(), page: 0 });
          }}
        >
          <input
            className={field + " w-full sm:w-auto sm:flex-1"}
            aria-label="搜索账号"
            placeholder={
              group ? "主站用户名、邮箱或编号" : "用户名、登录名、邮箱或编号"
            }
            maxLength={254}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select
            aria-label="账号状态"
            className={field + " flex-1 sm:flex-none"}
            value={query.filter}
            onChange={(e) =>
              setQuery({ q: q.trim(), filter: e.target.value, page: 0 })
            }
          >
            <option value="">全部状态</option>
            <option value="active">正常</option>
            <option value="disabled">已停用</option>
            {!group && <option value="unlinked">待关联</option>}
          </select>
          <button className={primary}>
            <Search className="mr-1 inline h-4 w-4" />
            搜索
          </button>
        </form>
        <MembershipFilter
          value={filters}
          result={membership}
          change={(next) => {
            setFilters(next);
            if (scope === "directory" && Object.values(next).some(Boolean))
              setScope("users");
            setQuery({
              q: q.trim(),
              page: 0,
              filter: query.filter === "unlinked" ? "" : query.filter,
            });
          }}
        />
        <p className={note}>
          {group && (
            <button
              className="mr-3 min-h-9 text-[#93dfc0]"
              onClick={() => switchScope("directory")}
            >
              返回完整目录
            </button>
          )}
          {scope === "paid"
            ? "按最近 50 笔 VPN 订单中的已支付买家去重。"
            : scope === "auto"
              ? "邮箱登录或用户名冲突时可能自动生成 user_ 编号，编号本身不能判断异常。"
              : group
                ? "仅统计主站账号，不含待关联的历史登录名。"
                : "目录含历史登录名，待关联记录不计入主站账号。系统编号可由邮箱登录或用户名冲突产生。"}
        </p>
        {error && !group ? (
          <p role="alert">{error}</p>
        ) : !view ? (
          <p role="status">正在查询…</p>
        ) : (
          <>
            {!view.items.length &&
              !membership.failed &&
              !membership.pending && (
                <p className="py-6 text-center">没有找到账号</p>
              )}
            {view.items.map((row) => (
              <button
                type="button"
                key={row.id ?? "c" + row.credential}
                disabled={!row.id}
                onClick={() => select(row.id ?? undefined)}
                className="flex w-full items-center justify-between gap-3 border-b border-white/10 py-4 text-left text-sm transition-colors enabled:hover:bg-white/5"
              >
                <span
                  aria-hidden
                  className={
                    "hidden size-10 shrink-0 items-center justify-center rounded-xl font-semibold md:flex " +
                    (row.id
                      ? "bg-[#303e40] text-[#b0e5d9]"
                      : "bg-white/5 text-neutral-400")
                  }
                >
                  {row.id ? (
                    Array.from(displayName(row))[0]?.toUpperCase()
                  ) : (
                    <UserRound size={18} />
                  )}
                </span>
                <div className="grid min-w-0 flex-1 gap-2 [overflow-wrap:anywhere] md:grid-cols-[1.4fr_1fr_1fr] md:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <strong>{displayName(row)}</strong>
                      <span className="text-xs text-neutral-400">
                        {row.id ? "#" + row.id : "历史登录名"}
                      </span>
                      {generated(row.username) && (
                        <span className="rounded-md bg-sky-300/10 px-2 py-1 text-xs text-sky-200">
                          系统编号
                        </span>
                      )}
                    </div>
                    <p className={note + " mt-1"}>
                      {displayName(row) === row.email
                        ? "邮箱作为显示名"
                        : row.email || "未绑定邮箱"}
                    </p>
                  </div>
                  <div>
                    {row.id && orderFor(row.id) ? (
                      <>
                        <span className="font-medium text-[#a0e7ce]">
                          已购 · {orderFor(row.id)?.plan_name}
                        </span>
                        {(orderFor(row.id)?.traffic_gb ?? 0) > 0 && (
                          <p className={note}>
                            VPN · {orderFor(row.id)?.traffic_gb} GB ·{" "}
                            {orderFor(row.id)?.duration_days} 天
                          </p>
                        )}
                        <p className={note}>
                          下单于 {date(orderFor(row.id)?.created_at)}
                        </p>
                      </>
                    ) : (
                      <span className={note}>
                        {row.id
                          ? "VPN · " + (row.plan || "未设置")
                          : "等待本人关联"}
                      </span>
                    )}
                    {row.id && (
                      <MembershipTags id={row.id} result={membership} />
                    )}
                  </div>
                  <div className="text-xs leading-5 text-neutral-400">
                    创建于 {date(row.created)}
                    {row.expires && row.expires > 0 ? (
                      <p>VPN 到期 {date(row.expires)}</p>
                    ) : null}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Badge row={row} />
                  {row.id && <ChevronRight className="h-4 w-4" />}
                </div>
              </button>
            ))}
            {view.total > 25 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <button
                  className={button}
                  disabled={!query.page}
                  onClick={() => setQuery({ ...query, page: query.page - 1 })}
                >
                  上一页
                </button>
                <span className={note}>
                  {query.page + 1} / {Math.max(1, Math.ceil(view.total / 25))}
                </span>
                <button
                  className={button}
                  disabled={(query.page + 1) * 25 >= view.total}
                  onClick={() => setQuery({ ...query, page: query.page + 1 })}
                >
                  下一页
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
