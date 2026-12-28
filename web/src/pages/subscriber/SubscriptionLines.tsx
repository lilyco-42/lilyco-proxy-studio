import { navigation } from "../../lib/navigation";
import { useState, useEffect, useMemo } from "react";
import { Copy, RefreshCw, Zap, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import {
  copyText,
  formatBytes,
  formatDate,
  request,
  proxyApi,
  type SubscriptionLine,
} from "../../api";
import {
  probeEntry,
  subscriptionOrigins,
  subscriptionLinks,
  subscriptionForFormat,
  subscriptionImportUrl,
} from "../../lib/subscription";

export function lineStatus(s: SubscriptionLine) {
  if (!s.enabled) return "已停用";
  if (s.paused) return "已暂停";
  if (!s.expires) return "尚未开通";
  if (s.expires <= Date.now() / 1000) return "已到期";
  if (s.total > 0 && s.used >= s.total) return "流量已耗尽";
  return "运行中";
}
const tips = {
  已停用: "请联系管理员核实停用原因。",
  已暂停: "恢复后即可重新导入，暂停不会延长有效期。",
  尚未开通: "此订阅没有生效的套餐，请选择其他有效订阅或新购套餐。",
  已到期: "有效期已结束，请续费或新购套餐。",
  流量已耗尽: "本期流量已用完，请更换订阅或新购套餐。",
};
const actionClass =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--lyco-sys-outline-variant)] px-3 text-sm text-[var(--lyco-sys-on-surface)] hover:bg-[var(--lyco-sys-hover)] disabled:opacity-50";
type Health = number | "检测中" | "不可用" | "超时";

const entryLabels = ["主入口", "西雅图", "香港"];
const pending = (): Health[] => subscriptionOrigins.map(() => "检测中");

function useEntries() {
  const [round, retry] = useState(0);
  const [health, set] = useState<Health[]>(pending);
  useEffect(() => {
    let active = true;
    set(pending());
    const controllers = subscriptionOrigins.map((origin, i) => {
      const c = new AbortController();
      const timer = setTimeout(() => c.abort(), 5500);
      function update(value: Health) {
        if (active) set((old) => old.map((v, j) => (i === j ? value : v)));
      }
      void probeEntry(origin, c.signal)
        .then(update, () => update(c.signal.aborted ? "超时" : "不可用"))
        .finally(() => clearTimeout(timer));
      return c;
    });
    return () => {
      active = false;
      controllers.forEach((c) => c.abort());
    };
  }, [round]);
  return { health, retry: () => retry((n) => n + 1) };
}

function Actions({
  line,
  health,
}: {
  line: SubscriptionLine;
  health: Health[];
}) {
  const [manual, show] = useState<number | null>(null);
  const [preferred, choose] = useState<number | null>(null);
  const links = subscriptionLinks(line.path);
  const primary = links[0];
  navigation.useCommand(useMemo(() => line.main && primary ? {
    id: "subscription.copy",
    label: "复制主订阅链接",
    icon: Copy,
    keywords: ["复制订阅链接", "copy", "fuzhi"],
    requiresAuth: true,
    run: () => { void copyText(primary, "主订阅链接").then(ok => show(ok ? null : 0)); },
  } : null, [line.main, primary]));
  if (!links.length) return <p>链接缺失，请刷新页面。</p>;
  const fastest = health.reduce<number>((best, value, i) => {
    const prior = health[best];
    return typeof value === "number" &&
      (typeof prior !== "number" || value < prior)
      ? i
      : best;
  }, 0);
  const index = preferred ?? fastest;
  const backup =
    typeof health[2] === "number" &&
    (typeof health[1] !== "number" || health[2] <= health[1])
      ? 2
      : 1;
  const deepLink = subscriptionImportUrl(
    subscriptionForFormat(links[index], "clash"),
    "verge",
  );
  return (
    <div className="mt-4 space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {["主", "备用"].map((label, i) => (
          <button
            key={label}
            className={actionClass}
            onClick={async () =>
              show(
                (await copyText(links[i ? backup : 0], label + "订阅链接"))
                  ? null
                  : i
                    ? backup
                    : 0,
              )
            }
          >
            <Copy size={14} />
            复制{label}链接
          </button>
        ))}
      </div>
      {manual !== null && (
        <input
          aria-label="手动复制订阅链接"
          className="w-full rounded-lg border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-control)] p-3 text-sm text-[var(--lyco-sys-on-surface)]"
          readOnly
          value={links[manual]}
          onFocus={(e) => e.target.select()}
        />
      )}
      <div className="flex flex-wrap gap-2">
        <select
          aria-label="导入入口"
          value={preferred ?? "auto"}
          className="min-h-11 rounded-xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-control)] px-2 text-sm text-[var(--lyco-sys-on-surface)]"
          onChange={(e) =>
            choose(e.target.value === "auto" ? null : Number(e.target.value))
          }
        >
          <option value="auto">自动 · {entryLabels[index]}</option>
          <option value="0">主入口</option>
          <option value="1">西雅图</option>
          <option value="2">香港</option>
        </select>
        <a
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--lyco-sys-primary)] px-3 text-sm font-semibold text-[var(--lyco-sys-on-primary)] hover:bg-[var(--lyco-sys-primary-hover)]"
          href={deepLink}
          rel="noreferrer"
        >
          <Zap size={16} />
          导入 Clash Verge
        </a>
      </div>
    </div>
  );
}

