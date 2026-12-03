import type { ReactNode } from "react";

export type BadgeTone = "default" | "success" | "warning" | "danger" | "info" | "purple";

const BADGE_CLASSES: Record<BadgeTone, string> = {
  default: "border-white/[0.1] bg-white/[0.06] text-[#d4d4d4]",
  success: "border-[#10a37f]/30 bg-[#10a37f]/15 text-[#34d399]",
  warning: "border-amber-400/25 bg-amber-400/10 text-amber-300",
  danger: "border-rose-400/25 bg-rose-400/10 text-rose-300",
  info: "border-white/[0.12] bg-white/[0.06] text-[#ececec]",
  purple: "border-white/[0.14] bg-white/[0.08] text-[#ececec]",
};

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}

export function Badge({ children, tone = "default", dot = false, className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${BADGE_CLASSES[tone]} ${className}`}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
