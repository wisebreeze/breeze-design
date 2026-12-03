/**
 * BreezeNotification — global, stackable notification cards.
 *
 * Same portal + animation + imperative-context approach as Toast, but the
 * card is wider and holds more: a header row (icon + title + meta + close),
 * a description, an arbitrary `content` slot (lists, code, custom nodes),
 * and a footer with multiple action buttons. Use it where a toast is too
 * small — download progress with a file list, multi-action confirmations,
 * rich error reports, etc.
 *
 * API (via useNotification()):
 *   notify.show({ title, description, content, actions: [...] })
 *   notify.success("Saved")
 *   notify.error({ title, description, duration: 0 })
 *   notify.dismiss(id)
 *   notify.clear()
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import {
  InfoCircleRegular,
  CheckmarkCircleRegular,
  WarningCircleRegular,
  DismissCircleRegular,
  DismissRegular,
} from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export type NotificationType =
  | "default"
  | "info"
  | "success"
  | "warning"
  | "error";

export type NotificationPlacement =
  | "top-left"
  | "top"
  | "top-right"
  | "bottom-left"
  | "bottom"
  | "bottom-right";

export interface NotificationAction {
  /** Button label (text or any node). */
  label: ReactNode;
  onClick: () => void;
  /** "primary" renders in brand colour. Default "default". */
  type?: "default" | "primary";
}

export interface NotificationOptions {
  /** Headline. */
  title?: ReactNode;
  /** Secondary line under the title. */
  description?: ReactNode;
  /** Arbitrary rich content below the description (lists, code, custom). */
  content?: ReactNode;
  type?: NotificationType;
  /** Auto-dismiss ms. 0 = sticky. Falls back to provider default. */
  duration?: number;
  /** Show the close button. Default true. */
  closable?: boolean;
  /** Override the status icon. Pass null to hide. */
  icon?: ReactNode | null;
  /** Small meta text on the header right (timestamp, "3m ago"). */
  meta?: ReactNode;
  /** Footer action buttons. */
  actions?: NotificationAction[];
  className?: string;
  style?: CSSProperties;
}

export interface NotificationApi {
  show: (content: ReactNode | NotificationOptions) => string;
  info: (content: ReactNode | NotificationOptions) => string;
  success: (content: ReactNode | NotificationOptions) => string;
  warning: (content: ReactNode | NotificationOptions) => string;
  error: (content: ReactNode | NotificationOptions) => string;
  dismiss: (id: string) => void;
  clear: () => void;
}

export interface NotificationProviderProps {
  children: ReactNode;
  placement?: NotificationPlacement;
  /** Max simultaneous cards. Default 5. */
  maxCount?: number;
  /** Default auto-dismiss ms. 0 = sticky. Default 4500. */
  duration?: number;
  /** Show the shrinking progress bar. Default false. */
  showProgress?: boolean;
  /** Gap between stacked cards (px). Default 12. */
  gap?: number;
  /** Offset from the viewport edge (px). Default 24. */
  offset?: number;
}

interface InternalItem extends Required<Pick<NotificationOptions, "type" | "duration" | "closable">> {
  id: string;
  title?: ReactNode;
  description?: ReactNode;
  content?: ReactNode;
  icon?: ReactNode | null;
  meta?: ReactNode;
  actions?: NotificationAction[];
  className?: string;
  style?: CSSProperties;
  closing?: boolean;
}

// ── Helpers ───────────────────────────────────────────────────────────

const DEFAULT_DURATION = 4500;

function normalize(input: ReactNode | NotificationOptions, type: NotificationType): { opts: NotificationOptions; content: ReactNode | undefined } {
  if (input !== null && typeof input === "object" && !Array.isArray(input) && ("title" in input || "description" in input || "content" in input || "type" in input || "actions" in input || "duration" in input)) {
    const o = input as NotificationOptions;
    return { opts: { ...o, type: o.type ?? type }, content: undefined };
  }
  // bare ReactNode → title
  return { opts: { title: input as ReactNode, type }, content: undefined };
}

