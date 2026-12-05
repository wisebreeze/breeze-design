/**
 * BreezeToast — lightweight, non-interactive toast notifications.
 *
 * A stripped-down variant of Snackbar built for pure informational hints:
 *
 *   - No close button, no action button — display only.
 *   - Pointer-events disabled: clicks/hover pass through to the UI below.
 *     A toast never blocks interaction with the underlying content.
 *   - No pause-on-hover (consistent with pointer-events: none).
 *   - Six status variants (default / info / success / warning / error /
 *     loading), each with a matching icon + accent color.
 *   - Stacking with `maxCount`; seven placements; auto-dismiss via `duration`.
 *   - The `center` placement stacks to the middle of the viewport and flips
 *     the card to a vertical layout: icon on top, text centered beneath.
 *
 * Use Snackbar when you need interaction (action button, close, pause);
 * use Toast for transient "saved" / "copied" / "synced" style pings.
 *
 * Usage:
 *   <ToastProvider placement="top" maxCount={3}>
 *     <App />
 *   </ToastProvider>
 *
 *   function App() {
 *     const toast = useToast();
 *     return <Button onClick={() => toast.success("Saved")}>Save</Button>;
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
import { Spinner } from "./Spinner";
import {
  CheckmarkCircleRegular,
  DismissCircleRegular,
  InfoCircleRegular,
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
  | "center"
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
  /** Custom icon; null hides the icon. */
  icon?: ReactNode | null;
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
  /** Default auto-dismiss ms. 0 = sticky. Default 3000. */
  duration?: number;
  /** Gap between stacked toasts in px. Default 12. */
  gap?: number;
  /** Offset from the viewport edge in px. Default 24. */
  offset?: number;
}

// ── Internal model ────────────────────────────────────────────────────

interface ToastItem {
  id: string;
  title?: ReactNode;
  description?: ReactNode;
  type: ToastType;
  duration: number;
  icon?: ReactNode | null;
  /** Animation phase. */
  phase: "enter" | "exit";
}

// ── Constants ─────────────────────────────────────────────────────────

const DEFAULT_DURATION = 3000;
const LOADING_DURATION = 0;
const DEFAULT_MAX_COUNT = 5;
const EXIT_MS = 240;

const TYPE_ICON: Record<ToastType, ReactNode> = {
  default: null,
  info: <InfoCircleRegular />,
  success: <CheckmarkCircleRegular />,
  warning: <WarningCircleRegular />,
  error: <DismissCircleRegular />,
  loading: <Spinner size="small" />,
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
    // Toasts are non-interactive: the whole layer ignores pointer events
    // so clicks fall through to the UI underneath.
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
  // Full-viewport layer centered on both axes. The layer itself keeps
  // pointer-events: none, so it never intercepts clicks.
  cCenter: {
    top: "0",
    left: "0",
    right: "0",
    bottom: "0",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },

  toast: {
    // Inherit pointer-events: none from the container — a toast never
    // captures clicks/hover, letting the user interact with content below.
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
    minWidth: "240px",
    maxWidth: "380px",
    padding: "10px 14px",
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
  gap = 12,
  offset = 24,
}: ToastProviderProps) {
  const styles = useStyles();
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // ── Dismiss (with exit animation) ──
  const dismiss = useCallback((id: string) => {
    const t = timers.current.get(id);
    if (t) {
      clearTimeout(t);
      timers.current.delete(id);
    }
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, phase: "exit" } : it)),
    );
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
      const opts = normalize(content, forcedType ?? "default");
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
        icon: opts.icon !== undefined ? opts.icon : TYPE_ICON[type],
        phase: "enter",
      };

      setItems((prev) => {
        let next = [...prev, item];
        // Enforce maxCount: dismiss the oldest (first non-exiting) items.
        const active = next.filter((it) => it.phase !== "exit");
        while (active.length > maxCount) {
          const oldest = active.shift()!;
          next = next.map((it) =>
            it.id === oldest.id ? { ...it, phase: "exit" } : it,
          );
          // Remove the evicted one after its exit animation.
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
      center: styles.cCenter,
      "bottom-left": styles.cBottomLeft,
      bottom: styles.cBottom,
      "bottom-right": styles.cBottomRight,
    };
    return map[placement];
  }, [placement, styles]);

  // Slide direction: top placements slide from above (dy = -16),
  // bottom from below (dy = +16), left from left (dx = -16), right from
  // right (dx = +16). Center placements only scale + fade.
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
                centered={placement === "center"}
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
  /** Vertical layout used by the center placement. */
  centered?: boolean;
}

function ToastCard({ item, centered = false }: ToastCardProps) {
  const styles = useStyles();

  const isExiting = item.phase === "exit";
  const accentColor = TYPE_COLOR[item.type];

  const cardClasses = [styles.toast];
  if (isExiting) cardClasses.push(styles.toastExit);

  const cardStyle: CSSProperties = {
    // Accent edge in the status color: left in the row layout, top in the
    // centered column layout where a left edge would look detached.
    ...(item.type !== "default"
      ? centered
        ? { borderTopColor: accentColor, borderTopWidth: "3px" }
        : { borderLeftColor: accentColor, borderLeftWidth: "3px" }
      : {}),
    // Center placement: icon above the text, everything centered. Inline so
    // it wins over the base flex row without relying on class order.
    ...(centered
      ? {
          flexDirection: "column" as const,
          alignItems: "center",
          textAlign: "center" as const,
          minWidth: 0,
          maxWidth: "260px",
          padding: "16px 20px",
          gap: "10px",
        }
      : {}),
  };

  // A centered card has room for the larger spinner.
  const icon =
    centered && item.type === "loading" ? <Spinner size="medium" /> : item.icon;

  return (
    <div
      className={cardClasses.join(" ")}
      style={cardStyle}
      role="status"
      aria-live="polite"
    >
      {/* Icon */}
      {item.icon !== null && (
        <span
          className={styles.iconWrap}
          style={{
            color: accentColor,
            ...(centered
              ? {
                  width: "28px",
                  height: "28px",
                  marginTop: 0,
                  fontSize: "26px",
                }
              : {}),
          }}
        >
          {icon}
        </span>
      )}

      {/* Body */}
      <div
        className={styles.body}
        style={centered ? { alignItems: "center" } : undefined}
      >
        {item.title != null && (
          <div className={styles.title}>{item.title}</div>
        )}
        {item.description != null && (
          <div className={styles.description}>{item.description}</div>
        )}
      </div>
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
