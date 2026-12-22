import type { ReactNode } from "react";

type StatTone = "indigo" | "emerald" | "cyan" | "amber" | "rose" | "slate";

const TONE_STYLES: Record<StatTone, { icon: string; value: string }> = {
  indigo: {
    icon: "bg-[var(--lyco-sys-info-container)] text-[var(--lyco-sys-on-info-container)]",
    value: "text-[var(--lyco-sys-on-surface)]",
  },
  emerald: {
    icon: "bg-[var(--lyco-sys-success-container)] text-[var(--lyco-sys-on-success-container)]",
    value: "text-[var(--lyco-sys-success)]",
  },
  cyan: {
    icon: "bg-[var(--lyco-sys-info-container)] text-[var(--lyco-sys-on-info-container)]",
    value: "text-[var(--lyco-sys-info)]",
  },
  amber: {
    icon: "bg-[var(--lyco-sys-warning-container)] text-[var(--lyco-sys-on-warning-container)]",
    value: "text-[var(--lyco-sys-warning)]",
  },
  rose: {
    icon: "bg-[var(--lyco-sys-error-container)] text-[var(--lyco-sys-on-error-container)]",
    value: "text-[var(--lyco-sys-error)]",
  },
  slate: {
    icon: "bg-[var(--lyco-sys-surface-container-high)] text-[var(--lyco-sys-on-surface-variant)]",
    value: "text-[var(--lyco-sys-on-surface)]",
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
    <div className="relative overflow-hidden rounded-2xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-elevated)] p-4 shadow-[var(--lyco-sys-shadow-xs)]">
      <div className="relative flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[var(--lyco-sys-on-surface-variant)]">
            {label}
          </div>
          <div className={`mt-1.5 font-mono text-2xl font-bold tracking-tight ${style.value}`}>
            {value}
          </div>
          {subtext && (
            <div className="mt-1 text-[11px] text-[var(--lyco-sys-on-surface-muted)]">
              {subtext}
            </div>
          )}
        </div>
        {icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.icon}`}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
