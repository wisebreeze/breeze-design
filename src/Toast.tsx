/**
 * BreezeToast — global, stackable toast notifications.
 *
 * Built on the same portal + animation approach as Tooltip/Dialog, but
 * driven by an imperative context API so any component can fire a toast
 * without lifting state.
 *
 * Features:
 *   - Six status variants (default / info / success / warning / error /
 *     loading), each with a matching icon + accent color (mirrors Alert's
 *     color mapping). Custom icon override per toast.
 *   - Stacking: multiple toasts queue in a corner container. `maxCount`
 *     caps the stack; the oldest is dismissed when exceeded. New toasts
 *     enter from the placement edge; dismissed ones play an exit anim
 *     before unmount.
 *   - Six placements (top-left / top / top-right / bottom-left / bottom /
 *     bottom-right). Default top-right.
 *   - Auto-dismiss with `duration` (0 = sticky, e.g. for loading). Pause
 *     on hover. Optional progress bar shrinks over the duration.
 *   - Optional action button + closable button.
 *   - Imperative API via `useToast()`:
 *       toast.show("Saved")            // string → title
 *       toast.success({ title, description, duration: 6000 })
 *       toast.error("Upload failed")
 *       toast.loading("Importing…")    // sticky; returns id
 *       toast.dismiss(id)
 *       toast.clear()
 *
 * Usage:
 *   <ToastProvider maxCount={5} placement="top-right">
 *     <App />
 *   </ToastProvider>
 *
 *   function App() {
 *     const toast = useToast();
 *     return <Button onClick={() => toast.success("Done!")}>Save</Button>;
 *   }
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  isValidElement,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import {
  CheckmarkCircleRegular,
  DismissCircleRegular,
  DismissRegular,
  InfoCircleRegular,
  SpinnerRegular,
  WarningCircleRegular,
} from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export type ToastType =
  | "default"
  | "info"
  | "success"
  | "warning"
  | "error"
  | "loading";

export type ToastPlacement =
  | "top-left"
  | "top"
  | "top-right"
  | "bottom-left"
  | "bottom"
  | "bottom-right";

/** Options accepted by every toast method. */
export interface ToastOptions {
  /** Primary text. When omitted, `description` becomes the body. */
  title?: ReactNode;
  /** Secondary text below the title. */
  description?: ReactNode;
  /** Status variant. Default "default". */
  type?: ToastType;
  /** Auto-dismiss ms. 0 = sticky. Provider default applies when omitted. */
  duration?: number;
  /** Show the close button. Default true (false for loading). */
  closable?: boolean;
  /** Custom icon; null hides the icon. */
  icon?: ReactNode | null;
  /** Action button on the right. */
  action?: { label: ReactNode; onClick: () => void };
  /** Custom class on the toast card. */
  className?: string;
  /** Custom style on the toast card. */
  style?: CSSProperties;
}

/** The imperative API returned by `useToast()`. */
export interface ToastApi {
  /** Show a toast. Accepts a string (→ title) or full options. Returns id. */
  show: (content: ReactNode | ToastOptions) => string;
  success: (content: ReactNode | ToastOptions) => string;
  error: (content: ReactNode | ToastOptions) => string;
  warning: (content: ReactNode | ToastOptions) => string;
  info: (content: ReactNode | ToastOptions) => string;
  loading: (content: ReactNode | ToastOptions) => string;
  /** Dismiss a single toast by id. */
  dismiss: (id: string) => void;
  /** Dismiss all toasts. */
  clear: () => void;
}

export interface ToastProviderProps {
  children: ReactNode;
  /** Corner / edge placement of the stack. Default "top-right". */
  placement?: ToastPlacement;
  /** Max simultaneous toasts; oldest dismissed when exceeded. Default 5. */
  maxCount?: number;
  /** Default auto-dismiss ms. 0 = sticky. Default 4000. */
  duration?: number;
  /** Show a shrinking progress bar on auto-dismissing toasts. Default false. */
  showProgress?: boolean;
  /** Gap between stacked toasts in px. Default 12. */
  gap?: number;
  /** Offset from the viewport edge in px. Default 24. */
  offset?: number;
}

