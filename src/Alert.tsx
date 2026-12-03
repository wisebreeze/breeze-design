/**
 * BreezeAlert — inline page-level notice.
 *
 * Five semantic types, each mapped to a status token family so the surface,
 * border, and icon always come from one hue:
 *
 *   - info    : brand tint       (neutral information)
 *   - default : neutral grey     (plain notice, no semantic color)
 *   - success : green tint
 *   - warning : amber tint
 *   - error   : red tint
 *
 * Layout: icon | (title + description) | action | close. With no `title` the
 * content renders as a single line and picks up the stronger text color, so a
 * one-liner doesn't look like a muted caption.
 *
 * Closable behavior is self-contained: clicking the close button fades the
 * alert out (a soft scale-down, no squeeze) and fires `onClose`; the node is
 * unmounted once the animation ends. To keep one visible, either omit
 * `closable` or remount it with a new `key`.
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import {
  CheckmarkCircleRegular,
  DismissCircleRegular,
  DismissRegular,
  InfoCircleRegular,
  WarningCircleRegular,
} from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export type AlertType = "info" | "default" | "success" | "warning" | "error";

export interface AlertProps {
  /** Semantic type — drives surface, border, and icon color. */
  type?: AlertType;
  /** Emphasized first line. Omit for a single-line notice. */
  title?: ReactNode;
  /** Secondary line below the title. */
  description?: ReactNode;
  /** Single-line content when `title` is not used. */
  children?: ReactNode;
  /** Replace the built-in status icon. */
  icon?: ReactNode;
  /** Hide the icon entirely. */
  showIcon?: boolean;
  /** Show a close button; the alert hides itself when clicked. */
  closable?: boolean;
  /** Custom close glyph. */
  closeIcon?: ReactNode;
  /** Called after the close button is pressed. */
  onClose?: () => void;
  /** Trailing slot — put a Button or Link here. */
  action?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

// ── Styles ────────────────────────────────────────────────────────────

/** Matches `--breeze-duration-fast` (120ms). */
const CLOSE_DURATION = 120;

const useStyles = makeStyles({
  root: {
    display: "flex",
    alignItems: "flex-start",
    gap: "8px",
    padding: "8px 12px",
    borderRadius: breeze.radius.md,
    border: "1px solid transparent",
    boxSizing: "border-box",
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    lineHeight: "20px",
    color: breeze.color.text,
  },
  /**
   * Exit: fade + a barely-there shrink, matching how the dropdown panels
   * close. Nothing is clipped or squeezed — the alert keeps its full size
   * while it dissolves, then unmounts.
   */
  closing: {
    "&&": {
      animationName: {
        from: { opacity: "1", transform: "scale(1)" },
        to: { opacity: "0", transform: "scale(0.97)" },
      },
      animationDuration: breeze.duration.fast,
      animationTimingFunction: breeze.ease.standard,
      // Hold the last frame until the unmount timer fires, otherwise the
      // alert pops back to full opacity for a frame.
      animationFillMode: "forwards",
      transformOrigin: "center center",
      pointerEvents: "none",
      "@media (prefers-reduced-motion: reduce)": {
        animationDuration: "0ms",
      },
    },
  },

  // ── Type surfaces ────────────────────────────────────────────────
  typeInfo: {
    backgroundColor: breeze.color.brandSoft,
    border: `1px solid color-mix(in srgb, ${breeze.color.brand} 24%, transparent)`,
  },
  typeDefault: {
    backgroundColor: breeze.color.surface2,
    border: `1px solid ${breeze.color.stroke}`,
  },
  typeSuccess: {
    backgroundColor: breeze.color.successSoft,
    border: `1px solid color-mix(in srgb, ${breeze.color.success} 28%, transparent)`,
  },
  typeWarning: {
    backgroundColor: breeze.color.warningSoft,
    border: `1px solid color-mix(in srgb, ${breeze.color.warning} 32%, transparent)`,
  },
  typeError: {
    backgroundColor: breeze.color.dangerSoft,
    border: `1px solid color-mix(in srgb, ${breeze.color.danger} 28%, transparent)`,
  },

  // ── Parts ────────────────────────────────────────────────────────
  icon: {
    display: "inline-flex",
    alignItems: "center",
    flexShrink: 0,
    // Nudge down so the 16px glyph optically centers on a 20px text line.
    marginTop: "2px",
    fontSize: "16px",
  },
  iconInfo: { color: breeze.color.brand },
  iconDefault: { color: breeze.color.text2 },
  iconSuccess: { color: breeze.color.success },
  iconWarning: { color: breeze.color.warning },
  iconError: { color: breeze.color.danger },

  content: {
    flex: "1",
    minWidth: "0",
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
  title: {
    fontWeight: breeze.weight.semibold,
    color: breeze.color.text,
  },
  description: {
    color: breeze.color.text2,
  },
  /** Single-line content — stronger than a description. */
  body: {
    color: breeze.color.text,
    overflowWrap: "anywhere",
  },
  action: {
    flexShrink: 0,
    alignSelf: "center",
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
  },
  close: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: "20px",
    height: "20px",
    padding: 0,
    border: "none",
    borderRadius: breeze.radius.sm,
    backgroundColor: "transparent",
    color: breeze.color.text3,
    cursor: "pointer",
    fontSize: "12px",
    transitionProperty: "background-color, color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": {
      // Translucent chip built from the button's own (theme-aware) grey, so it
      // sits correctly on every tinted surface — a fixed grey would clash.
      backgroundColor: "color-mix(in srgb, currentColor 16%, transparent)",
      color: breeze.color.text,
    },
  },
});

