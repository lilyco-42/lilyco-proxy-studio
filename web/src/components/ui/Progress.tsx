export type ProgressTone = "emerald" | "cyan" | "indigo" | "amber" | "rose";

const FILL_CLASSES: Record<ProgressTone, string> = {
  emerald: "bg-[var(--lyco-sys-success)]",
  cyan: "bg-[var(--lyco-sys-info)]",
  indigo: "bg-[var(--lyco-sys-accent)]",
  amber: "bg-[var(--lyco-sys-warning)]",
  rose: "bg-[var(--lyco-sys-error)]",
};

interface ProgressProps {
  value: number;
  tone?: ProgressTone;
  label?: string;
  className?: string;
}

export function Progress({
  value,
  tone = "emerald",
  label,
  className = "",
}: ProgressProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={`h-2 w-full overflow-hidden rounded-full bg-[var(--lyco-sys-surface-container-highest)] ${className}`}
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${FILL_CLASSES[tone]}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
