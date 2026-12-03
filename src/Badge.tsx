/**
 * BreezeBadge — numeric badge / status dot / ribbon.
 *
 * A small indicator that appears at the top-right corner of a child element
 * (or standalone when no children). Supports:
 *
 *   - Numeric count (count prop) with overflow (overflowCount, default 99)
 *   - Dot mode (dot prop) — a small circle without a number
 *   - Status dot (status prop) — success / error / default / processing / warning
 *     with optional text label
 *   - Custom color (color prop) — any CSS color string
 *   - Custom content (count as ReactNode — icon, text, etc.)
 *   - showZero — show "0" instead of hiding when count is 0
 *   - offset — [x, y] pixel offset from the default top-right position
 *   - title — native tooltip text
 *   - size — "small" | "medium" (default)
 *   - No wrapper (standalone badge when no children)
 *
 * Badge.Ribbon — a ribbon banner overlaid on the top-right corner of a
 * card-like element:
 *   - text: ribbon content
 *   - color: preset color name or custom CSS color
 *   - placement: "start" (top-left) | "end" (top-right, default)
 *
 * Usage:
 *   <Badge count={5}><Avatar /></Badge>
 *   <Badge dot><Icon /></Badge>
 *   <Badge status="success" text="Online" />
 *   <Badge.Ribbon text="New"><Card>...</Card></Badge.Ribbon>
 */