const SURFACE: Record<AlertType, keyof ReturnType<typeof useStyles>> = {
  info: "typeInfo",
  default: "typeDefault",
  success: "typeSuccess",
  warning: "typeWarning",
  error: "typeError",
};

const ICON_COLOR: Record<AlertType, keyof ReturnType<typeof useStyles>> = {
  info: "iconInfo",
  default: "iconDefault",
  success: "iconSuccess",
  warning: "iconWarning",
  error: "iconError",
};

const DEFAULT_ICON: Record<AlertType, ReactNode> = {
  info: <InfoCircleRegular />,
  default: <InfoCircleRegular />,
  success: <CheckmarkCircleRegular />,
  warning: <WarningCircleRegular />,
  error: <DismissCircleRegular />,
};

// ── Component ─────────────────────────────────────────────────────────

export function Alert({
  type = "info",
  title,
  description,
  children,
  icon,
  showIcon = true,
  closable = false,
  closeIcon,
  onClose,
  action,
  className,
  style,
}: AlertProps) {
  const styles = useStyles();
  // open → closing (collapse + fade, still mounted) → closed (unmounted).
  const [phase, setPhase] = useState<"open" | "closing" | "closed">("open");
  const closeTimer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    },
    [],
  );

  const handleClose = useCallback(() => {
    onClose?.();
    setPhase("closing");
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setPhase("closed");
      closeTimer.current = undefined;
    }, CLOSE_DURATION + 20);
  }, [onClose]);

  if (phase === "closed") return null;

  const closing = phase === "closing";
  const body = children ?? description;
  const hasTitle = title !== undefined && title !== null;

  return (
    <div
      role={type === "error" || type === "warning" ? "alert" : "status"}
      aria-hidden={closing || undefined}
      className={[
        styles.root,
        styles[SURFACE[type]],
        closing && styles.closing,
        className,
      ].filter(Boolean).join(" ")}
      style={style}
    >
      {showIcon && (
        <span className={[styles.icon, styles[ICON_COLOR[type]]].join(" ")}>
          {icon ?? DEFAULT_ICON[type]}
        </span>
      )}

      <div className={styles.content}>
        {hasTitle ? (
          <>
            <div className={styles.title}>{title}</div>
            {body !== undefined && body !== null && body !== "" && (
              <div className={styles.description}>{body}</div>
            )}
          </>
        ) : (
          body !== undefined && body !== null && body !== "" && (
            <div className={styles.body}>{body}</div>
          )
        )}
      </div>

      {action && <div className={styles.action}>{action}</div>}

      {closable && (
        <button
          type="button"
          className={styles.close}
          aria-label="Close"
          onClick={handleClose}
        >
          {closeIcon ?? <DismissRegular />}
        </button>
      )}
    </div>
  );
}
