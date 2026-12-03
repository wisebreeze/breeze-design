/**
 * BreezeEmpty — placeholder for empty / no-data states.
 *
 * A lightweight centred block: an illustration or icon, a title, a short
 * description, and an optional action button. Drop it inside a Card, a
 * table cell, a Drawer body, or anywhere that would otherwise show an
 * awkward blank space when there is nothing to render.
 *
 * Unlike Result (which is for operation outcomes with status presets),
 * Empty is intentionally minimal — just "there's nothing here yet".
 */

import { type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { Button } from "./Button";

// ── Types ─────────────────────────────────────────────────────────────

export interface EmptyProps {
  /** Illustration / icon node. Defaults to a simple "no content" box. */
  icon?: ReactNode;
  /** Emphasised title line. Default "No data". */
  title?: ReactNode;
  /** Secondary description below the title. */
  description?: ReactNode;
  /** Action button label. When set, a default-styled button is rendered. */
  actionText?: ReactNode;
  /** Fired when the action button is clicked. */
  onAction?: () => void;
  /** Use a primary-styled action button. Default false. */
  actionPrimary?: boolean;
  /** Custom action node — takes precedence over actionText + onAction. */
  action?: ReactNode;
  /** Vertical size of the empty block. Default "md". */
  size?: "sm" | "md" | "lg";
  className?: string;
  style?: CSSProperties;
}

// ── Styles ────────────────────────────────────────────────────────────

const SIZE_METRICS = {
  sm: { icon: 48, gap: "8px", title: breeze.text.sm, pad: "24px 0" },
  md: { icon: 64, gap: "12px", title: breeze.text.base, pad: "40px 0" },
  lg: { icon: 96, gap: "16px", title: breeze.text.lg, pad: "64px 0" },
} as const;

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "100%",
    textAlign: "center",
    color: breeze.color.text2,
    fontFamily: breeze.font.family,
  },
  iconWrap: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: breeze.color.text3,
    opacity: "0.7",
  },
  title: {
    margin: "0",
    fontWeight: breeze.weight.medium,
    color: breeze.color.text2,
  },
  description: {
    margin: "0",
    fontSize: breeze.text.sm,
    color: breeze.color.text3,
    lineHeight: "1.5",
    maxWidth: "320px",
  },
  action: {
    marginTop: "4px",
  },
});

// ── Default icon (a simple dashed box with a slash) ───────────────────

function DefaultEmptyIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="10" y="14" width="44" height="36" rx="4" strokeDasharray="4 4" />
      <path d="M20 32h24" />
      <path d="M40 26l6 6-6 6" />
    </svg>
  );
}

// ── Component ─────────────────────────────────────────────────────────

export function Empty({
  icon,
  title = "No data",
  description,
  actionText,
  onAction,
  actionPrimary = false,
  action,
  size = "md",
  className,
  style,
}: EmptyProps) {
  const styles = useStyles();
  const m = SIZE_METRICS[size];

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      style={{ gap: m.gap, padding: m.pad, ...style }}
    >
      <div className={styles.iconWrap} style={{ width: m.icon, height: m.icon }}>
        {icon ?? <DefaultEmptyIcon size={m.icon} />}
      </div>
      {title !== undefined && (
        <div className={styles.title} style={{ fontSize: m.title }}>
          {title}
        </div>
      )}
      {description !== undefined && (
        <div className={styles.description}>{description}</div>
      )}
      {(action ?? actionText) && (
        <div className={styles.action}>
          {action ?? (
            <Button
              size="sm"
              variant={actionPrimary ? "primary" : "default"}
              onClick={onAction}
            >
              {actionText}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
