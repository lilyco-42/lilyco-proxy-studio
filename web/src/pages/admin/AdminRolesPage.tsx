import { useEffect, useState } from "react";
import { ShieldCheck, Users, KeyRound } from "lucide-react";
import { request } from "../../api";
import type { UserRecord } from "../../types";
import { displayName } from "./AccountPurchases";
import { toast } from "sonner";

type Role = "owner" | "super" | "user";
type Access = { owner: boolean; roles: Record<number, Role> };
const path = "/api/v1/admin/accounts/roles";
const labels = { owner: "站点所有者", super: "超级管理员", user: "普通用户" };
const button =
  "rounded-xl border border-white/15 px-3 py-2 text-sm hover:bg-white/5 disabled:opacity-40";
const primary =
  "rounded-xl bg-[#a0e7ce] px-4 py-2 text-sm font-semibold text-[#12271f] hover:bg-[#c0f4e2] disabled:opacity-40";
export function AdminRolesPage({
  users,
  token,
  refresh,
}: {
  users: UserRecord[];
  token: string;
  refresh: () => unknown;
}) {
  const [data, set] = useState<Access | null>();
  const [version, reload] = useState(0);
  const [q, search] = useState("");
  const [filter, choose] = useState("admins");
  const [page, go] = useState(0);
  const [target, select] = useState<UserRecord>();
  const [busy, lock] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    set(undefined);
    void request<Access>(path, { signal: controller.signal }, token)
      .then((d) => {
        if (!controller.signal.aborted) set(d);
      })
      .catch(() => {
        if (!controller.signal.aborted) set(null);
      });
    return () => controller.abort();
  }, [token, version]);
  if (!data)
    return (
      <p role="status">
        {data === null ? (
          <button className={button} onClick={() => reload(version + 1)}>
            读取权限失败，点击重试
          </button>
        ) : (
          "正在读取权限…"
        )}
      </p>
    );
  const role = (u: UserRecord) => data.roles[u.id] || "user";
  const visible = users.filter(
    (u) =>
      (filter === "all" ||
        (filter === "admins" ? role(u) !== "user" : filter === role(u))) &&
      [u.username, u.email, "#" + u.id].some((v) =>
        v?.toLowerCase().includes(q.trim().toLowerCase()),
      ),
  );
  const grant = target && role(target) === "user";
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        {(
          [
            {
              key: "user",
              icon: Users,
              desc: "使用自己的套餐、钱包和应用，无法进入管理后台。",
            },
            {
              key: "super",
              icon: ShieldCheck,
              desc: "管理用户、订单、节点和套餐，查看流水与审计。不能分配角色。",
            },
            {
              key: "owner",
              icon: KeyRound,
              desc: "拥有全部后台权限，可授予或撤销超级管理员。所有者由服务端配置。",
            },
          ] as const
        ).map(({ key, icon: Icon, desc }) => (
          <section key={key} className="rounded-2xl border p-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <Icon size={18} className="text-indigo-400" />
              {labels[key]}
              <span className="ml-auto tabular-nums">
                {users.filter((u) => role(u) === key).length}
              </span>
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">{desc}</p>
          </section>
        ))}
      </div>
      <section className="rounded-2xl border p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">账号角色</h2>
          <div className="text-sm text-slate-400">
            当前权限 · {data.owner ? "所有者权限" : "超级管理员 · 角色只读"}
          </div>
        </div>
        <div className="my-4 flex flex-wrap gap-2">
          <input
            className="min-w-0 flex-1 basis-52 border px-3"
            type="search"
            name="roleSearch"
            aria-label="搜索授权账号"
            placeholder="用户名、邮箱或编号"
            value={q}
            onChange={(e) => {
              search(e.target.value);
              choose("all");
              go(0);
            }}
          />
          <select
            className="border px-3"
            aria-label="账号角色"
            value={filter}
            onChange={(e) => {
              choose(e.target.value);
              go(0);
            }}
          >
            <option value="admins">管理团队</option>
            <option value="all">全部账号</option>
            {Object.entries(labels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <a className={button} href="#/admin/audit">
            审计日志 ↗
          </a>
        </div>
        {data.owner && (
          <p className="mb-3 text-sm text-slate-400">
            搜索账号即可授权。账号须已启用并完成统一登录。授权或撤销后，目标用户需重新登录。
          </p>
        )}
        {!visible.length && (
          <p className="py-8 text-center text-slate-400">当前筛选下没有账号</p>
        )}
        {visible.slice(page * 25, page * 25 + 25).map((u) => (
          <div
            key={u.id}
            className="flex flex-wrap items-center gap-3 border-t border-white/10 py-4 text-sm"
          >
            <div className="min-w-0 flex-1 basis-48 [overflow-wrap:anywhere]">
              <strong>{displayName(u)}</strong>{" "}
              <span className="text-slate-400">#{u.id}</span>
              <p className="text-slate-400">
                {u.email !== displayName(u) && u.email}{" "}
                {!u.enabled
                  ? "已停用"
                  : !data.roles[u.id]
                    ? "尚未统一登录"
                    : ""}
              </p>
            </div>
            <span
              className={
                role(u) === "user" ? "text-slate-400" : "text-indigo-400"
              }
            >
              {labels[role(u)]}
            </span>
            {data.owner && role(u) !== "owner" && (
              <button
                className={button}
                disabled={
                  !data.roles[u.id] || (!u.enabled && role(u) === "user")
                }
                onClick={() => select(u)}
              >
                {role(u) === "user" ? "设为超级管理员" : "撤销权限"}
              </button>
            )}
          </div>
        ))}
        {visible.length > 25 && (
          <div className="flex items-center justify-between">
            <button
              className={button}
              disabled={!page}
              onClick={() => go(page - 1)}
            >
              上一页
            </button>
            {page + 1} / {Math.ceil(visible.length / 25)}
            <button
              className={button}
              disabled={(page + 1) * 25 >= visible.length}
              onClick={() => go(page + 1)}
            >
              下一页
            </button>
          </div>
        )}
      </section>
      {target && data.owner && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) select(undefined);
          }}
          className="m-auto w-[92vw] max-w-md rounded-2xl border border-white/10 bg-[#252525] p-6 text-white backdrop:bg-black/70"
        >
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const reason = new FormData(e.currentTarget).get("reason");
              lock(true);
              try {
                await request(
                  path,
                  {
                    method: "POST",
                    body: JSON.stringify({ id: target.id, grant, reason }),
                  },
                  token,
                );
                toast.success("角色已更新，已记录审计");
                select(undefined);
                go(0);
                reload(version + 1);
                void refresh();
              } catch (err) {
                toast.error(String(err));
              } finally {
                lock(false);
              }
            }}
          >
            <h2 className="text-lg font-semibold">
              {grant ? "授予超级管理员权限" : "撤销超级管理员权限"}
            </h2>
            <p className="[overflow-wrap:anywhere]">
              {displayName(target)} · #{target.id}
            </p>
            <p className="text-sm text-slate-300">
              {grant
                ? "该账号将可以管理用户、订单、套餐和节点，并查看所有用户的财务流水。"
                : "该账号将失去后台访问权限，保留个人账号和权益。"}
              现有统一登录会话将失效。
            </p>
            <input
              className="w-full border px-3"
              name="reason"
              aria-label="变更原因"
              placeholder="变更原因，写入审计日志"
              minLength={2}
              maxLength={160}
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className={button}
                disabled={busy}
                onClick={() => select(undefined)}
              >
                取消
              </button>
              <button className={primary} disabled={busy}>
                {grant ? "确认授权" : "确认撤销"}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </div>
  );
}
