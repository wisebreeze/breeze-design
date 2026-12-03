/**
 * Card — surface container with optional padding and shadow.
 *
 * A native Breeze component (no Fluent UI dependency). Uses Breeze tokens
 * for background, border, radius, and shadow. Meant for content blocks
 * like mod cards, version cards, settings sections.
 */

import { type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

const useStyles = makeStyles({
  root: {
    backgroundColor: breeze.color.card,
    borderRadius: breeze.radius.lg,
    boxShadow: breeze.shadow.sm,
    transitionProperty: "background-color, box-shadow, transform",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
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
  /** Inner padding scale. Default md. */
  padding?: "none" | "sm" | "md" | "lg";
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
}

export function Card({
  children,
  interactive = false,
  bordered = false,
  padding = "md",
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
  return (
    <div
      className={`${styles.root} ${interactive ? styles.interactive : ""} ${bordered ? styles.bordered : ""} ${padClass} ${className ?? ""}`}
      style={style}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
