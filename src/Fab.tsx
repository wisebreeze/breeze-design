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

import { forwardRef, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { makeStyles } from "@fluentui/react-components";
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
  const classes = [
    styles.root,
    isIconOnly && styles.iconOnly,
    variant === "standard" ? styles.standard : styles.primary,
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          ref={ref}
          type="button"
          className={classes}
          aria-label={ariaLabel}
          onClick={onClick}
          style={style}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className={styles.icon}>{icon}</span>
          {text && <span className={styles.label}>{text}</span>}
        </motion.button>
      )}
    </AnimatePresence>
  );
});
