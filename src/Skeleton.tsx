/**
 * BreezeSkeleton — placeholder shapes for loading states.
 *
 * Renders grey blocks that pulse with a soft gradient sweep, signalling
 * "content is loading here". Compose multiple Skeleton elements to mock
 * any layout (avatar + title + lines, card header + body, table rows,
 * etc.) while the real data is still in flight.
 *
 * Shapes:
 *   - <Skeleton />            : a single text-line block (default)
 *   - <Skeleton shape="rect" />: a rounded rectangle (image / card area)
 *   - <Skeleton shape="circle" />: a circle (avatar)
 *
 * Sizing: width/height accept numbers (px) or any CSS length. Lines can
 * take `rows` to stack N lines with the last one shortened to ~60%.
 *
 * Animation: a translucent gradient band sweeps left→right across each
 * block on a 1.4s loop; `active={false}` freezes it into a static grey
 * block (useful for SSR or reduced-motion contexts).
 */

import { type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

// ── Types ─────────────────────────────────────────────────────────────

export type SkeletonShape = "text" | "rect" | "circle";

export interface SkeletonProps {
  /** Block shape. "text" (default) is a short rounded bar; "rect" is a
   *  larger rounded rectangle; "circle" is a disc. */
  shape?: SkeletonShape;
  /** Width. Number → px; string → any CSS length. Default "100%". */
  width?: number | string;
  /** Height. Number → px; string → any CSS length. Default 14px for
   *  text, matches width for circle, 16px for rect. */
  height?: number | string;
  /** Stack N text lines; the last is shortened to ~60%. Only for
   *  shape="text". */
  rows?: number;
  /** Corner radius override. Defaults follow the shape. */
  radius?: number | string;
  /** Animate the gradient sweep. Default true. */
  active?: boolean;
  className?: string;
  style?: CSSProperties;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  base: {
    display: "block",
    backgroundColor: breeze.color.surface2,
    position: "relative",
    overflow: "hidden",
  },
  // The sweep: a wide translucent gradient band translated across the
  // block. Pinned to the block via absolute inset:0 so it works for any
  // shape; border-radius inherits so circle/rect stay clipped. The peak
  // color follows the theme via --breeze-skeleton-shimmer (dark tint in
  // light mode, muted white in dark mode) so the sweep never looks like
  // a harsh white flash on dark surfaces.
  sweep: {
    position: "absolute",
    inset: "0",
    backgroundImage:
      "linear-gradient(90deg, transparent 0%, var(--breeze-skeleton-shimmer) 50%, transparent 100%)",
    backgroundRepeat: "no-repeat",
    backgroundSize: "200% 100%",
    animationName: {
      "0%": { backgroundPosition: "100% 0" },
      "100%": { backgroundPosition: "-100% 0" },
    },
    animationDuration: "2.2s",
    animationTimingFunction: "ease-in-out",
    animationIterationCount: "infinite",
    pointerEvents: "none",
  },
});

// ── Component ─────────────────────────────────────────────────────────

function toSize(v: number | string | undefined, fallback: string): string {
  if (v === undefined || v === null) return fallback;
  return typeof v === "number" ? `${v}px` : v;
}

export function Skeleton({
  shape = "text",
  width,
  height,
  rows = 1,
  radius,
  active = true,
  className,
  style,
}: SkeletonProps) {
  const styles = useStyles();

  // Resolve dimensions per shape.
  const resolvedWidth = toSize(width, shape === "circle" ? "32px" : "100%");
  const resolvedHeight = toSize(
    height,
    shape === "text" ? "14px" : shape === "circle" ? resolvedWidth : "16px",
  );
  const resolvedRadius =
    radius !== undefined
      ? toSize(radius, "0")
      : shape === "circle"
        ? "50%"
        : shape === "rect"
          ? breeze.radius.sm
          : breeze.radius.sm;

  const baseStyle: CSSProperties = {
    width: resolvedWidth,
    height: resolvedHeight,
    borderRadius: resolvedRadius,
  };

  // Multi-row text: stack lines, last one shorter.
  if (shape === "text" && rows > 1) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "8px", width: resolvedWidth }}>
        {Array.from({ length: rows }).map((_, i) => {
          const isLast = i === rows - 1;
          const lineStyle: CSSProperties = {
            ...baseStyle,
            width: isLast ? "60%" : "100%",
            height: resolvedHeight,
          };
          return (
            <div
              key={i}
              className={[styles.base, className].filter(Boolean).join(" ")}
              style={{ ...lineStyle, ...style }}
            >
              {active && <span className={styles.sweep} />}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={[styles.base, className].filter(Boolean).join(" ")}
      style={{ ...baseStyle, ...style }}
    >
      {active && <span className={styles.sweep} />}
    </div>
  );
}

// ── Preset compositions ───────────────────────────────────────────────

/** A common card-loading layout: avatar + title + 2 lines. */
export function SkeletonCard({ active = true }: { active?: boolean }) {
  return (
    <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
      <Skeleton shape="circle" width={40} height={40} active={active} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px" }}>
        <Skeleton width="40%" height={16} active={active} />
        <Skeleton rows={2} active={active} />
      </div>
    </div>
  );
}

/** A list of N skeleton rows, each a short bar + a long bar. */
export function SkeletonList({ rows = 3, active = true }: { rows?: number; active?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <Skeleton shape="circle" width={32} height={32} active={active} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "6px" }}>
            <Skeleton width="30%" height={12} active={active} />
            <Skeleton width="80%" height={12} active={active} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** An image / media block placeholder. */
export function SkeletonImage({ width = "100%", height = 200, active = true }: {
  width?: number | string;
  height?: number | string;
  active?: boolean;
}) {
  return <Skeleton shape="rect" width={width} height={height} active={active} />;
}

export type SkeletonElement = ReactNode;
