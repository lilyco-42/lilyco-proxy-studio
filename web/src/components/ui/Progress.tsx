export type ProgressTone = "emerald" | "cyan" | "indigo" | "amber" | "rose";

const FILL_CLASSES: Record<ProgressTone, string> = {
  emerald: "bg-emerald-400",
  cyan: "bg-cyan-400",
  indigo: "bg-indigo-400",
  amber: "bg-amber-400",
  rose: "bg-rose-400",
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
      className={`h-2 w-full overflow-hidden rounded-full bg-white/[0.08] ${className}`}
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${FILL_CLASSES[tone]}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