import {
  forwardRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

// ── Types ─────────────────────────────────────────────────────────────

export type BadgeStatus = "success" | "error" | "default" | "processing" | "warning";
export type BadgeSize = "small" | "medium";
export type RibbonPlacement = "start" | "end";
export type RibbonPresetColor =
  | "pink" | "red" | "yellow" | "orange" | "cyan"
  | "green" | "blue" | "purple" | "magenta" | "volcano";

export interface BadgeProps {
  /** Numeric count or custom content (ReactNode). Numbers > overflowCount show as `${overflowCount}+`. */
  count?: number | ReactNode;
  /** Show as a dot (no number). Default false. */
  dot?: boolean;
  /** Status dot mode. Renders a standalone status dot with optional text. */
  status?: BadgeStatus;
  /** Text label for status dot mode. */
  text?: ReactNode;
  /** Max count before showing `${n}+`. Default 99. */
  overflowCount?: number;
  /** Show "0" when count is 0. Default false (hides when 0). */
  showZero?: boolean;
  /** Pixel offset [x, y] from the default top-right position. */
  offset?: [number, number];
  /** Native tooltip text. */
  title?: string;
  /** Size preset. Default "medium". */
  size?: BadgeSize;
  /** Custom color (overrides status color). Any CSS color string. */
  color?: string;
  /** The element the badge is attached to. When omitted, the badge renders standalone. */
  children?: ReactNode;
  style?: CSSProperties;
  className?: string;
}

export interface RibbonProps {
  /** Ribbon text content. */
  text?: ReactNode;
  /** Preset color name or custom CSS color string. */
  color?: RibbonPresetColor | string;
  /** Placement: "start" (top-left) or "end" (top-right). Default "end". */
  placement?: RibbonPlacement;
  /** The element the ribbon is attached to. */
  children?: ReactNode;
  style?: CSSProperties;
  className?: string;
}

// ── Preset colors ─────────────────────────────────────────────────────

const RIBBON_PRESET_COLORS: Record<RibbonPresetColor, string> = {
  pink: "#eb2f96",
  red: "#f5222d",
  yellow: "#fadb14",
  orange: "#fa8c16",
  cyan: "#13c2c2",
  green: "#52c41a",
  blue: "#1677ff",
  purple: "#722ed1",
  magenta: "#eb2f96",
  volcano: "#fa541c",
};

const STATUS_COLORS: Record<BadgeStatus, string> = {
  success: breeze.color.success,
  error: breeze.color.danger,
  default: breeze.color.text3,
  processing: breeze.color.brand,
  warning: breeze.color.warning,
};

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  // ── Wrapper ──────────────────────────────────────────────────────
  wrapper: {
    position: "relative",
    display: "inline-flex",
    flexShrink: 0,
  },

  // ── Badge base (shared appearance, no positioning) ───────────────
  // Split from supPosition so standalone mode doesn't inherit
  // position:absolute and stack at the same offset-parent corner.
  badgeBase: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: breeze.color.danger,
    color: "#fff",
    fontSize: breeze.text.xs,
    fontWeight: breeze.weight.bold,
    lineHeight: "1",
    whiteSpace: "nowrap",
    borderRadius: breeze.radius.full,
    boxShadow: `0 0 0 1px ${breeze.color.bg}`,
  },

  // ── Sup position (wrapped mode — absolute top-right corner) ──────
  supPosition: {
    position: "absolute",
    top: "0",
    right: "0",
    transform: "translate(50%, -50%)",
    transformOrigin: "100% 50%",
    zIndex: 1,
    animationName: {
      from: { transform: "translate(50%, -50%) scale(0)", opacity: "0" },
      to: { transform: "translate(50%, -50%) scale(1)", opacity: "1" },
    },
    animationDuration: breeze.duration.normal,
    animationTimingFunction: breeze.ease.out,
  },

  // ── Standalone position (no children — inline flow) ──────────────
  standalonePosition: {
    position: "relative",
    animationName: {
      from: { transform: "scale(0)", opacity: "0" },
      to: { transform: "scale(1)", opacity: "1" },
    },
    animationDuration: breeze.duration.normal,
    animationTimingFunction: breeze.ease.out,
  },

  supSmall: {
    fontSize: "10px",
  },
  supDot: {
    width: "6px",
    height: "6px",
    borderRadius: breeze.radius.full,
    zIndex: 1,
  },
  supCount: {
    minWidth: "16px",
    height: "16px",
    paddingInline: "4px",
  },
  supCountSmall: {
    minWidth: "14px",
    height: "14px",
    paddingInline: "3px",
  },
  supPulse: {
    animationName: {
      "0%": { transform: "translate(50%, -50%) scale(0.8)", opacity: "0.5" },
      "100%": { transform: "translate(50%, -50%) scale(2.2)", opacity: "0" },
    },
    animationDuration: "1.2s",
    animationIterationCount: "infinite",
    animationTimingFunction: "ease-out",
  },

  // ── Status dot ───────────────────────────────────────────────────
  statusDot: {
    display: "inline-block",
    width: "6px",
    height: "6px",
    borderRadius: breeze.radius.full,
    flexShrink: 0,
  },
  statusWrapper: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    fontSize: breeze.text.sm,
    color: breeze.color.text,
  },
  statusProcessing: {
    position: "relative",
    "::after": {
      content: '""',
      position: "absolute",
      top: "0",
      left: "0",
      width: "6px",
      height: "6px",
      borderRadius: breeze.radius.full,
      backgroundColor: "inherit",
      animationName: {
        "0%": { transform: "scale(1)", opacity: "0.5" },
        "100%": { transform: "scale(2.5)", opacity: "0" },
      },
      animationDuration: "1.2s",
      animationIterationCount: "infinite",
      animationTimingFunction: "ease-out",
    },
  },

  // ── Ribbon ───────────────────────────────────────────────────────
  ribbonWrapper: {
    position: "relative",
    display: "block",
  },
  // Shared appearance — no left/right here to avoid atomic-CSS conflicts
  // between ribbonEnd (right:-8px) and ribbonStart (left:-8px). If both
  // values lived in the same class chain, the losing side's class would
  // still emit a rule and could win by stylesheet order, stretching the
  // ribbon to full width.
  ribbonBase: {
    position: "absolute",
    top: "8px",
    zIndex: 1,
    height: "22px",
    paddingInline: "8px",
    lineHeight: "22px",
    color: "#fff",
    fontSize: breeze.text.xs,
    fontWeight: breeze.weight.bold,
    whiteSpace: "nowrap",
  },
  ribbonEnd: {
    right: "-8px",
    borderTopLeftRadius: breeze.radius.sm,
    borderBottomLeftRadius: breeze.radius.sm,
  },
  ribbonStart: {
    left: "-8px",
    borderTopRightRadius: breeze.radius.sm,
    borderBottomRightRadius: breeze.radius.sm,
  },
  // Folded corner — positioned below the ribbon (top:100%), at the outer
  // end: bottom-right for placement="end", bottom-left for placement="start".
  // Both folds hang outside the card frame.
  ribbonCorner: {
    position: "absolute",
    top: "100%",
    width: "0",
    height: "0",
  },
  ribbonCornerEnd: {
    right: "0",
  },
  ribbonCornerStart: {
    left: "0",
  },
});

// ── Component ─────────────────────────────────────────────────────────

