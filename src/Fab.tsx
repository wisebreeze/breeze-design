/**
 * BreezeFab — floating action button (MD3-aligned).
 *
 * Variants:
 *   - primary  : brand-colored fill, white text/icon (the default)
 *   - standard : surface-colored fill with subtle stroke, regular text
 *
 * Modes:
 *   - icon-only (default): 56px circle
 *   - extended (when `text` is set): pill-shaped, icon + label side by side
 *
 * The `visible` prop controls visibility with a smooth scale + opacity
 * transition — when false the button scales down to 0 and fades out,
 * when true it scales up to 1 and fades in.
 *
 * Usage:
 *   <Fab icon={<ArrowUpRegular />} visible={scrolled} onClick={scrollToTop} />
 *   <Fab icon={<AddRegular />} text="New" variant="primary" visible onClick={...} />
 */

import { forwardRef, useEffect, useState, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

export type FabVariant = "primary" | "standard";

const useStyles = makeStyles({
  root: {
    position: "fixed",
    bottom: "24px",
    right: "24px",
    zIndex: 100,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    columnGap: "8px",
    height: "56px",
    minWidth: "56px",
    paddingInline: "16px",
    borderRadius: breeze.radius.full,
    border: "none",
    cursor: "pointer",
    userSelect: "none",
    fontFamily: breeze.font.family,
    fontSize: breeze.text.md,
    fontWeight: breeze.weight.medium,
    lineHeight: "1",
    whiteSpace: "nowrap",
    boxShadow: breeze.shadow.lg,
    // Smooth the hover/active color + shadow + transform changes so they
    // don't snap. transform is also covered so :active scale eases.
    transitionProperty: "background-color, color, border-color, box-shadow, transform",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":active": {
      transform: "scale(0.92)",
    },
    ":focus-visible": {
      outline: `2px solid ${breeze.color.brand}`,
      outlineOffset: "2px",
    },
  },
  // Icon-only: circular (width = height = 56px, no horizontal padding).
  iconOnly: {
    width: "56px",
    minWidth: "56px",
    paddingInline: "0",
  },
  // ── Primary variant: brand fill ─────────────────────────────────────
  primary: {
    backgroundColor: breeze.color.brand,
    color: breeze.color.textOnBrand,
    ":hover": {
      backgroundColor: breeze.color.brandHover,
    },
    ":active": {
      backgroundColor: breeze.color.brandPressed,
    },
  },
  // ── Standard variant: surface fill + stroke ─────────────────────────
  standard: {
    backgroundColor: breeze.color.elevated,
    color: breeze.color.text,
    border: `1px solid ${breeze.color.stroke}`,
    ":hover": {
      backgroundColor: breeze.color.cardHover,
    },
    ":active": {
      backgroundColor: breeze.color.surface2,
    },
  },
  icon: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "24px",
    flexShrink: 0,
  },
  label: {
    fontSize: breeze.text.md,
    fontWeight: breeze.weight.medium,
  },
});

export interface FabProps {
  /** Icon element (typically a Fluent icon like <ArrowUpRegular />). */
  icon: ReactNode;
  /** Optional label text. When set, the FAB becomes an extended (pill) FAB. */
  text?: string;
  /** Visual style. primary = brand fill; standard = surface fill + stroke. */
  variant?: FabVariant;
  /** Whether the button is visible. Animates in/out on toggle. */
  visible: boolean;
  /** Click handler. */
  onClick: () => void;
  /** Accessibility label. */
  "aria-label": string;
  /** Override position. Default: fixed bottom-right. */
  style?: React.CSSProperties;
  className?: string;
}

export const Fab = forwardRef<HTMLButtonElement, FabProps>(function Fab(
  {
    icon,
    text,
    variant = "standard",
    visible,
    onClick,
    "aria-label": ariaLabel,
    style,
    className,
  },
  ref,
) {
  const styles = useStyles();
  const isIconOnly = !text;

  // Mount/unmount animation without framer-motion:
  // keep the button in the DOM for one transition cycle after `visible`
  // flips to false, so the exit animation can play.
  const [mounted, setMounted] = useState(visible);
  const [shown, setShown] = useState(visible);
  useEffect(() => {
    if (visible) {
      setMounted(true);
      // next frame: flip to shown so the enter transition runs
      const raf = requestAnimationFrame(() => setShown(true));
      return () => cancelAnimationFrame(raf);
    } else {
      setShown(false);
      const t = setTimeout(() => setMounted(false), 300);
      return () => clearTimeout(t);
    }
  }, [visible]);

  const classes = [
    styles.root,
    isIconOnly && styles.iconOnly,
    variant === "standard" ? styles.standard : styles.primary,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (!mounted) return null;

  return (
    <button
      ref={ref}
      type="button"
      className={classes}
      aria-label={ariaLabel}
      onClick={onClick}
      style={{
        ...style,
        transform: shown ? "scale(1)" : "scale(0)",
        opacity: shown ? 1 : 0,
        transition:
          "transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      <span className={styles.icon}>{icon}</span>
      {text && <span className={styles.label}>{text}</span>}
    </button>
  );
});
