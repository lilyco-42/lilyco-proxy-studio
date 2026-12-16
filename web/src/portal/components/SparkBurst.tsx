import type { CSSProperties } from "react";

export interface SparkBurstProps {
  /** Accent color of the 8 radial spark lines */
  color?: string;
  /** Diameter in px (default: 92) */
  size?: number;
  className?: string;
}

/**
 * Single-purpose 8-spoke radial spark micro-effect (derived from Cowardly Witch `effect-2`).
 * Remount via `key` to fire a crisp one-shot glint on theme/tone switches.
 */
export function SparkBurst({
  color = "#ffdf94",
  size = 92,
  className = "",
}: SparkBurstProps) {
  return (
    <div
      className={`lp-fx-spark ${className}`}
      style={
        {
          width: size,
          height: size,
          "--lp-fx-color": color,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="lp-fx-spark-spoke"
          style={{ transform: `rotate(${i * 45}deg)` }}
        >
          <div className="lp-fx-spark-track">
            <span className="lp-fx-spark-bar" />
          </div>
        </div>
      ))}
    </div>
  );
}