const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  function Badge(
    {
      count,
      dot = false,
      status,
      text,
      overflowCount = 99,
      showZero = false,
      offset,
      title,
      size = "medium",
      color,
      children,
      style,
      className,
    },
    ref,
  ) {
    const styles = useStyles();

    // ── Status dot mode ──────────────────────────────────────────────
    if (status !== undefined) {
      const dotColor = color ?? STATUS_COLORS[status];
      const dotClasses = [
        styles.statusDot,
        status === "processing" ? styles.statusProcessing : undefined,
      ].filter(Boolean).join(" ");

      const dotEl = (
        <span
          className={dotClasses}
          style={{ backgroundColor: dotColor }}
        />
      );

      if (text !== undefined) {
        return (
          <span className={styles.statusWrapper}>
            {dotEl}
            <span>{text}</span>
          </span>
        );
      }
      return dotEl;
    }

    // ── Determine display content ────────────────────────────────────
    const hasChildren = children !== undefined && children !== null;
    const isNumeric = typeof count === "number";
    const isZero = isNumeric && count === 0;

    // Hide when count is 0 and showZero is false
    if (isZero && !showZero && !dot) {
      return <>{children}</>;
    }

    // Compute display text
    let displayContent: ReactNode = null;
    if (dot) {
      // Dot mode — no content
    } else if (isNumeric) {
      if (count > overflowCount) {
        displayContent = `${overflowCount}+`;
      } else {
        displayContent = String(count);
      }
    } else if (count !== undefined && count !== null) {
      displayContent = count;
    }

    // ── Badge element ────────────────────────────────────────────────
    const badgeStyle: CSSProperties = { ...style };
    if (color) {
      badgeStyle.backgroundColor = color;
    }
    if (offset) {
      const [x, y] = offset;
      badgeStyle.transform = `translate(calc(50% + ${x}px), calc(-50% + ${y}px))`;
    }

    const badgeClasses = [
      styles.badgeBase,
      !hasChildren ? styles.standalonePosition : styles.supPosition,
      dot ? styles.supDot : undefined,
      !dot ? (size === "small" ? styles.supCountSmall : styles.supCount) : undefined,
      size === "small" ? styles.supSmall : undefined,
      className,
    ].filter(Boolean).join(" ");

    const badge = (dot || displayContent !== null) ? (
      <sup
        ref={ref}
        className={badgeClasses}
        style={badgeStyle}
        title={title}
      >
        {dot ? null : displayContent}
      </sup>
    ) : null;

    // ── Standalone (no children) ─────────────────────────────────────
    if (!hasChildren) {
      return badge;
    }

    // ── Wrapped ──────────────────────────────────────────────────────
    return (
      <span className={styles.wrapper}>
        {children}
        {badge}
      </span>
    );
  },
);

// ── Ribbon ────────────────────────────────────────────────────────────

const Ribbon = forwardRef<HTMLDivElement, RibbonProps>(
  function Ribbon(
    {
      text,
      color = "red",
      placement = "end",
      children,
      style,
      className,
    },
    ref,
  ) {
    const styles = useStyles();

    const isPreset = color in RIBBON_PRESET_COLORS;
    const bgColor = isPreset ? RIBBON_PRESET_COLORS[color as RibbonPresetColor] : color;

    const ribbonStyle: CSSProperties = {
      ...style,
      backgroundColor: bgColor,
    };
    // The folded part sits in shadow — blend toward black so it reads as
    // the back of the ribbon rather than a flat extension of the banner.
    const foldColor = `color-mix(in srgb, ${bgColor} 72%, #000)`;
    const cornerStyle: CSSProperties = {
      borderStyle: "solid",
      // Fold hangs BELOW the ribbon and OUTSIDE the card frame.
      // end: right end, tip up-left (points back toward the card).
      // start: left end, tip up-right (points back toward the card).
      borderWidth: placement === "start" ? "0 8px 8px 0" : "0 0 8px 8px",
      borderTopColor: "transparent",
      borderBottomColor: "transparent",
      borderLeftColor: placement === "end" ? foldColor : "transparent",
      borderRightColor: placement === "start" ? foldColor : "transparent",
    };

    const ribbonClasses = [
      styles.ribbonBase,
      placement === "start" ? styles.ribbonStart : styles.ribbonEnd,
      className,
    ].filter(Boolean).join(" ");

    const cornerClasses = [
      styles.ribbonCorner,
      placement === "start" ? styles.ribbonCornerStart : styles.ribbonCornerEnd,
    ].filter(Boolean).join(" ");

    return (
      <div ref={ref} className={styles.ribbonWrapper}>
        {children}
        <div className={ribbonClasses} style={ribbonStyle}>
          {text}
          <div className={cornerClasses} style={cornerStyle} />
        </div>
      </div>
    );
  },
);

// Attach Ribbon as Badge.Ribbon
const CompoundedBadge = Object.assign(Badge, { Ribbon });
export { CompoundedBadge as Badge };