const STATUS_ICON: Record<NotificationType, ReactNode | undefined> = {
  default: undefined,
  info: <InfoCircleRegular />,
  success: <CheckmarkCircleRegular />,
  warning: <WarningCircleRegular />,
  error: <DismissCircleRegular />,
};

const STATUS_COLOR: Record<NotificationType, string> = {
  default: "var(--breeze-brand)",
  info: "var(--breeze-info)",
  success: "var(--breeze-success)",
  warning: "var(--breeze-warning)",
  error: "var(--breeze-danger)",
};

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  container: {
    position: "fixed",
    zIndex: 1100,
    display: "flex",
    pointerEvents: "none",
  },
  card: {
    pointerEvents: "auto",
    position: "relative",
    display: "flex",
    flexDirection: "column",
    minWidth: "340px",
    maxWidth: "460px",
    backgroundColor: breeze.color.card,
    border: `1px solid ${breeze.color.stroke}`,
    borderRadius: breeze.radius.lg,
    boxShadow: breeze.shadow.lg,
    overflow: "hidden",
    fontFamily: breeze.font.family,
    animationDuration: "0.24s",
    animationTimingFunction: breeze.ease.out,
    animationFillMode: "both",
  },
  enterTop: {
    animationName: {
      from: { opacity: "0", transform: "translateY(-12px) scale(0.98)" },
      to: { opacity: "1", transform: "translateY(0) scale(1)" },
    },
  },
  enterBottom: {
    animationName: {
      from: { opacity: "0", transform: "translateY(12px) scale(0.98)" },
      to: { opacity: "1", transform: "translateY(0) scale(1)" },
    },
  },
  enterLeft: {
    animationName: {
      from: { opacity: "0", transform: "translateX(-12px) scale(0.98)" },
      to: { opacity: "1", transform: "translateX(0) scale(1)" },
    },
  },
  enterRight: {
    animationName: {
      from: { opacity: "0", transform: "translateX(12px) scale(0.98)" },
      to: { opacity: "1", transform: "translateX(0) scale(1)" },
    },
  },
  closing: {
    animationName: {
      from: { opacity: "1", transform: "scale(1)" },
      to: { opacity: "0", transform: "scale(0.96)" },
    },
    animationDuration: "0.2s",
    animationFillMode: "forwards",
  },
  accent: {
    position: "absolute",
    left: "0",
    top: "0",
    bottom: "0",
    width: "3px",
  },
  header: {
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
    padding: "14px 14px 0 16px",
  },
  iconWrap: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "20px",
    height: "20px",
    fontSize: "16px",
    marginTop: "2px",
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
  title: {
    margin: "0",
    fontSize: breeze.text.base,
    fontWeight: breeze.weight.semibold,
    lineHeight: "1.4",
    color: breeze.color.text,
  },
  meta: {
    flexShrink: 0,
    fontSize: breeze.text.xs,
    color: breeze.color.text3,
    marginTop: "2px",
  },
  close: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "24px",
    height: "24px",
    border: "none",
    backgroundColor: "transparent",
    color: breeze.color.text3,
    cursor: "pointer",
    borderRadius: breeze.radius.sm,
    transitionProperty: "background-color, color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": {
      backgroundColor: breeze.color.surface2,
      color: breeze.color.text,
    },
    fontSize: "14px",
  },
  body: {
    padding: "6px 16px 0 16px",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  description: {
    margin: "0",
    fontSize: breeze.text.sm,
    lineHeight: "1.5",
    color: breeze.color.text2,
  },
  content: {
    fontSize: breeze.text.sm,
    color: breeze.color.text2,
  },
  footer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: "8px",
    padding: "12px 16px 14px 16px",
  },
  actionBtn: {
    border: `1px solid ${breeze.color.stroke}`,
    backgroundColor: "transparent",
    color: breeze.color.text,
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    fontWeight: breeze.weight.medium,
    lineHeight: "1",
    padding: "6px 14px",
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
  actionPrimary: {
    backgroundColor: breeze.color.brand,
    border: `1px solid ${breeze.color.brand}`,
    color: breeze.color.textOnBrand,
    ":hover": {
      backgroundColor: breeze.color.brandHover,
      border: `1px solid ${breeze.color.brandHover}`,
    },
  },
  progress: {
    height: "2px",
    backgroundColor: breeze.color.stroke,
    transformOrigin: "left center",
    animationName: {
      from: { transform: "scaleX(1)" },
      to: { transform: "scaleX(0)" },
    },
    animationTimingFunction: "linear",
    animationFillMode: "forwards",
  },
  progressPaused: {
    animationPlayState: "paused",
  },
});

