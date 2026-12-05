/**
 * Card — surface container with optional header and padding.
 *
 * A native Breeze component (no Fluent UI dependency). Uses Breeze tokens
 * for background, border, radius, and shadow. Meant for content blocks
 * like mod cards, version cards, settings sections.
 *
 * Header: when `title` (or `titleIcon` / `extra`) is provided, a header bar
 * is rendered above the body. The header's left side holds an optional icon
 * (`titleIcon`) next to the title text; the right side holds an optional
 * `extra` slot for actions or status. The header is opt-in — without these
 * props the card is a plain surface, exactly as before.
 */

import { type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    backgroundColor: breeze.color.card,
    borderRadius: breeze.radius.lg,
    boxShadow: breeze.shadow.sm,
    transitionProperty: "background-color, box-shadow, transform",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
    overflow: "hidden",
  },
  interactive: {
    cursor: "pointer",
    ":hover": {
      backgroundColor: breeze.color.cardHover,
      boxShadow: breeze.shadow.md,
    },
    ":active": { transform: "scale(0.99)" },
  },
  bordered: {
    border: `1px solid ${breeze.color.stroke}`,
  },

  // ── Header ──────────────────────────────────────────────────────────
  header: {
    display: "flex",
    alignItems: "center",
    columnGap: "8px",
    paddingInline: breeze.space.md,
    paddingBlock: "10px",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    backgroundColor: breeze.color.surface2,
    flexShrink: 0,
  },
  headerIcon: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    color: breeze.color.text2,
    fontSize: "16px",
  },
  headerTitle: {
    flex: "1",
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    fontSize: breeze.text.sm,
    fontWeight: breeze.weight.semibold,
    color: breeze.color.text,
  },
  headerExtra: {
    display: "inline-flex",
    alignItems: "center",
    columnGap: "4px",
    flexShrink: 0,
    marginLeft: "auto",
  },

  // ── Body padding ────────────────────────────────────────────────────
  body: {
    flex: "1",
    minWidth: 0,
  },
  padSm: { padding: breeze.space.sm },
  padMd: { padding: breeze.space.md },
  padLg: { padding: breeze.space.lg },
  padNone: { padding: "0" },
});

export interface CardProps {
  children: ReactNode;
  /** Adds hover/active states for clickable cards. */
  interactive?: boolean;
  /** Shows a 1px stroke border. */
  bordered?: boolean;
  /** Inner padding scale for the body. Default md. */
  padding?: "none" | "sm" | "md" | "lg";
  /**
   * Header title text. When set (or when titleIcon / extra is set), a header
   * bar is rendered above the body. Omit for a plain surface card.
   */
  title?: ReactNode;
  /** Optional element on the left of the title — typically an icon. */
  titleIcon?: ReactNode;
  /** Optional elements on the right of the header — actions, status, etc. */
  extra?: ReactNode;
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
}

export function Card({
  children,
  interactive = false,
  bordered = false,
  padding = "md",
  title,
  titleIcon,
  extra,
  className,
  style,
  onClick,
}: CardProps) {
  const styles = useStyles();
  const padClass =
    padding === "sm" ? styles.padSm
    : padding === "lg" ? styles.padLg
    : padding === "none" ? styles.padNone
    : styles.padMd;

  const hasHeader = !!(title || titleIcon || extra);

  return (
    <div
      className={`${styles.root} ${interactive ? styles.interactive : ""} ${bordered ? styles.bordered : ""} ${className ?? ""}`}
      style={style}
      onClick={onClick}
    >
      {hasHeader && (
        <div className={styles.header}>
          {titleIcon && <span className={styles.headerIcon}>{titleIcon}</span>}
          {title && <span className={styles.headerTitle}>{title}</span>}
          {extra && <span className={styles.headerExtra}>{extra}</span>}
        </div>
      )}
      <div className={`${styles.body} ${padClass}`}>
        {children}
      </div>
    </div>
  );
}
