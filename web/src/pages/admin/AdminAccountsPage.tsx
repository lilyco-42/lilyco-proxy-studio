import { useEffect, useState } from "react";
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
type Detail = Row & {
  id: number;
  loginEmail?: string;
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
type Apps = {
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
type Props = { token: string; onRefresh: () => Promise<void> };
const labels = {
  disable: "停用主站账号",
  enable: "恢复主站账号",
  revoke: "撤销主站登录",
  "vpn.extend": "专线延长 30 天",
  "moji.cancel": "取消墨页会员",
};

function Badge({ row }: { row: Row }) {
  return (
    <span
      className={
        row.enabled === null
          ? "text-amber-200"
          : row.enabled
            ? "text-[#93dfc0]"
            : "text-rose-300"
      }
    >
      {row.enabled === null ? "待关联" : row.enabled ? "正常" : "已停用"}
    </span>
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
            aria-pressed={tab === t}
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
              <strong>{r.kind}</strong>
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
              <p>{r.status}</p>
            </div>
          </div>
        ))
      )}
    </section>
  );
}

function Account({
  id,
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
          choose({ kind, title });
        }}
      >
        {title}
      </button>
    );
  }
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
          <section className={box}>
            <p className={note}>
              账号 #{id} · <Badge row={data} /> · 创建于 {date(data.created)}
            </p>
            <h2 className="my-2 text-2xl font-semibold">{data.username}</h2>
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
          <Records data={data} />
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
                账号 #{id} · {data.username}
              </p>
              <p className={note}>
                {choice.kind.startsWith("moji.")
                  ? "将直接修改墨页会员，不扣积分，不自动退款。"
                  : choice.kind === "disable"
                    ? "账号将无法登录主站，现有主站登录会话将失效。"
                    : "本次操作会写入管理记录。"}
              </p>
              <label className="mt-4 block">
                操作原因
                <input
                  autoFocus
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
  const [id, select] = useState<number>();
  useEffect(() => {
    if (id) return;
    const controller = new AbortController();
    const { signal } = controller;
    setError("");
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
  }, [id, query, props.token]);
  if (id)
    return (
      <Account
        key={id}
        {...props}
        id={id}
        changed={() => setQuery({ ...query })}
        back={() => select(undefined)}
      />
    );
  return (
    <section className={box}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          全部账号 <span className={note}>{result?.total ?? "—"}</span>
        </h2>
        <button
          className={button}
          aria-label="刷新账号"
          onClick={() => setQuery({ ...query })}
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
          placeholder="用户名、邮箱或账号编号"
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
          <option value="unlinked">待关联</option>
        </select>
        <button className={primary}>
          <Search className="mr-1 inline h-4 w-4" />
          搜索
        </button>
      </form>
      <p className={note}>
        待关联的历史登录名需本人验证。相同邮箱的账号不会自动合并。
      </p>
      {error ? (
        <p role="alert">{error}</p>
      ) : !result ? (
        <p role="status">正在查询…</p>
      ) : (
        <>
          {!result.items.length && (
            <p className="py-6 text-center">没有找到账号</p>
          )}
          {result.items.map((row) => (
            <button
              type="button"
              key={row.id ?? "c" + row.credential}
              disabled={!row.id}
              onClick={() => select(row.id ?? undefined)}
              className="flex w-full items-center justify-between gap-3 border-b border-white/10 py-4 text-left text-sm enabled:hover:bg-white/5"
            >
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <strong>{row.username}</strong> ·{" "}
                {row.id ? "#" + row.id : "历史登录名"}
                <p className={note}>
                  {row.email || "未绑定邮箱"}
                  {row.login && row.login !== row.username
                    ? " · " + row.login
                    : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Badge row={row} />
                {row.id && <ChevronRight className="h-4 w-4" />}
              </div>
            </button>
          ))}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button
              className={button}
              disabled={!query.page}
              onClick={() => setQuery({ ...query, page: query.page - 1 })}
            >
              上一页
            </button>
            <span className={note}>
              {query.page + 1} / {Math.max(1, Math.ceil(result.total / 25))}
            </span>
            <button
              className={button}
              disabled={(query.page + 1) * 25 >= result.total}
              onClick={() => setQuery({ ...query, page: query.page + 1 })}
            >
              下一页
            </button>
          </div>
        </>
      )}
    </section>
  );
}
