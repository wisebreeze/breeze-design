/**
 * BreezeBadge — small status pill.
 *
 * Native Breeze component. Variants map to the status color tokens.
 * Used for version channel labels (release / preview / april / old),
 * mod category tags, etc.
 */

import { type ReactNode } from "react";
import { makeStyles } from "@fluentui/react-components";
import { breeze } from "./tokens";

const useStyles = makeStyles({
  root: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "3px 8px",
    borderRadius: breeze.radius.sm,
    fontSize: breeze.text.xs,
    fontWeight: breeze.weight.bold,
    letterSpacing: "0.02em",
    flexShrink: 0,
    whiteSpace: "nowrap",
  },
  brand: { backgroundColor: breeze.color.brandSoft, color: breeze.color.brand },
  success: { backgroundColor: breeze.color.successSoft, color: breeze.color.success },
  warning: { backgroundColor: breeze.color.warningSoft, color: breeze.color.warning },
  danger: { backgroundColor: breeze.color.dangerSoft, color: breeze.color.danger },
  accent: { backgroundColor: breeze.color.accentSoft, color: breeze.color.accent },
  neutral: { backgroundColor: breeze.color.surface2, color: breeze.color.text2 },
});

export type BadgeVariant = "brand" | "success" | "warning" | "danger" | "accent" | "neutral";

export interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export function Badge({
  children,
  variant = "neutral",
  className,
}: BadgeProps) {
  const styles = useStyles();
  return (
    <span className={`${styles.root} ${styles[variant]} ${className ?? ""}`}>
      {children}
    </span>
  );
}
