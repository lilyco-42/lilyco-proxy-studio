import { useEffect, useState } from "react";
import { ArrowUpRight, BookOpen, Gamepad2, Gift, Layers, Loader2, Music, Sparkles, Wrench } from "lucide-react";
import { toast } from "sonner";

interface DailyBonusInfo {
  claimed: boolean;
  grant_min?: number;
  grant_max?: number;
  granted_points: number;
  remaining_points: number;
}

const DRAW_ORIGIN = "https://draw.lilyco42.top";

const QUICK_APPS = [
  {
    title: "AI 交互小说剧场",
    desc: "6 套中文剧本 + 导入角色卡 + 一键画 CG",
    href: "https://draw.lilyco42.top/?tab=story",
    tag: "消耗体验点",
    icon: BookOpen,
    external: true,
  },
  {
    title: "Nano Banana 3 绘图",
    desc: "二次元立绘、换角、风格复制与反推词",
    href: "https://draw.lilyco42.top/",
    tag: "消耗体验点",
    icon: Sparkles,
    external: true,
  },
  {
    title: "15合1 免费工具箱",
    desc: "从夯到拉 / B站封面 / 九宫格 / 二维码 / JSON",
    href: "/tools/",
    tag: "完全免费",
    icon: Wrench,
    external: false,
  },
  {
    title: "离线小游戏中心",
    desc: "4 轨节奏方格音游 / 像素小恐龙 / 2048",
    href: "/games/",
    tag: "打开即玩",
    icon: Gamepad2,
    external: false,
  },
  {
    title: "墨页漫画 & Lyco Music",
    desc: "无广告漫画汉化阅读 + 悬浮歌词音乐",
    href: "/hub/",
    tag: "同账号免登",
    icon: Music,
    external: false,
  },
  {
    title: "大模型 API 广场",
    desc: "OpenAI /v1 直连 Gemini 4 / Cursor / Cherry",
    href: "/llm/",
    tag: "开发者",
    icon: Layers,
    external: false,
  },
];

export function EcosystemActivationCard({ signedIn = true }: { signedIn?: boolean }) {
  const [bonus, setBonus] = useState<DailyBonusInfo | null>(null);
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    void fetch(`${DRAW_ORIGIN}/api/v1/ai/daily-bonus`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { ok?: boolean; daily_bonus?: DailyBonusInfo } | null) => {
        if (active && d?.ok && d.daily_bonus) setBonus(d.daily_bonus);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [signedIn]);

  async function handleClaim() {
    if (claiming) return;
    setClaiming(true);
    try {
      const resp = await fetch(`${DRAW_ORIGIN}/api/v1/ai/daily-bonus/claim`, {
        method: "POST",
        credentials: "include",
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        newly_claimed?: boolean;
        daily_bonus?: DailyBonusInfo;
        message?: string;
      };
      if (!resp.ok || !data.ok || !data.daily_bonus) {
        window.open(`${DRAW_ORIGIN}/?tab=story`, "_blank", "noopener,noreferrer");
        return;
      }
      setBonus(data.daily_bonus);
      toast.success(
        data.newly_claimed
          ? `🎉 今日手气不错！已抽中 ${data.daily_bonus.granted_points} 当日体验点（今晚 24:00 清零），快去免费玩 AI 交互小说或生图！`
          : `今日体验点剩余 ${data.daily_bonus.remaining_points} 点，今晚 24:00 清零`,
      );
    } catch {
      window.open(`${DRAW_ORIGIN}/?tab=story`, "_blank", "noopener,noreferrer");
    } finally {
      setClaiming(false);
    }
  }

  return (
    <section
      aria-label="每日免费体验点与全生态创意工具"
      className="rounded-3xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container)] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3.5">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white">
            <Gift className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-[var(--lyco-sys-on-surface)]">
              {bonus?.claimed
                ? `⚡ 你还有 ${bonus.remaining_points} / ${bonus.granted_points} 今日免费体验点（今晚 24:00 清零）`
                : `🎁 你的账号今日有 ${bonus?.grant_min ?? 60}–${bonus?.grant_max ?? 120} 免费体验点未抽取！`}
            </p>
            <p className="mt-0.5 text-xs text-[var(--lyco-sys-on-surface-variant)]">
              同账号免登全生态：优先扣除当日体验点（不扣永久余额），可免费玩 60+ 轮 AI 交互小说或画 6–12 张二次元图。
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {signedIn && !bonus?.claimed ? (
            <button
              type="button"
              disabled={claiming}
              onClick={() => void handleClaim()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-amber-500 px-4 text-xs font-semibold text-white transition hover:bg-amber-600 disabled:opacity-60"
            >
              {claiming ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Gift className="h-3.5 w-3.5" />}
              一键抽领 60–120 点
            </button>
          ) : (
            <a
              href="https://draw.lilyco42.top/?tab=story"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-amber-500 px-4 text-xs font-semibold text-white no-underline transition hover:bg-amber-600"
            >
              立即去用体验点 →
            </a>
          )}
          <a
            href="/hub/"
            className="inline-flex min-h-10 items-center gap-1 rounded-full border border-[var(--lyco-sys-outline-variant)] px-3.5 text-xs font-medium text-[var(--lyco-sys-on-surface)] no-underline hover:bg-[var(--lyco-sys-surface-container-high)]"
          >
            打开创意广场
          </a>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {QUICK_APPS.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.title}
              href={item.href}
              target={item.external ? "_blank" : undefined}
              rel={item.external ? "noreferrer" : undefined}
              className="group flex items-start gap-3 rounded-2xl border border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface)]/60 p-3.5 no-underline transition hover:border-[var(--lyco-sys-accent)]"
            >
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--lyco-sys-surface-container-high)] text-[var(--lyco-sys-accent)]">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate text-xs font-semibold text-[var(--lyco-sys-on-surface)] group-hover:text-[var(--lyco-sys-accent)]">
                    {item.title}
                  </span>
                  <span className="shrink-0 rounded-full bg-[var(--lyco-sys-surface-container-high)] px-2 py-0.5 text-[10px] font-medium text-[var(--lyco-sys-on-surface-variant)]">
                    {item.tag}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[var(--lyco-sys-on-surface-variant)]">
                  {item.desc}
                </p>
              </div>
              <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--lyco-sys-on-surface-variant)] opacity-60 group-hover:opacity-100" />
            </a>
          );
        })}
      </div>
    </section>
  );
}