// ── Internal model ────────────────────────────────────────────────────

interface ToastItem extends Required<Omit<ToastOptions, "icon" | "action" | "className" | "style" | "title" | "description">> {
  id: string;
  title?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode | null;
  action?: { label: ReactNode; onClick: () => void };
  className?: string;
  style?: CSSProperties;
  /** Animation phase. */
  phase: "enter" | "exit";
}

// ── Constants ─────────────────────────────────────────────────────────

const DEFAULT_DURATION = 4000;
const LOADING_DURATION = 0;
const DEFAULT_MAX_COUNT = 5;
const EXIT_MS = 240;

const TYPE_ICON: Record<ToastType, ReactNode> = {
  default: null,
  info: <InfoCircleRegular />,
  success: <CheckmarkCircleRegular />,
  warning: <WarningCircleRegular />,
  error: <DismissCircleRegular />,
  loading: <SpinnerRegular />,
};

const TYPE_COLOR: Record<ToastType, string> = {
  default: breeze.color.text2,
  info: breeze.color.accent,
  success: breeze.color.success,
  warning: breeze.color.warning,
  error: breeze.color.danger,
  loading: breeze.color.accent,
};

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  container: {
    position: "fixed",
    zIndex: "10000",
    display: "flex",
    pointerEvents: "none",
  },

  // Placement variants set the container's edge anchoring + flex direction.
  cTopLeft: {
    top: "0",
    left: "0",
    flexDirection: "column",
    alignItems: "flex-start",
  },
  cTop: {
    top: "0",
    left: "50%",
    transform: "translateX(-50%)",
    flexDirection: "column",
    alignItems: "center",
  },
  cTopRight: {
    top: "0",
    right: "0",
    flexDirection: "column",
    alignItems: "flex-end",
  },
  cBottomLeft: {
    bottom: "0",
    left: "0",
    flexDirection: "column-reverse",
    alignItems: "flex-start",
  },
  cBottom: {
    bottom: "0",
    left: "50%",
    transform: "translateX(-50%)",
    flexDirection: "column-reverse",
    alignItems: "center",
  },
  cBottomRight: {
    bottom: "0",
    right: "0",
    flexDirection: "column-reverse",
    alignItems: "flex-end",
  },

  toast: {
    pointerEvents: "auto",
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
    minWidth: "280px",
    maxWidth: "400px",
    padding: "12px 14px",
    borderRadius: breeze.radius.md,
    backgroundColor: breeze.color.elevated,
    boxShadow: breeze.shadow.lg,
    color: breeze.color.text,
    fontSize: breeze.text.sm,
    lineHeight: "20px",
    fontFamily: breeze.font.family,
    border: `1px solid ${breeze.color.stroke}`,
    overflow: "hidden",
    position: "relative",
    // Enter animation: slide from the placement edge + fade in.
    // The slide direction is driven by --toast-dx / --toast-dy set on
    // the container per placement.
    animationName: {
      from: {
        opacity: "0",
        transform: "translate(var(--toast-dx, 0), var(--toast-dy, 0)) scale(0.96)",
      },
      to: {
        opacity: "1",
        transform: "translate(0, 0) scale(1)",
      },
    },
    animationDuration: "260ms",
    animationTimingFunction: breeze.ease.out,
    animationFillMode: "forwards",
  },

  toastExit: {
    animationName: {
      from: { opacity: "1", transform: "translate(0, 0) scale(1)" },
      to: {
        opacity: "0",
        transform: "translate(var(--toast-dx, 0), var(--toast-dy, 0)) scale(0.96)",
      },
    },
    animationDuration: `${EXIT_MS}ms`,
    animationTimingFunction: breeze.ease.standard,
    animationFillMode: "forwards",
  },

  iconWrap: {
    flexShrink: "0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "20px",
    height: "20px",
    marginTop: "1px",
    fontSize: "16px",
  },

  spinner: {
    animationName: {
      from: { transform: "rotate(0deg)" },
      to: { transform: "rotate(360deg)" },
    },
    animationDuration: "1s",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
  },

  body: {
    flex: "1",
    minWidth: "0",
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },

  title: {
    fontWeight: breeze.weight.semibold,
    color: breeze.color.text,
    wordBreak: "break-word",
  },

  description: {
    color: breeze.color.text2,
    fontSize: breeze.text.xs,
    wordBreak: "break-word",
  },

  action: {
    flexShrink: "0",
    alignSelf: "center",
    border: "none",
    background: "transparent",
    padding: "2px 8px",
    borderRadius: breeze.radius.sm,
    cursor: "pointer",
    fontFamily: breeze.font.family,
    fontSize: breeze.text.xs,
    fontWeight: breeze.weight.semibold,
    color: breeze.color.brand,
    ":hover": { backgroundColor: breeze.color.brandSoft },
  },

  close: {
    flexShrink: "0",
    alignSelf: "flex-start",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "22px",
    height: "22px",
    borderRadius: breeze.radius.sm,
    border: "none",
    background: "transparent",
    cursor: "pointer",
    color: breeze.color.text3,
    fontSize: "14px",
    ":hover": {
      backgroundColor: breeze.color.cardHover,
      color: breeze.color.text,
    },
  },

  progress: {
    position: "absolute",
    left: "0",
    bottom: "0",
    height: "2px",
    backgroundColor: breeze.color.brand,
    opacity: "0.6",
    transformOrigin: "left",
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

const ToastContext = createContext<ToastApi | null>(null);

// ── Helpers ───────────────────────────────────────────────────────────

let idCounter = 0;
function nextId(): string {
  idCounter += 1;
  return `toast-${Date.now()}-${idCounter}`;
}

/** Normalize a string-or-options argument into full ToastOptions. */
function normalize(
  content: ReactNode | ToastOptions,
  type: ToastType,
): ToastOptions {
  if (
    content != null &&
    typeof content === "object" &&
    !Array.isArray(content) &&
    !isValidElement(content)
  ) {
    return { type, ...(content as ToastOptions) };
  }
  return { type, title: content as ReactNode };
}

// ── Provider ──────────────────────────────────────────────────────────

export function ToastProvider({
  children,
  placement = "top-right",
  maxCount = DEFAULT_MAX_COUNT,
  duration = DEFAULT_DURATION,
  showProgress = false,
  gap = 12,
  offset = 24,
}: ToastProviderProps) {
  const styles = useStyles();
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // ── Dismiss (with exit animation) ──
  const dismiss = useCallback((id: string) => {
    // Clear any pending auto-dismiss timer.
    const t = timers.current.get(id);
    if (t) {
      clearTimeout(t);
      timers.current.delete(id);
    }
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, phase: "exit" } : it)),
    );
    // Remove after the exit animation finishes.
    setTimeout(() => {
      setItems((prev) => prev.filter((it) => it.id !== id));
    }, EXIT_MS);
  }, []);

  const clear = useCallback(() => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current.clear();
    setItems((prev) => prev.map((it) => ({ ...it, phase: "exit" })));
    setTimeout(() => setItems([]), EXIT_MS);
  }, []);

  // ── Show ──
  const show = useCallback(
    (content: ReactNode | ToastOptions, forcedType?: ToastType) => {
      const opts = forcedType
        ? normalize(content, forcedType)
        : (content as ToastOptions);
      const type = opts.type ?? "default";
      const isLoading = type === "loading";
      const dur = opts.duration ?? (isLoading ? LOADING_DURATION : duration);
      const id = nextId();

      const item: ToastItem = {
        id,
        title: opts.title,
        description: opts.description,
        type,
        duration: dur,
        closable: opts.closable ?? !isLoading,
        icon: opts.icon !== undefined ? opts.icon : TYPE_ICON[type],
        action: opts.action,
        className: opts.className,
        style: opts.style,
        phase: "enter",
      };

      setItems((prev) => {
        let next = [...prev, item];
        // Enforce maxCount: dismiss the oldest (first non-exiting) items.
        const active = next.filter((it) => it.phase === "enter");
        while (active.length > maxCount) {
          const oldest = active.shift();
          if (!oldest) break;
          next = next.map((it) =>
            it.id === oldest.id ? { ...it, phase: "exit" } : it,
          );
          // Schedule removal of the evicted one.
          const evictId = oldest.id;
          setTimeout(() => {
            setItems((p) => p.filter((it) => it.id !== evictId));
          }, EXIT_MS);
        }
        return next;
      });

      // Auto-dismiss timer (skip for sticky / loading).
      if (dur > 0) {
        const timer = setTimeout(() => dismiss(id), dur);
        timers.current.set(id, timer);
      }

      return id;
    },
    [duration, maxCount, dismiss],
  );

  // ── Imperative API ──
  const api = useMemo<ToastApi>(
    () => ({
      show: (c) => show(c),
      success: (c) => show(c, "success"),
      error: (c) => show(c, "error"),
      warning: (c) => show(c, "warning"),
      info: (c) => show(c, "info"),
      loading: (c) => show(c, "loading"),
      dismiss,
      clear,
    }),
    [show, dismiss, clear],
  );

  // Cleanup all timers on unmount.
  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((t) => clearTimeout(t));
      map.clear();
    };
  }, []);

  // ── Placement → container class + slide offset vars ──
  const placementClass = useMemo(() => {
    const map: Record<ToastPlacement, string> = {
      "top-left": styles.cTopLeft,
      top: styles.cTop,
      "top-right": styles.cTopRight,
      "bottom-left": styles.cBottomLeft,
      bottom: styles.cBottom,
      "bottom-right": styles.cBottomRight,
    };
    return map[placement];
  }, [placement, styles]);

  // Slide direction: top placements slide from above (dy = -16),
  // bottom from below (dy = +16), left from left (dx = -16), right from
  // right (dx = +16). Center top/bottom use dy only.
  const slideVars = useMemo<CSSProperties>(() => {
    const dx =
      placement.endsWith("left") ? "-16px" :
      placement.endsWith("right") ? "16px" : "0px";
    const dy =
      placement.startsWith("top") ? "-16px" :
      placement.startsWith("bottom") ? "16px" : "0px";
    return { "--toast-dx": dx, "--toast-dy": dy } as CSSProperties;
  }, [placement]);

  // Container offset: apply via padding so toasts respect the gap from
  // the viewport edge.
  const containerStyle = useMemo<CSSProperties>(() => {
    const base: CSSProperties = { gap: `${gap}px` };
    if (placement.startsWith("top")) base.paddingTop = `${offset}px`;
    if (placement.startsWith("bottom")) base.paddingBottom = `${offset}px`;
    if (placement.endsWith("left")) base.paddingLeft = `${offset}px`;
    if (placement.endsWith("right")) base.paddingRight = `${offset}px`;
    return base;
  }, [placement, gap, offset]);

  // Pause-on-hover state per toast id.
  const [paused, setPaused] = useState<Set<string>>(new Set());
  const handleEnter = useCallback((id: string) => {
    setPaused((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    // Pause the auto-dismiss timer by clearing it; it will be resumed on
    // leave with a fresh timer for the remaining time.
    const t = timers.current.get(id);
    if (t) {
      clearTimeout(t);
      timers.current.delete(id);
    }
  }, []);
  const handleLeave = useCallback(
    (id: string, remaining: number) => {
      setPaused((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      if (remaining > 0 && !timers.current.has(id)) {
        const timer = setTimeout(() => dismiss(id), remaining);
        timers.current.set(id, timer);
      }
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      {typeof document !== "undefined" &&
        createPortal(
          <div
            className={[styles.container, placementClass].join(" ")}
            style={{ ...containerStyle, ...slideVars }}
          >
            {items.map((item) => (
              <ToastCard
                key={item.id}
                item={item}
                showProgress={showProgress}
                paused={paused.has(item.id)}
                onDismiss={dismiss}
                onEnter={handleEnter}
                onLeave={handleLeave}
              />
            ))}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  );
}

// ── Single toast card ─────────────────────────────────────────────────

interface ToastCardProps {
  item: ToastItem;
  showProgress: boolean;
  paused: boolean;
  onDismiss: (id: string) => void;
  onEnter: (id: string) => void;
  onLeave: (id: string, remaining: number) => void;
}

function ToastCard({
  item,
  showProgress,
  paused,
  onDismiss,
  onEnter,
  onLeave,
}: ToastCardProps) {
  const styles = useStyles();
  const startTimeRef = useRef<number>(Date.now());
  const remainingRef = useRef<number>(item.duration);

  const isExiting = item.phase === "exit";
  const accentColor = TYPE_COLOR[item.type];
  const showProgressBar =
    showProgress && item.duration > 0 && !isExiting;

  const handleMouseEnter = useCallback(() => {
    if (item.duration > 0 && !isExiting) {
      remainingRef.current = item.duration - (Date.now() - startTimeRef.current);
      onEnter(item.id);
    }
  }, [item.id, item.duration, isExiting, onEnter]);

  const handleMouseLeave = useCallback(() => {
    if (item.duration > 0 && !isExiting) {
      onLeave(item.id, Math.max(0, remainingRef.current));
    }
  }, [item.id, item.duration, isExiting, onLeave]);

  const handleAction = useCallback(() => {
    item.action?.onClick();
    onDismiss(item.id);
  }, [item.action, item.id, onDismiss]);

  const cardClasses = [styles.toast];
  if (isExiting) cardClasses.push(styles.toastExit);
  if (item.className) cardClasses.push(item.className);

  const cardStyle: CSSProperties = {
    ...item.style,
    // Accent the left border with the status color for a subtle hint.
    borderLeftColor: item.type !== "default" ? accentColor : undefined,
    borderLeftWidth: item.type !== "default" ? "3px" : undefined,
  };

  return (
    <div
      className={cardClasses.join(" ")}
      style={cardStyle}
      role="alert"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Icon */}
      {item.icon !== null && (
        <span
          className={styles.iconWrap}
          style={{ color: accentColor }}
        >
          {item.type === "loading" && item.icon ? (
            <span className={styles.spinner}>{item.icon}</span>
          ) : (
            item.icon
          )}
        </span>
      )}

      {/* Body */}
      <div className={styles.body}>
        {item.title != null && (
          <div className={styles.title}>{item.title}</div>
        )}
        {item.description != null && (
          <div className={styles.description}>{item.description}</div>
        )}
      </div>

      {/* Action */}
      {item.action && (
        <button type="button" className={styles.action} onClick={handleAction}>
          {item.action.label}
        </button>
      )}

      {/* Close */}
      {item.closable && (
        <button
          type="button"
          className={styles.close}
          aria-label="Close"
          onClick={() => onDismiss(item.id)}
        >
          <DismissRegular />
        </button>
      )}

      {/* Progress bar */}
      {showProgressBar && (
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
 * Access the toast API. Must be called inside a <ToastProvider>.
 *
 * @example
 * const toast = useToast();
 * toast.success("Profile saved");
 * const id = toast.loading("Uploading…");
 * // later:
 * toast.dismiss(id);
 */
export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a <ToastProvider>");
  }
  return ctx;
}
