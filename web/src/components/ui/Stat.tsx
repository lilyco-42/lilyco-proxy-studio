import type { ReactNode } from "react";

type StatTone = "indigo" | "emerald" | "cyan" | "amber" | "rose" | "slate";

const TONE_STYLES: Record<StatTone, { icon: string; value: string; glow: string }> = {
  indigo: {
    icon: "border-indigo-500/30 bg-indigo-500/15 text-indigo-400",
    value: "text-slate-100",
    glow: "from-indigo-500/10 to-transparent",
  },
  emerald: {
    icon: "border-emerald-500/30 bg-emerald-500/15 text-emerald-400",
    value: "text-emerald-300",
    glow: "from-emerald-500/10 to-transparent",
  },
  cyan: {
    icon: "border-cyan-500/30 bg-cyan-500/15 text-cyan-400",
    value: "text-cyan-300",
    glow: "from-cyan-500/10 to-transparent",
  },
  amber: {
    icon: "border-amber-500/30 bg-amber-500/15 text-amber-400",
    value: "text-amber-300",
    glow: "from-amber-500/10 to-transparent",
  },
  rose: {
    icon: "border-rose-500/30 bg-rose-500/15 text-rose-400",
    value: "text-rose-300",
    glow: "from-rose-500/10 to-transparent",
  },
  slate: {
    icon: "border-slate-700 bg-slate-800 text-slate-300",
    value: "text-slate-100",
    glow: "from-slate-500/10 to-transparent",
  },
};

interface StatProps {
  label: string;
  value: ReactNode;
  subtext?: ReactNode;
  icon?: ReactNode;
  tone?: StatTone;
}

export function Stat({ label, value, subtext, icon, tone = "indigo" }: StatProps) {
  const style = TONE_STYLES[tone];
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/75 p-4 backdrop-blur-md">
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b ${style.glow}`}
      />
      <div className="relative flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-medium text-slate-400">{label}</div>
          <div className={`mt-1.5 font-mono text-2xl font-bold tracking-tight ${style.value}`}>
            {value}
          </div>
          {subtext && <div className="mt-1 text-[11px] text-slate-500">{subtext}</div>}
        </div>
        {icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${style.icon}`}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