// ── Context ───────────────────────────────────────────────────────────

const NotificationContext = createContext<NotificationApi | null>(null);

// ── Provider ──────────────────────────────────────────────────────────

export function NotificationProvider({
  children,
  placement = "top-right",
  maxCount = 5,
  duration = DEFAULT_DURATION,
  showProgress = false,
  gap = 12,
  offset = 24,
}: NotificationProviderProps) {
  const [items, setItems] = useState<InternalItem[]>([]);
  const idCounter = useRef(0);
  const timers = useRef<Map<string, number>>(new Map());

  const clearTimer = useCallback((id: string) => {
    const t = timers.current.get(id);
    if (t !== undefined) {
      window.clearTimeout(t);
      timers.current.delete(id);
    }
  }, []);

  const dismiss = useCallback((id: string) => {
    clearTimer(id);
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, closing: true } : it)),
    );
    // unmount after exit animation
    window.setTimeout(() => {
      setItems((prev) => prev.filter((it) => it.id !== id));
    }, 220);
  }, [clearTimer]);

  const push = useCallback(
    (content: ReactNode | NotificationOptions, forcedType?: NotificationType) => {
      const { opts } = normalize(content, forcedType ?? "default");
      const id = `nf-${++idCounter.current}`;
      const item: InternalItem = {
        id,
        title: opts.title,
        description: opts.description,
        content: opts.content,
        type: opts.type ?? "default",
        duration: opts.duration ?? duration,
        closable: opts.closable ?? true,
        icon: opts.icon,
        meta: opts.meta,
        actions: opts.actions,
        className: opts.className,
        style: opts.style,
      };

      setItems((prev) => {
        const next = [...prev, item];
        // Enforce maxCount against active (non-closing) items only, so that
        // items playing their exit animation don't keep occupying a slot
        // while new ones are pushed in rapidly.
        const active = next.filter((it) => !it.closing);
        if (active.length > maxCount) {
          const dropId = active[0]?.id;
          if (dropId) {
            clearTimer(dropId);
            // Mark the oldest active item as closing; it is removed from the
            // DOM after the exit animation finishes.
            const mapped = next.map((it) =>
              it.id === dropId ? { ...it, closing: true } : it,
            );
            // Schedule the actual unmount.
            window.setTimeout(() => {
              setItems((p) => p.filter((it) => it.id !== dropId));
            }, 220);
            return mapped;
          }
        }
        return next;
      });

      if (item.duration > 0) {
        const t = window.setTimeout(() => dismiss(id), item.duration);
        timers.current.set(id, t);
      }
      return id;
    },
    [duration, maxCount, clearTimer, dismiss],
  );

  const clear = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current.clear();
    setItems((prev) => prev.map((it) => ({ ...it, closing: true })));
    window.setTimeout(() => setItems([]), 220);
  }, []);

  useEffect(() => {
    return () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current.clear();
    };
  }, []);

  const api = useMemo<NotificationApi>(
    () => ({
      show: (c) => push(c, "default"),
      info: (c) => push(c, "info"),
      success: (c) => push(c, "success"),
      warning: (c) => push(c, "warning"),
      error: (c) => push(c, "error"),
      dismiss,
      clear,
    }),
    [push, dismiss, clear],
  );

  const styles = useStyles();

  const containerStyle = useMemo<CSSProperties>(() => {
    const isTop = placement.startsWith("top");
    const isBottom = placement.startsWith("bottom");
    const isLeft = placement.endsWith("left");
    const isRight = placement.endsWith("right");
    const s: CSSProperties = {};
    if (isTop) {
      s.top = offset;
      s.flexDirection = "column";
    }
    if (isBottom) {
      s.bottom = offset;
      s.flexDirection = "column-reverse";
    }
    if (isLeft) s.left = offset;
    if (isRight) s.right = offset;
    if (placement === "top" || placement === "bottom") {
      s.left = "50%";
      s.transform = "translateX(-50%)";
    }
    s.gap = gap;
    return s;
  }, [placement, offset, gap]);

  const enterClass =
    placement.startsWith("top") ? styles.enterTop
      : placement.startsWith("bottom") ? styles.enterBottom
      : placement.endsWith("left") ? styles.enterLeft
      : styles.enterRight;

  return (
    <NotificationContext.Provider value={api}>
      {children}
      {createPortal(
        <div className={styles.container} style={containerStyle}>
          {items.map((item) => (
            <NotificationCard
              key={item.id}
              item={item}
              enterClass={enterClass}
              showProgress={showProgress && item.duration > 0}
              onDismiss={() => dismiss(item.id)}
            />
          ))}
        </div>,
        document.body,
      )}
    </NotificationContext.Provider>
  );
}

