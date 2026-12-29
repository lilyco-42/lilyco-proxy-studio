import { useEffect, useState } from "react";
import { Copy, Check, MessageSquare, Sparkles } from "lucide-react";
import { API_BASE } from "../api";

// Optional build-time QQ group number; can also be set dynamically at runtime
// by publishing an admin announcement containing `QQ群：123456789` (or `QQ群号：...`).
const ENV_QQ_GROUP = String(import.meta.env.VITE_LILYCO_QQ_GROUP ?? "").trim();
const SUPPORT_EMAIL = "lilyco42ovo@gmail.com";

let cachedGroup: string | null = null;
let pendingFetch: Promise<string> | null = null;

function extractQqGroup(text: string): string {
  const m = text.match(/(?:官方\s*)?QQ\s*(?:交流|售后|用户|粉丝)?群(?:号)?\s*[:：]?\s*(\d{6,12})/i);
  return m ? m[1] : "";
}

async function resolveQqGroup(): Promise<string> {
  if (ENV_QQ_GROUP) return ENV_QQ_GROUP;
  if (cachedGroup !== null) return cachedGroup;
  if (!pendingFetch) {
    pendingFetch = fetch(`${API_BASE}/api/v1/announcements`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((payload) => {
        const list = Array.isArray(payload?.data) ? payload.data : [];
        for (const item of list) {
          const hit = extractQqGroup(`${item?.title ?? ""} ${item?.body ?? ""}`);
          if (hit) {
            cachedGroup = hit;
            return hit;
          }
        }
        cachedGroup = "";
        return "";
      })
      .catch(() => {
        cachedGroup = "";
        return "";
      });
  }
  return pendingFetch;
}

export function CommunityGroupCard({ compact = false }: { compact?: boolean }) {
  const [qqGroup, setQqGroup] = useState(ENV_QQ_GROUP);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    void resolveQqGroup().then((g) => {
      if (active && g) setQqGroup(g);
    });
    return () => {
      active = false;
    };
  }, []);

  const copyValue = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <section
      aria-label="Lilyco 官方用户交流与售后群"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container-low)] ${
        compact ? "px-4 py-3 text-xs" : "px-5 py-4 text-sm"
      } text-[var(--lyco-sys-on-surface)]`}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--lyco-sys-accent-container)] text-[var(--lyco-sys-on-accent-container)]">
          <MessageSquare size={16} aria-hidden />
        </span>
        <div>
          <p className="font-semibold">
            {qqGroup
              ? `加入 Lilyco 官方 QQ 交流群（群号：${qqGroup}）`
              : "加入 Lilyco 官方用户交流与 1 对 1 售后群"}
          </p>
          <p className="mt-0.5 text-xs text-[var(--lyco-sys-on-surface-variant)]">
            进群领新客 8 折码 WELCOME20、实时查日本/美国节点延迟、客户端掉线 1 对 1 秒处理，还能看最新 AI 拼车与省钱攻略。
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {qqGroup ? (
          <button
            type="button"
            onClick={() => void copyValue(qqGroup)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--lyco-sys-primary)] px-4 text-xs font-semibold text-[var(--lyco-sys-on-primary)]"
          >
            {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
            {copied ? "已复制群号" : `复制 QQ 群号 ${qqGroup}`}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void copyValue(SUPPORT_EMAIL)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--lyco-sys-primary)] px-4 text-xs font-semibold text-[var(--lyco-sys-on-primary)]"
          >
            {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
            {copied ? "已复制客服邮箱" : `联系进群：${SUPPORT_EMAIL}`}
          </button>
        )}
        <a
          href="/ai/"
          className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[var(--lyco-sys-outline-variant)] px-3.5 text-xs font-medium text-[var(--lyco-sys-on-surface)] no-underline hover:bg-[var(--lyco-sys-hover)]"
        >
          <Sparkles size={13} aria-hidden />
          国内免代理 AI 工作台
        </a>
      </div>
    </section>
  );
}
