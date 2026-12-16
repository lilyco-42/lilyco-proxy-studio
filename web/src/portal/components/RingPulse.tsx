import type { CSSProperties } from "react";

export interface RingPulseProps {
  /** Stroke color of the concentric rings */
  color?: string;
  /** Diameter in px (default: 360) */
  size?: number;
  className?: string;
}

/**
 * Single-purpose dual concentric ring pulse (derived from Cowardly Witch `effect-1`).
 * Remount via `key` when switching sky palettes for tactile visual feedback.
 */
export function RingPulse({
  color = "#ffdf94",
  size = 360,
  className = "",
}: RingPulseProps) {
  return (
    <div
      className={`lp-fx-ring ${className}`}
      style={
        {
          width: size,
          height: size,
          "--lp-fx-color": color,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      <span />
      <span />
    </div>
  );
}
