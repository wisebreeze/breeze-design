/**
 * BreezeTooltip — portal tooltip with enter/exit animation.
 *
 * Renders in a portal on document.body (so it escapes any overflow:hidden
 * ancestor) and uses Breeze design tokens for colours. The bubble fades
 * + scales in on show and fades + scales out on hide, with a short
 * mounted-but-closing state so the exit animation can play before unmount.
 *
 * Placement supports 8 sides; the bubble is positioned so it never
 * overlaps the trigger element.
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import {
  ARROW_SIZE,
  getArrowPosition,
  getArrowStyle,
  type ArrowPosition,
  type ArrowSide,
} from "./popupArrow";

export type TooltipPlacement =
  | "top"
  | "top-left"
  | "top-right"
  | "bottom"
  | "bottom-left"
  | "bottom-right"
  | "left"
  | "right";

export interface TooltipProps {
  /** Tooltip text (or any node). */
  content: ReactNode;
  /** Trigger element. */
  children: ReactNode;
  /** Which side of the trigger the bubble sits on. Default "top". */
  placement?: TooltipPlacement;
  /** Show delay in ms. Default 150. */
  showDelay?: number;
  /** Hide delay in ms. Default 100. */
  hideDelay?: number;
  /** Show the triangle pointing at the trigger. Default true. */
  arrow?: boolean;
}

const GAP_NO_ARROW = 4;
const BUBBLE_BG = "rgba(28, 28, 28, 0.95)";
const ANIM_MS = 120;

/** A rect with the fields we need, so the caller can pass a DOMRect or a
 *  plain object from getBoundingClientRect(). */
type RectLike = Pick<DOMRect, "left" | "top" | "right" | "bottom">;

interface Placed {
  x: number;
  y: number;
  transform: string;
}

/**
 * Resolve a placement into a fixed-position anchor (x, y) plus a CSS
 * transform that attaches the right corner/edge of the bubble to it, so the
 * bubble sits fully outside the trigger on the chosen side. Edge placements
 * (top/bottom/left/right) centre on the trigger; the four corners align the
 * bubble's corresponding edge with the trigger's, keeping it inside the
 * viewport near screen edges.
 */
function place(rect: RectLike, placement: TooltipPlacement, gap: number): Placed {
  const cx = (rect.left + rect.right) / 2;
  const cy = (rect.top + rect.bottom) / 2;
  switch (placement) {
    case "top":
      return { x: cx, y: rect.top - gap, transform: "translateX(-50%) translateY(-100%)" };
    case "top-left":
      return { x: rect.left, y: rect.top - gap, transform: "translateY(-100%)" };
    case "top-right":
      return { x: rect.right, y: rect.top - gap, transform: "translateX(-100%) translateY(-100%)" };
    case "bottom":
      return { x: cx, y: rect.bottom + gap, transform: "translateX(-50%)" };
    case "bottom-left":
      return { x: rect.left, y: rect.bottom + gap, transform: "none" };
    case "bottom-right":
      return { x: rect.right, y: rect.bottom + gap, transform: "translateX(-100%)" };
    case "left":
      return { x: rect.left - gap, y: cy, transform: "translateX(-100%) translateY(-50%)" };
    case "right":
      return { x: rect.right + gap, y: cy, transform: "translateY(-50%)" };
  }
}

const useStyles = makeStyles({
  tooltip: {
    position: "fixed",
    zIndex: 10000,
    paddingTop: "4px",
    paddingBottom: "4px",
    paddingLeft: "8px",
    paddingRight: "8px",
    borderRadius: breeze.radius.sm,
    fontSize: breeze.text.xs,
    lineHeight: "16px",
    color: "#ffffff",
    backgroundColor: BUBBLE_BG,
    boxShadow: breeze.shadow.md,
    pointerEvents: "none",
    whiteSpace: "nowrap",
    userSelect: "none",
    // The positioning transform (e.g. "translateX(-50%) translateY(-100%)")
    // is passed via --tt-transform so the animation can combine it with
    // scale() without clobbering the position.
    transform: "var(--tt-transform) scale(1)",
    opacity: "1",
    animationName: {
      "0%": { opacity: "0", transform: "var(--tt-transform) scale(0.92)" },
      "100%": { opacity: "1", transform: "var(--tt-transform) scale(1)" },
    },
    animationDuration: `${ANIM_MS}ms`,
    animationTimingFunction: breeze.ease.out,
  },
  // Exit animation: reverse of the enter.
  arrow: getArrowStyle(BUBBLE_BG, BUBBLE_BG),
  tooltipClosing: {
    animationName: {
      "0%": { opacity: "1", transform: "var(--tt-transform) scale(1)" },
      "100%": { opacity: "0", transform: "var(--tt-transform) scale(0.92)" },
    },
    animationDuration: `${ANIM_MS}ms`,
    animationTimingFunction: breeze.ease.standard,
    animationFillMode: "forwards",
  },
});

