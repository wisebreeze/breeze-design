/**
 * BreezeTopBar — top application bar with blur / gradient / solid backgrounds.
 *
 * A fixed/sticky top bar with three content slots — left / center / right —
 * each accepting arbitrary ReactNode. Designed for window chrome, page
 * headers, and navigation bars.
 *
 * Background variants:
 *   - "blur" (default): translucent surface + backdrop-filter blur. The
 *     content behind the bar shows through, frosted. Works best when the
 *     bar is sticky/fixed over scrolling content.
 *   - "gradient": gradient blur — a single backdrop-filter layer whose
 *     mask fades from opaque (top) to transparent (bottom). Where the
 *     mask is opaque the full blur shows; where transparent the raw
 *     content shows through; in between the two blend, producing a
 *     visible blur-strength gradient. No opaque fill.
 *   - "solid": opaque surface, no blur. Use when the bar sits above a
 *     busy background and blur would be distracting.
 *
 * Layout: a flex row with three regions. Left and right are auto-sized
 * (shrink to content); center is flex:1 and centers its content. When
 * only `left` is provided, it left-aligns; when only `center`, it spans
 * full width; the slots are independent.
 *
 * Usage:
 *   <TopBar
 *     left={<Button icon>☰</Button>}
 *     center={<Text variant="heading">Inbox</Text>}
 *     right={<Button icon>⚙</Button>}
 *   />
 *
 *   <TopBar variant="gradient" left={<Logo/>} right={<UserMenu/>} />
 */

import { type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

// ── Types ─────────────────────────────────────────────────────────────

export type TopBarVariant = "blur" | "gradient" | "solid";

export interface TopBarProps {
  /** Left slot — navigation icon, back button, logo. Auto-sized. */
  left?: ReactNode;
  /** Center slot — title, search bar. Flexes to fill, content centered. */
  center?: ReactNode;
  /** Right slot — action buttons, avatar menu. Auto-sized. */
  right?: ReactNode;
  /**
   * Background mode.
   *   - "blur": translucent + backdrop-filter (default)
   *   - "gradient": gradient blur — backdrop-filter with a mask that
   *     fades from opaque (top) to transparent (bottom), so blur
   *     strength gradients from full to none. No opaque fill.
   *   - "solid": opaque surface
   */
  variant?: TopBarVariant;
  /** Bar height in px. Default 56. */
  height?: number;
  /** Stick to the top of the scroll container. Default true. */
  sticky?: boolean;
  /** Show a 1px bottom border. Default false. */
  borderBottom?: boolean;
  /** Horizontal padding in px. Default 16. */
  paddingX?: number;
  className?: string;
  style?: CSSProperties;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    position: "relative",
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    boxSizing: "border-box",
    fontFamily: breeze.font.family,
    color: breeze.color.text,
    zIndex: "100",
  },

  sticky: {
    position: "sticky",
    top: "0",
  },

  // ── Variant: blur ──────────────────────────────────────────────────
  // Translucent surface + backdrop blur. The frosted-glass look.
  blur: {
    backgroundColor: "color-mix(in srgb, var(--breeze-surface) 72%, transparent)",
    backdropFilter: "blur(20px) saturate(180%)",
    WebkitBackdropFilter: "blur(20px) saturate(180%)",
  },

  // ── Variant: gradient ─────────────────────────────────────────────
  // Gradient blur on the background only. The header is transparent and
  // creates a stacking context; an absolute-positioned layer behind the
  // slots carries the backdrop-filter + mask so the blur-strength
  // gradient affects only the background, never the slot content.
  gradient: {
    backgroundColor: "transparent",
    isolation: "isolate",
  },

  // Background layer: backdrop-filter masked by a linear gradient. Where
  // the mask is opaque the full blur shows; where transparent the raw
  // content shows through; in between they blend, producing a visible
  // blur-strength gradient from top (full blur) to bottom (clear).
  gradientBg: {
    position: "absolute",
    inset: "0",
    zIndex: "0",
    backdropFilter: "blur(20px) saturate(180%)",
    WebkitBackdropFilter: "blur(20px) saturate(180%)",
    WebkitMaskImage: "linear-gradient(to bottom, #000 0%, transparent 100%)",
    maskImage: "linear-gradient(to bottom, #000 0%, transparent 100%)",
  },

  // ── Variant: solid ─────────────────────────────────────────────────
  solid: {
    backgroundColor: breeze.color.surface,
  },

  // ── Bottom border ──────────────────────────────────────────────────
  borderBottom: {
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    borderBottomColor: breeze.color.stroke,
  },

  // ── Slots ──────────────────────────────────────────────────────────
  // position: relative + zIndex: 1 lifts the slots above the gradient
  // variant's absolute-positioned background layer.
  left: {
    position: "relative",
    zIndex: "1",
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexShrink: "0",
    minWidth: "0",
  },

  center: {
    position: "relative",
    zIndex: "1",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flex: "1 1 0",
    minWidth: "0",
  },

  right: {
    position: "relative",
    zIndex: "1",
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexShrink: "0",
    minWidth: "0",
    justifyContent: "flex-end",
  },
});

// ── Component ─────────────────────────────────────────────────────────

export function TopBar({
  left,
  center,
  right,
  variant = "blur",
  height = 56,
  sticky = true,
  borderBottom = false,
  paddingX = 16,
  className,
  style,
}: TopBarProps) {
  const styles = useStyles();

  const variantClass =
    variant === "blur" ? styles.blur :
    variant === "gradient" ? styles.gradient :
    styles.solid;

  const rootClasses = [
    styles.root,
    sticky ? styles.sticky : "",
    variantClass,
    borderBottom ? styles.borderBottom : "",
    className ?? "",
  ].filter(Boolean).join(" ");

  return (
    <header
      className={rootClasses}
      style={{ height: `${height}px`, paddingInline: `${paddingX}px`, ...style }}
      role="banner"
    >
      {variant === "gradient" && <div className={styles.gradientBg} aria-hidden />}
      {left != null && <div className={styles.left}>{left}</div>}
      {center != null && <div className={styles.center}>{center}</div>}
      {right != null && <div className={styles.right}>{right}</div>}
    </header>
  );
}