// ── Card ──────────────────────────────────────────────────────────────

function NotificationCard({
  item,
  enterClass,
  showProgress,
  onDismiss,
}: {
  item: InternalItem;
  enterClass: string;
  showProgress: boolean;
  onDismiss: () => void;
}) {
  const styles = useStyles();
  const [paused, setPaused] = useState(false);

  const accentColor = STATUS_COLOR[item.type];
  const icon = item.icon === undefined ? STATUS_ICON[item.type] : item.icon;

  return (
    <div
      className={[
        styles.card,
        enterClass,
        item.closing ? styles.closing : "",
        item.className ?? "",
      ].join(" ")}
      style={item.style}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className={styles.accent} style={{ backgroundColor: accentColor }} />

      <div className={styles.header}>
        {icon !== null && icon !== undefined ? (
          <span className={styles.iconWrap} style={{ color: accentColor }}>
            {icon}
          </span>
        ) : (
          <span className={styles.iconWrap} aria-hidden="true" />
        )}
        <div className={styles.titleWrap}>
          {item.title !== undefined && <div className={styles.title}>{item.title}</div>}
        </div>
        {item.meta !== undefined && <span className={styles.meta}>{item.meta}</span>}
        {item.closable && (
          <button
            type="button"
            className={styles.close}
            aria-label="Close"
            onClick={onDismiss}
          >
            <DismissRegular />
          </button>
        )}
      </div>

      {(item.description !== undefined || item.content !== undefined) && (
        <div className={styles.body}>
          {item.description !== undefined && (
            <div className={styles.description}>{item.description}</div>
          )}
          {item.content !== undefined && (
            <div className={styles.content}>{item.content}</div>
          )}
        </div>
      )}

      {item.actions && item.actions.length > 0 && (
        <div className={styles.footer}>
          {item.actions.map((action, i) => (
            <button
              key={i}
              type="button"
              className={[
                styles.actionBtn,
                action.type === "primary" ? styles.actionPrimary : "",
              ].join(" ")}
              onClick={() => {
                action.onClick();
                onDismiss();
              }}
            >
              {action.label}
            </button>
          ))}
        </div>
      )}

      {showProgress && (
        <div
          className={[
            styles.progress,
            paused ? styles.progressPaused : "",
          ].join(" ")}
          style={{ animationDuration: `${item.duration}ms` }}
        />
      )}
    </div>
  );
}

// ── Hook ──────────────────────────────────────────────────────────────

/**
 * Access the notification API. Must be called inside a <NotificationProvider>.
 *
 * @example
 * const notify = useNotification();
 * notify.success("Saved");
 * notify.error({ title: "Upload failed", description: "…", duration: 0 });
 */
export function useNotification(): NotificationApi {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotification must be used within a <NotificationProvider>");
  }
  return ctx;
}
