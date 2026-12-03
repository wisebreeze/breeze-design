/**
 * BreezeResult — feedback outcome page block.
 *
 * Used for the result of an operation (submit, payment, import) or for
 * error/empty states (404, 403, 500, network failure). Centred layout:
 * a large status icon, a title, a secondary description, and an optional
 * row of action buttons. Extra content can be dropped in below the actions
 * via the `extra` slot (e.g. a detail card, a steps list, a retry log).
 *
 * Presets: `status` picks a built-in icon + colour pair. Pass `icon` to
 * override the glyph entirely, or `icon` + no `status` for a fully custom
 * result.
 */

import { type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import {
  CheckmarkCircleRegular,
  DismissCircleRegular,
  InfoCircleRegular,
  WarningCircleRegular,
} from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export type ResultStatus =
  | "success"
  | "error"
  | "info"
  | "warning"
  | "404"
  | "403"
  | "500";

export interface ResultAction {
  /** Button label. */
  label: ReactNode;
  /** "primary" fills the button with the brand colour; "default" is outlined. */
  type?: "primary" | "default";
  onClick?: () => void;
}

export interface ResultProps {
  /** Preset status — picks a built-in icon + colour. */
  status?: ResultStatus;
  /** Override the built-in icon. Takes precedence over `status`. */
  icon?: ReactNode;
  /** Emphasised title line. */
  title?: ReactNode;
  /** Secondary description below the title. */
  subTitle?: ReactNode;
  /** Action buttons rendered below the content. */
  actions?: ResultAction[];
  /** Extra content below the actions (detail card, steps, log, …). */
  extra?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

// ── Presets ───────────────────────────────────────────────────────────

const PRESET: Record<
  ResultStatus,
  { icon: ReactNode; color: string }
> = {
  success: { icon: <CheckmarkCircleRegular />, color: "var(--breeze-success)" },
  error: { icon: <DismissCircleRegular />, color: "var(--breeze-danger)" },
  info: { icon: <InfoCircleRegular />, color: "var(--breeze-info)" },
  warning: { icon: <WarningCircleRegular />, color: "var(--breeze-warning)" },
  "404": { icon: <NotFoundGlyph />, color: "var(--breeze-text-3)" },
  "403": { icon: <ForbiddenGlyph />, color: "var(--breeze-warning)" },
  "500": { icon: <ServerErrorGlyph />, color: "var(--breeze-danger)" },
};

// ── Inline glyphs for HTTP error presets ──────────────────────────────
// Drawn in a 20×20 viewBox, stroked with currentColor so they tint with
// the preset colour. Kept local so the icon set stays self-contained.

function NotFoundGlyph() {
  return (
    <svg width="1em" height="1em" viewBox="0 0 20 20" fill="none"
      stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg">
      <circle cx="10" cy="10" r="7.5" />
      <path d="M7.6 7.6l4.8 4.8M12.4 7.6l-4.8 4.8" />
    </svg>
  );
}

function ForbiddenGlyph() {
  return (
    <svg width="1em" height="1em" viewBox="0 0 20 20" fill="none"
      stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg">
      <circle cx="10" cy="10" r="7.5" />
      <path d="M5.8 5.8l8.4 8.4" />
    </svg>
  );
}

function ServerErrorGlyph() {
  return (
    <svg width="1em" height="1em" viewBox="0 0 20 20" fill="none"
      stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg">
      <rect x="3.5" y="4" width="13" height="5" rx="1.2" />
      <rect x="3.5" y="11" width="13" height="5" rx="1.2" />
      <path d="M6.5 6.5h.01M6.5 13.5h.01" />
    </svg>
  );
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    padding: "40px 24px",
    fontFamily: breeze.font.family,
  },
  iconWrap: {
    fontSize: "64px",
    lineHeight: 1,
    marginBottom: "20px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    margin: "0 0 8px",
    fontSize: breeze.text.xxl,
    fontWeight: breeze.weight.semibold,
    lineHeight: 1.3,
    color: breeze.color.text,
  },
  subTitle: {
    margin: "0 0 28px",
    fontSize: breeze.text.base,
    lineHeight: 1.6,
    color: breeze.color.text2,
    maxWidth: "480px",
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: "12px",
    marginBottom: 0,
  },
  actionBtn: {
    border: `1px solid ${breeze.color.stroke}`,
    backgroundColor: "transparent",
    color: breeze.color.text,
    fontFamily: breeze.font.family,
    fontSize: breeze.text.base,
    fontWeight: breeze.weight.medium,
    lineHeight: "1",
    padding: "8px 20px",
    borderRadius: breeze.radius.sm,
    cursor: "pointer",
    transitionProperty: "background-color, border-color, color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": {
      backgroundColor: breeze.color.surface2,
      border: `1px solid ${breeze.color.strokeStrong}`,
    },
  },
  extra: {
    marginTop: "28px",
    width: "100%",
    maxWidth: "560px",
  },
});

// ── Component ─────────────────────────────────────────────────────────

export function Result({
  status = "info",
  icon,
  title,
  subTitle,
  actions,
  extra,
  className,
  style,
}: ResultProps) {
  const styles = useStyles();
  const preset = PRESET[status];
  const resolvedIcon = icon ?? preset.icon;
  const color = preset.color;

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      style={style}
    >
      <div className={styles.iconWrap} style={{ color }}>
        {resolvedIcon}
      </div>
      {title !== undefined && <div className={styles.title}>{title}</div>}
      {subTitle !== undefined && <div className={styles.subTitle}>{subTitle}</div>}
      {actions && actions.length > 0 && (
        <div className={styles.actions}>
          {actions.map((action, i) => {
            const isPrimary = action.type === "primary";
            return (
              <button
                key={i}
                type="button"
                className={styles.actionBtn}
                style={
                  isPrimary
                    ? {
                        backgroundColor: breeze.color.brand,
                        border: `1px solid ${breeze.color.brand}`,
                        color: breeze.color.textOnBrand,
                      }
                    : undefined
                }
                onClick={action.onClick}
                onMouseEnter={(e) => {
                  if (isPrimary) {
                    e.currentTarget.style.backgroundColor = breeze.color.brandHover;
                    e.currentTarget.style.borderColor = breeze.color.brandHover;
                  }
                }}
                onMouseLeave={(e) => {
                  if (isPrimary) {
                    e.currentTarget.style.backgroundColor = breeze.color.brand;
                    e.currentTarget.style.borderColor = breeze.color.brand;
                  }
                }}
              >
                {action.label}
              </button>
            );
          })}
        </div>
      )}
      {extra !== undefined && <div className={styles.extra}>{extra}</div>}
    </div>
  );
}
