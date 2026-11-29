/**
 * BreezeSpinner — loading indicator (Win11-style indeterminate ring).
 *
 * A circular spinner with a thick arc that rotates around a faint track.
 * The arc covers ~25% of the circle (like Windows 11's ProgressRing
 * indeterminate state), giving the classic "chasing" look.
 *
 * Sizes:
 *   - tiny  : 14px (inline in buttons / small text)
 *   - small : 16px
 *   - medium: 28px (default, standalone loading state)
 *   - large : 40px (full-page loading)
 *
 * No Fluent UI dependency — pure SVG + CSS keyframe animation.
 */

import { makeStyles } from "@fluentui/react-components";

export type SpinnerSize = "tiny" | "small" | "medium" | "large";

const SIZE_MAP: Record<SpinnerSize, number> = {
  tiny: 14,
  small: 16,
  medium: 28,
  large: 40,
};

// Stroke width as a fraction of the spinner diameter. Win11's ring is
// relatively thick — ~20% of the diameter.
const STROKE_RATIO = 0.2;

const useStyles = makeStyles({
  // The SVG element rotates as a whole. The track (full circle) is
  // visually static since rotation of a full ring is imperceptible;
  // the arc (quarter circle) visibly chases around the ring.
  root: {
    display: "inline-block",
    flexShrink: 0,
    animationName: {
      "100%": { transform: "rotate(360deg)" },
    },
    animationDuration: "0.9s",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
  },
});

export interface SpinnerProps {
  /** Size preset. Default "medium". */
  size?: SpinnerSize;
  /** Override color. Defaults to currentColor (inherits from parent). */
  color?: string;
  className?: string;
  style?: React.CSSProperties;
}

export function Spinner({
  size = "medium",
  color,
  className,
  style,
}: SpinnerProps) {
  const styles = useStyles();
  const px = SIZE_MAP[size];
  const stroke = Math.max(2, px * STROKE_RATIO);
  const radius = (px - stroke) / 2;
  const cx = px / 2;
  const cy = px / 2;

  // Draw the spinning arc as an SVG path: a 90° arc from the top (12
  // o'clock) going clockwise to 3 o'clock. Using an explicit path avoids
  // the strokeDasharray/strokeDashoffset math that was rendering the arc
  // invisibly (the offset shifted the dash into the gap, leaving no
  // visible stroke). The parent SVG's rotation animation spins the arc.
  const r = radius;
  const startX = cx;
  const startY = cy - r;
  const endX = cx + r;
  const endY = cy;
  const arcPath = `M ${startX} ${startY} A ${r} ${r} 0 0 1 ${endX} ${endY}`;

  return (
    <svg
      className={`${styles.root} ${className ?? ""}`}
      width={px}
      height={px}
      viewBox={`0 0 ${px} ${px}`}
      fill="none"
      aria-hidden="true"
      style={style}
    >
      {/* Faint track ring — the "background" circle */}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        stroke={color ?? "currentColor"}
        strokeWidth={stroke}
        strokeLinecap="round"
        opacity={0.18}
      />
      {/* Spinning arc — a quarter circle (12 → 3 o'clock). Rotates via
          the parent SVG's CSS animation. */}
      <path
        d={arcPath}
        stroke={color ?? "currentColor"}
        strokeWidth={stroke}
        strokeLinecap="round"
      />
    </svg>
  );
}
