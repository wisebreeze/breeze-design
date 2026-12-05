/**
 * BreezeAppBar — top application bar with blur / gradient / solid backgrounds.
 *
 * A fixed/sticky top bar with three content slots — left / center / right —
 * each accepting arbitrary ReactNode. Designed for window chrome, page
 * headers, and navigation bars.
 *
 * Background variants:
 *   - "blur" (default): translucent surface + backdrop-filter blur. The
 *     content behind the bar shows through, frosted. Works best when the
 *     bar is sticky/fixed over scrolling content.
 *   - "gradient": progressive (gradient) blur — two stacked backdrop-filter
 *     layers. A base layer provides a uniform weak blur across the whole
 *     bar; a boost layer with a stronger blur is masked by a linear
 *     gradient so it fades in from top to bottom. The result is a true
 *     blur-strength gradient (weak at the top edge, strong at the bottom)
 *     that mimics the iOS 26 "liquid glass" progressive blur. No opaque
 *     fill — the bar relies purely on the frosted blur.
 *   - "solid": opaque surface, no blur. Use when the bar sits above a
 *     busy background and blur would be distracting.
 *
 * Layout: a flex row with three regions. Left and right are auto-sized
 * (shrink to content); center is flex:1 and centers its content. When
 * only `left` is provided, it left-aligns; when only `center`, it spans
 * full width; the slots are independent.
 *
 * Usage:
 *   <AppBar
 *     left={<Button icon>☰</Button>}
 *     center={<Text variant="heading">Inbox</Text>}
 *     right={<Button icon>⚙</Button>}
 *   />
 *
 *   <AppBar variant="gradient" left={<Logo/>} right={<UserMenu/>} />
 */

import { type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

// ── Types ─────────────────────────────────────────────────────────────

export type AppBarVariant = "blur" | "gradient" | "solid";

export interface AppBarProps {
  /** Left slot — navigation icon, back button, logo. Auto-sized. */
  left?: ReactNode;
  /** Center slot — title, search bar. Flexes to fill, content centered. */
  center?: ReactNode;
  /** Right slot — action buttons, avatar menu. Auto-sized. */
  right?: ReactNode;
  /**
   * Background mode.
   *   - "blur": translucent + backdrop-filter (default)
   *   - "gradient": progressive blur — two stacked backdrop-filter layers
   *     with a mask gradient so blur strength fades from weak (top) to
   *     strong (bottom). No opaque fill.
   *   - "solid": opaque surface
   */
  variant?: AppBarVariant;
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
  // Progressive blur via two stacked backdrop-filter layers. The header
  // itself is transparent and creates a stacking context (isolation) so
  // the two absolute-positioned blur layers sit behind the slots.
  gradient: {
    backgroundColor: "transparent",
    isolation: "isolate",
  },

  // Base layer: uniform weak blur + light tint across the whole bar.
  gradientBase: {
    position: "absolute",
    inset: "0",
    zIndex: "0",
    backgroundColor: "color-mix(in srgb, var(--breeze-surface) 40%, transparent)",
    backdropFilter: "blur(12px) saturate(160%)",
    WebkitBackdropFilter: "blur(12px) saturate(160%)",
  },

  // Boost layer: stronger blur, masked so it fades in from top (transparent)
  // to bottom (opaque). Where the mask is opaque, the boost layer stacks
  // on top of the base layer — the viewer perceives a stronger blur. Where
  // the mask is transparent, only the base layer's weak blur shows. This
  // produces a true blur-strength gradient.
  gradientBoost: {
    position: "absolute",
    inset: "0",
    zIndex: "0",
    backdropFilter: "blur(28px) saturate(180%)",
    WebkitBackdropFilter: "blur(28px) saturate(180%)",
    WebkitMaskImage: "linear-gradient(to bottom, transparent, #000)",
    maskImage: "linear-gradient(to bottom, transparent, #000)",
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
  // variant's absolute-positioned blur layers.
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

export function AppBar({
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
}: AppBarProps) {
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
      {variant === "gradient" && (
        <>
          <div className={styles.gradientBase} aria-hidden />
          <div className={styles.gradientBoost} aria-hidden />
        </>
      )}
      {left != null && <div className={styles.left}>{left}</div>}
      {center != null && <div className={styles.center}>{center}</div>}
      {right != null && <div className={styles.right}>{right}</div>}
    </header>
  );
}
