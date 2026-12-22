import type { ReactNode } from "react";

export type BadgeTone = "default" | "success" | "warning" | "danger" | "info" | "purple";

const BADGE_CLASSES: Record<BadgeTone, string> = {
  default:
    "border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-container)] text-[var(--lyco-sys-on-surface-variant)]",
  success:
    "border-transparent bg-[var(--lyco-sys-success-container)] text-[var(--lyco-sys-on-success-container)]",
  warning:
    "border-transparent bg-[var(--lyco-sys-warning-container)] text-[var(--lyco-sys-on-warning-container)]",
  danger:
    "border-transparent bg-[var(--lyco-sys-error-container)] text-[var(--lyco-sys-on-error-container)]",
  info:
    "border-transparent bg-[var(--lyco-sys-info-container)] text-[var(--lyco-sys-on-info-container)]",
  purple:
    "border-transparent bg-[var(--lyco-sys-primary-container)] text-[var(--lyco-sys-on-primary-container)]",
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
