import type { ReactNode } from "react";
import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, icon, action, className = "" }: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--lyco-sys-outline-variant)] bg-[var(--lyco-sys-surface-container)] px-6 py-10 text-center ${className}`}
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-elevated)] text-[var(--lyco-sys-on-surface-muted)]">
        {icon ?? <Inbox className="h-5 w-5" aria-hidden />}
      </div>
      <div className="text-sm font-semibold text-[var(--lyco-sys-on-surface)]">{title}</div>
      {description && (
        <p className="mt-1 max-w-md text-xs text-[var(--lyco-sys-on-surface-variant)]">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ title = "数据加载失败", message, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-error-container)] px-6 py-10 text-center"
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--lyco-sys-surface-elevated)] text-[var(--lyco-sys-error)]">
        <AlertTriangle className="h-5 w-5" aria-hidden />
      </div>
      <div className="text-sm font-semibold text-[var(--lyco-sys-on-error-container)]">{title}</div>
      <p className="mt-1 max-w-md font-mono text-xs text-[var(--lyco-sys-on-error-container)] opacity-85">
        {message}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--lyco-sys-error)] px-4 py-2 text-xs font-semibold text-[var(--lyco-sys-surface-lowest)] transition"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden />
          重新加载
        </button>
      )}
    </div>
  );
}

export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse max-w-full rounded-lg bg-[var(--lyco-sys-surface-container-highest)] ${className}`}
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="space-y-3 rounded-2xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-elevated)] p-5">
      <Skeleton className="h-4 w-36" />
      <Skeleton className="h-3 w-64" />
      <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2 rounded-2xl border border-[var(--lyco-sys-outline-card)] bg-[var(--lyco-sys-surface-elevated)] p-4">
      <Skeleton className="h-7 w-full rounded-lg" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-10 w-full rounded-lg" />
      ))}
    </div>
  );
}