type Props = {
  lines: SubscriptionLine[];
  token: string;
  refresh: () => Promise<void>;
};
export function SubscriptionLines({ lines, token, refresh }: Props) {
  const { health, retry } = useEntries();
  const [busy, setBusy] = useState(false);
  async function change(
    line: SubscriptionLine,
    action: "rename" | "reset" | "pause" | "resume",
  ) {
    if (busy) return;
    const label =
      action === "rename"
        ? window.prompt("订阅名称（最多 32 字，留空恢复默认）", line.label)
        : undefined;
    if (label === null) return;
    if (
      action === "reset" &&
      !window.confirm(
        line.main
          ? "重置主订阅会撤销旧链接、历史别名和其他登录会话。所有使用主订阅的设备都需重新导入，独立订阅不变。确认重置？"
          : "重置后，这份订阅的主、备用链接立即失效，节点同步后旧设备凭证失效。所有使用它的设备都需重新导入。确认重置？",
      )
    )
      return;
    if (
      action === "pause" &&
      !window.confirm("节点同步后设备将停止联网，到期时间不变。确认暂停？")
    )
      return;
    setBusy(true);
    try {
      if (line.main) await proxyApi.resetMySecurity(token);
      else
        await request("/api/v1/me/subscriptions/change", {
          method: "POST",
          body: JSON.stringify({
            id: line.id,
            sub_token: token,
            action,
            label,
          }),
        });
      await refresh();
      toast.success(
        action === "reset" ? "已重置，请在设备上重新导入" : "订阅已更新",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "更新失败，请刷新重试");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">我的订阅 · {lines.length} 份</h2>
        <a
          href="#/vpn/plans"
          className="text-sm text-[var(--lyco-sys-link)] hover:underline"
        >
          ＋ 新购订阅
        </a>
      </div>
      <div className="rounded-2xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container-low)] px-4 py-3 text-[var(--lyco-sys-on-surface)]">
        <div
          className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm"
          aria-live="polite"
        >
          {health.map((h, i) => (
            <span key={i}>
              {entryLabels[i]}{" "}
              <span
                className={
                  typeof h === "number" ? "text-[var(--lyco-sys-success)]" : "text-[var(--lyco-sys-warning)]"
                }
              >
                {typeof h === "number" ? "可用 · " + h + " ms" : h}
              </span>
            </span>
          ))}
          <button
            className="ml-auto inline-flex min-h-10 items-center gap-1.5 text-xs"
            onClick={retry}
          >
            <RefreshCw size={14} />
            重新检测
          </button>
        </div>
        <p className="text-xs leading-5 text-[var(--lyco-sys-on-surface-variant)]">
          {health.every((h) => h !== "检测中" && typeof h !== "number")
            ? "浏览器未连通所有入口，请切换网络后重试。"
            : "检测结果来自当前浏览器。客户端导入失败时，请切换入口或手动复制。"}
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {lines.map((s, i) => {
          const status = lineStatus(s);
          const name =
            s.label ||
            (s.main ? "主订阅" : "独立订阅 " + (i + (lines[0].main ? 0 : 1)));
          return (
            <article
              key={s.id}
              className="min-w-0 rounded-2xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-elevated)] p-5 text-[var(--lyco-sys-on-surface)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="break-all font-semibold">
                  {name}{" "}
                  <span className="text-sm font-normal text-[var(--lyco-sys-on-surface-variant)]">
                    · {s.plan}
                  </span>
                </h3>
                <span
                  className={
                    status === "运行中"
                      ? "text-xs text-[var(--lyco-sys-success)]"
                      : "text-xs text-[var(--lyco-sys-warning)]"
                  }
                >
                  {status}
                </span>
              </div>
              <p className="mt-2 text-xs text-[var(--lyco-sys-on-surface-variant)]">
                {s.expires > 0 && formatDate(s.expires) + " 到期"}
                {s.order_suffix && " · 订单尾号 " + s.order_suffix}
              </p>
              {s.expires > 0 && (
                <div className="mt-4 space-y-2 text-sm tabular-nums">
                  <div className="flex flex-wrap justify-between gap-1">
                    <span>
                      {s.total > 0
                        ? "剩余 " + formatBytes(Math.max(0, s.total - s.used))
                        : "不限流量"}
                    </span>
                    <span className="text-[var(--lyco-sys-on-surface-variant)]">
                      已用 {formatBytes(s.used)}
                      {s.total > 0 && " / " + formatBytes(s.total)}
                    </span>
                  </div>
                  {s.total > 0 && (
                    <div className="h-1.5 overflow-hidden rounded-full bg-[var(--lyco-sys-surface-container-high)]">
                      <div
                        className="h-full bg-[var(--lyco-sys-accent)]"
                        style={{
                          width: Math.min(100, (100 * s.used) / s.total) + "%",
                        }}
                      />
                    </div>
                  )}
                </div>
              )}
              {status === "运行中" ? (
                <Actions key={s.path} line={s} health={health} />
              ) : (
                <p className="mt-4 text-sm text-[var(--lyco-sys-warning)]">{tips[status]}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-x-4 text-xs text-[var(--lyco-sys-on-surface-variant)]">
                {!s.main && (
                  <>
                    <button
                      disabled={busy}
                      className="min-h-10 hover:underline"
                      onClick={() => change(s, "rename")}
                    >
                      重命名
                    </button>
                    <button
                      disabled={busy}
                      className="min-h-10 hover:underline"
                      onClick={() => change(s, s.paused ? "resume" : "pause")}
                    >
                      {s.paused ? "恢复" : "暂停"}
                    </button>
                  </>
                )}
                <button
                  disabled={busy}
                  className="inline-flex min-h-10 items-center gap-1 hover:text-[var(--lyco-sys-error)]"
                  onClick={() => change(s, "reset")}
                >
                  <ShieldAlert size={14} />
                  重置订阅凭证
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <p className="text-xs leading-5 text-[var(--lyco-sys-on-surface-variant)]">
        订阅链接包含设备凭证，主订阅链接还可用于登录。请勿分享完整链接或带有链接的截图。
      </p>
    </section>
  );
}
