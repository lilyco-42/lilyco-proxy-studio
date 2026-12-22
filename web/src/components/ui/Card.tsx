import type { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = "" }: CardProps) {
  return (
    <section
      className={`rounded-2xl border bg-[var(--lyco-sys-surface-elevated)] border-[var(--lyco-sys-outline-card)] shadow-[var(--lyco-sys-shadow-xs)] ${className}`}
    >
      {children}
    </section>
  );
}

interface CardHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function CardHeader({
  title,
  description,
  icon,
  action,
  className = "",
}: CardHeaderProps) {
  return (
    <div
      className={`flex flex-wrap items-start justify-between gap-3 border-b border-[var(--lyco-sys-outline-subtle)] px-6 py-4 ${className}`}
    >
      <div className="flex items-start gap-3">
        {icon && (
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--lyco-sys-surface-container-high)] text-[var(--lyco-sys-on-surface)]">
            {icon}
          </div>
        )}
        <div>
          <h2 className="text-sm font-semibold tracking-[-0.01em] text-[var(--lyco-sys-on-surface)]">
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 text-xs text-[var(--lyco-sys-on-surface-variant)]">
              {description}
            </p>
          )}
        </div>
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function CardContent({ children, className = "" }: CardProps) {
  return <div className={`p-6 ${className}`}>{children}</div>;
}
