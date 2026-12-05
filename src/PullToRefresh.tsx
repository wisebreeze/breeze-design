/**
 * BreezePullToRefresh — pull-down-to-refresh for scrollable lists.
 *
 * Wraps a scroll container. When the user drags down while scrolled to the
 * top (scrollTop === 0), the content follows the pointer with a rubber-band
 * resistance and a Spinner fades in above. Releasing past `threshold`
 * triggers `onRefresh`; the Spinner stays visible until the returned
 * promise resolves, then the content snaps back — the same pattern Android
 * swipe-to-refresh lists use.
 *
 * The indicator is the existing BreezeSpinner, so the look stays consistent
 * with the rest of the library.
 *
 * Usage:
 *   <PullToRefresh onRefresh={async () => { await reload(); }}>
 *     <ul>...</ul>
 *   </PullToRefresh>
 *
 * Pointer events are used so the same component works for touch and mouse.
 * `touch-action: pan-y` is left to the scroll container so vertical
 * scrolling keeps working; only the "at top + pulling down" gesture is
 * intercepted.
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
import { Spinner } from "./Spinner";

// ── Types ─────────────────────────────────────────────────────────────

export interface PullToRefreshProps {
  /** Scrollable content. */
  children: ReactNode;
  /** Called when a pull past `threshold` is released. Resolve to dismiss. */
  onRefresh: () => void | Promise<void>;
  /** Pull distance (px) required to trigger a refresh. Default 64. */
  threshold?: number;
  /** Max visual pull distance (px) even if the user drags further. Default 96. */
  maxPull?: number;
  /** Spinner size preset. Default "medium". */
  spinnerSize?: "tiny" | "small" | "medium" | "large";
  /** Extra class on the scroll container. */
  className?: string;
  /** Extra style on the scroll container. */
  style?: CSSProperties;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    position: "relative",
    overflowY: "auto",
    overflowX: "hidden",
    height: "100%",
    // Allow native vertical panning; we only intercept the at-top pull-down.
    touchAction: "pan-y",
    WebkitOverflowScrolling: "touch",
  },
  // The indicator sits absolutely above the content; its opacity + scale
  // track the pull distance. Pointer-events:none so it never blocks scroll.
  indicator: {
    position: "absolute",
    top: "0",
    left: "50%",
    transform: "translateX(-50%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    pointerEvents: "none",
    color: breeze.color.brand,
    zIndex: "1",
  },
  // Content wrapper that gets translated. Using transform keeps the pull
  // off the main thread (compositor) for smooth 60fps dragging.
  content: {
    willChange: "transform",
  },
});

// ── Component ─────────────────────────────────────────────────────────

type Phase = "idle" | "pulling" | "refreshing";

export function PullToRefresh({
  children,
  onRefresh,
  threshold = 64,
  maxPull = 96,
  spinnerSize = "medium",
  className,
  style,
}: PullToRefreshProps) {
  const styles = useStyles();
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLDivElement>(null);

  const [phase, setPhase] = useState<Phase>("idle");
  // pull is the current visual offset in px (0 when idle).
  const [pull, setPull] = useState(0);

  // Drag bookkeeping kept in refs so pointermove doesn't re-render per frame.
  const startY = useRef<number | null>(null);
  const phaseRef = useRef<Phase>("idle");
  const pullRef = useRef(0);

  const setPhaseBoth = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  // Apply the visual offset directly to the DOM in pointermove for
  // smoothness; React state (pull) is only synced on phase changes so the
  // indicator opacity updates without per-frame renders.
  const applyOffset = useCallback((px: number) => {
    pullRef.current = px;
    if (contentRef.current) {
      contentRef.current.style.transform = `translateY(${px}px)`;
    }
    if (indicatorRef.current) {
      const t = Math.min(1, px / threshold);
      indicatorRef.current.style.opacity = String(t);
      indicatorRef.current.style.transform =
        `translateX(-50%) translateY(${px * 0.5}px) scale(${0.6 + 0.4 * t})`;
    }
  }, [threshold]);

  const reset = useCallback(() => {
    applyOffset(0);
    setPull(0);
    setPhaseBoth("idle");
  }, [applyOffset, setPhaseBoth]);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (phaseRef.current === "refreshing") return;
    // Only start tracking when the scroll container is at the very top.
    const el = scrollRef.current;
    if (!el || el.scrollTop > 0) return;
    startY.current = e.clientY;
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (startY.current === null || phaseRef.current === "refreshing") return;
    const dy = e.clientY - startY.current;
    if (dy <= 0) {
      // Dragging up — cancel any accumulated offset.
      if (pullRef.current !== 0) applyOffset(0);
      return;
    }
    // Rubber-band resistance: the further you pull, the slower it grows.
    // d = dy^0.85 gives a nice diminishing-returns curve without going
    // fully asymptotic, and is cheap to compute.
    const resisted = Math.min(maxPull, Math.pow(dy, 0.85));
    applyOffset(resisted);
    if (phaseRef.current !== "pulling") setPhaseBoth("pulling");
  }, [applyOffset, maxPull, setPhaseBoth]);

  const onPointerUp = useCallback(async () => {
    if (startY.current === null) return;
    startY.current = null;

    if (phaseRef.current !== "pulling") return;

    if (pullRef.current >= threshold) {
      // Trigger refresh: snap to threshold distance and hold.
      applyOffset(threshold);
      setPull(threshold);
      setPhaseBoth("refreshing");
      try {
        await onRefresh();
      } finally {
        reset();
      }
    } else {
      // Didn't pull far enough — snap back.
      reset();
    }
  }, [applyOffset, onRefresh, reset, setPhaseBoth, threshold]);

  // If the user scrolls away from the top while pulling (e.g. via wheel),
  // cancel the gesture so the content doesn't stick.
  const onScroll = useCallback(() => {
    if (phaseRef.current === "pulling" && scrollRef.current && scrollRef.current.scrollTop > 0) {
      startY.current = null;
      reset();
    }
  }, [reset]);

  // Cleanup on unmount: nothing async to cancel, but guard against the
  // refreshing promise resolving after unmount by no-op'ing via phaseRef.
  useEffect(() => {
    return () => { phaseRef.current = "idle"; };
  }, []);

  // While refreshing, keep the spinner spinning (Spinner animates itself).
  // The indicator's opacity is driven by applyOffset; during refreshing we
  // force it fully visible.
  useEffect(() => {
    if (phase === "refreshing" && indicatorRef.current) {
      indicatorRef.current.style.opacity = "1";
    }
  }, [phase]);

  return (
    <div
      ref={scrollRef}
      className={`${styles.root} ${className ?? ""}`}
      style={style}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onScroll={onScroll}
    >
      <div ref={indicatorRef} className={styles.indicator} style={{ opacity: 0 }}>
        <Spinner size={spinnerSize} />
      </div>
      <div ref={contentRef} className={styles.content}>
        {children}
      </div>
    </div>
  );
}