export function Tooltip({
  content,
  children,
  placement = "top",
  showDelay = 150,
  hideDelay = 100,
  arrow = true,
}: TooltipProps) {
  const styles = useStyles();
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const [placed, setPlaced] = useState<Placed>({ x: 0, y: 0, transform: "none" });
  const [arrowPos, setArrowPos] = useState<ArrowPosition | null>(null);
  const showTimer = useRef<number | undefined>(undefined);
  const hideTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);

  const clearShow = useCallback(() => {
    if (showTimer.current !== undefined) {
      window.clearTimeout(showTimer.current);
      showTimer.current = undefined;
    }
  }, []);

  const clearHide = useCallback(() => {
    if (hideTimer.current !== undefined) {
      window.clearTimeout(hideTimer.current);
      hideTimer.current = undefined;
    }
  }, []);

  const handleEnter = useCallback(() => {
    clearHide();
    // If a close animation is in progress, cancel it and snap back to visible.
    if (closeTimer.current !== undefined) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = undefined;
      setClosing(false);
      return;
    }
    if (visible) return;
    showTimer.current = window.setTimeout(() => {
      const el = triggerRef.current;
      if (!el) return;
      setPlaced(place(el.getBoundingClientRect(), placement, arrow ? ARROW_SIZE / 2 : GAP_NO_ARROW));
      setVisible(true);
    }, showDelay);
  }, [clearHide, visible, placement, showDelay, arrow]);

  const handleLeave = useCallback(() => {
    clearShow();
    if (!visible) return;
    hideTimer.current = window.setTimeout(() => {
      // Start the exit animation, then unmount after it finishes.
      setClosing(true);
      closeTimer.current = window.setTimeout(() => {
        setVisible(false);
        setClosing(false);
        closeTimer.current = undefined;
      }, ANIM_MS);
    }, hideDelay);
  }, [clearShow, visible, hideDelay]);

  // The arrow tracks the trigger centre inside the bubble, which is only
  // measurable once the bubble is in the DOM.
  useLayoutEffect(() => {
    if (!visible || !arrow) { setArrowPos(null); return; }
    const trigger = triggerRef.current?.getBoundingClientRect();
    const bubble = bubbleRef.current?.getBoundingClientRect();
    if (!trigger || !bubble) return;
    const side: ArrowSide = placement.startsWith("top") ? "top"
      : placement.startsWith("bottom") ? "bottom"
      : placement === "left" ? "left" : "right";
    setArrowPos(getArrowPosition(side, trigger, bubble));
  }, [visible, arrow, placement, placed]);

  useEffect(() => {
    return () => {
      if (showTimer.current !== undefined) window.clearTimeout(showTimer.current);
      if (hideTimer.current !== undefined) window.clearTimeout(hideTimer.current);
      if (closeTimer.current !== undefined) window.clearTimeout(closeTimer.current);
    };
  }, []);

  return (
    <>
      <span
        ref={triggerRef}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        style={{ display: "inline-flex", cursor: "inherit" }}
      >
        {children}
      </span>
      {visible &&
        createPortal(
          <div
            ref={bubbleRef}
            className={`${styles.tooltip}${closing ? ` ${styles.tooltipClosing}` : ""}`}
            style={{
              left: placed.x,
              top: placed.y,
              "--tt-transform": placed.transform,
            } as React.CSSProperties}
          >
            {content}
            {arrow && arrowPos && <span className={styles.arrow} style={arrowPos} />}
          </div>,
          document.body,
        )}
    </>
  );
}
