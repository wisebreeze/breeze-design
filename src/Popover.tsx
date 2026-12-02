/**
 * BreezePopover — click-triggered floating card for interactive content.
 *
 * Built on the same portal + fixed-position approach as Tooltip, but the
 * bubble is interactive (buttons, links, inputs) and dismisses on outside
 * click / Escape rather than on mouse-leave.
 *
 * API:
 *   <Popover title="Settings" content={<Button>Apply</Button>} placement="bottom">
 *     <Button>Open</Button>
 *   </Popover>
 *
 * Or fully controlled when the trigger must live elsewhere:
 *   <Popover open={open} onOpenChange={setOpen} trigger={<Button …/>} … />
 *
 * Props: content, title, trigger (alternative to children), placement
 * (top/bottom/left/right + diagonal corners), trigger action ("click" |
 * "hover" | "contextMenu"), open/onOpenChange (controlled), arrow,
 * closeOnOutsideClick (default true), closeOnEscape (default true).
 *
 * Placement supports 8 sides; the bubble is positioned so it never overlaps
 * the trigger. A small triangle points back at the trigger when `arrow` is on.
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

export type PopoverPlacement =
  | "top"
  | "top-left"
  | "top-right"
  | "bottom"
  | "bottom-left"
  | "bottom-right"
  | "left"
  | "left-top"
  | "left-bottom"
  | "right"
  | "right-top"
  | "right-bottom";

export type PopoverTriggerAction = "click" | "hover" | "contextMenu";

export interface PopoverProps {
  /** Bubble body — may contain buttons, links, inputs, etc. */
  content: ReactNode;
  /** Optional bold heading above the content. */
  title?: ReactNode;
  /** Trigger element. Use instead of children to render the trigger elsewhere. */
  trigger?: ReactNode;
  children?: ReactNode;
  placement?: PopoverPlacement;
  /** How the trigger opens the popover. Default click. */
  action?: PopoverTriggerAction;
  /** Controlled open state. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Show a small arrow pointing at the trigger. Default true. */
  arrow?: boolean;
  /** Close when clicking outside the trigger and bubble. Default true. */
  closeOnOutsideClick?: boolean;
  /** Close on Escape. Default true. */
  closeOnEscape?: boolean;
  /** Minimum bubble width in px. */
  minWidth?: number;
  maxWidth?: number;
  className?: string;
  style?: CSSProperties;
}

const GAP = 8;
const ARROW_SIZE = 8;
const ANIM_MS = 140;

type RectLike = Pick<DOMRect, "left" | "top" | "right" | "bottom" | "width" | "height">;

interface Placed {
  x: number;
  y: number;
  transform: string;
  origin: string;
  side: "top" | "bottom" | "left" | "right";
  arrowOffset: number;
}

function place(rect: RectLike, placement: PopoverPlacement): Placed {
  const cx = (rect.left + rect.right) / 2;
  const cy = (rect.top + rect.bottom) / 2;
  const side = placement.split("-")[0] as Placed["side"];
  const base = { side, arrowOffset: 0 } as const;
  switch (placement) {
    case "top":
      return { ...base, x: cx, y: rect.top - GAP, transform: "translateX(-50%) translateY(-100%)", origin: "center bottom", arrowOffset: 0 };
    case "top-left":
      return { ...base, x: rect.left + rect.width / 2, y: rect.top - GAP, transform: "translateX(-50%) translateY(-100%)", origin: "left bottom", arrowOffset: 0 };
    case "top-right":
      return { ...base, x: rect.left + rect.width / 2, y: rect.top - GAP, transform: "translateX(-50%) translateY(-100%)", origin: "right bottom", arrowOffset: 0 };
    case "bottom":
      return { ...base, x: cx, y: rect.bottom + GAP, transform: "translateX(-50%)", origin: "center top", arrowOffset: 0 };
    case "bottom-left":
      return { ...base, x: rect.left, y: rect.bottom + GAP, transform: "none", origin: "left top", arrowOffset: Math.min(GAP + ARROW_SIZE, rect.width / 2) };
    case "bottom-right":
      return { ...base, x: rect.right, y: rect.bottom + GAP, transform: "translateX(-100%)", origin: "right top", arrowOffset: Math.min(GAP + ARROW_SIZE, rect.width / 2) };
    case "left":
    case "left-top":
    case "left-bottom": {
      const y = placement === "left" ? cy : placement === "left-top" ? rect.top : rect.bottom;
      const transform = placement === "left" ? "translateX(-100%) translateY(-50%)"
        : placement === "left-top" ? "translateX(-100%)"
        : "translateX(-100%) translateY(-100%)";
      return { ...base, x: rect.left - GAP, y, transform, origin: "right center", arrowOffset: 0 };
    }
    case "right":
    case "right-top":
    case "right-bottom": {
      const y = placement === "right" ? cy : placement === "right-top" ? rect.top : rect.bottom;
      const transform = placement === "right" ? "translateY(-50%)"
        : placement === "right-top" ? "none"
        : "translateY(-100%)";
      return { ...base, x: rect.right + GAP, y, transform, origin: "left center", arrowOffset: 0 };
    }
  }
}

/** Clamp a fixed-position bubble into the viewport, keeping its transform. */
function clamp(placed: Placed, w: number, h: number): Placed {
  const margin = 4;
  const toLeft = placed.transform.includes("translateX(-50%)") ? -w / 2
    : placed.transform.includes("translateX(-100%)") ? -w : 0;
  const toTop = placed.transform.includes("translateY(-100%)") ? -h
    : placed.transform.includes("translateY(-50%)") ? -h / 2 : 0;
  const left = placed.x + toLeft;
  const top = placed.y + toTop;
  const clampedLeft = Math.max(margin, Math.min(left, window.innerWidth - w - margin));
  const clampedTop = Math.max(margin, Math.min(top, window.innerHeight - h - margin));
  return { ...placed, x: placed.x + (clampedLeft - left), y: placed.y + (clampedTop - top) };
}

const useStyles = makeStyles({
  bubble: {
    position: "fixed",
    zIndex: 10000,
    boxSizing: "border-box",
    maxWidth: "min(320px, calc(100vw - 16px))",
    padding: "12px 14px",
    borderRadius: breeze.radius.md,
    backgroundColor: breeze.color.elevated,
    border: `1px solid ${breeze.color.stroke}`,
    boxShadow: breeze.shadow.lg,
    color: breeze.color.text,
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    lineHeight: 1.55,
    transform: "var(--pop-transform) scale(1)",
    animationName: {
      "0%": { opacity: "0", transform: "var(--pop-transform) scale(0.95)" },
      "100%": { opacity: "1", transform: "var(--pop-transform) scale(1)" },
    },
    animationDuration: `${ANIM_MS}ms`,
    animationTimingFunction: breeze.ease.out,
  },
  bubbleClosing: {
    animationName: {
      "0%": { opacity: "1", transform: "var(--pop-transform) scale(1)" },
      "100%": { opacity: "0", transform: "var(--pop-transform) scale(0.95)" },
    },
    animationDuration: `${ANIM_MS}ms`,
    animationTimingFunction: breeze.ease.standard,
    animationFillMode: "forwards",
    pointerEvents: "none",
  },
  title: {
    fontWeight: breeze.weight.semibold,
    fontSize: breeze.text.sm,
    marginBottom: "6px",
    color: breeze.color.text,
  },
  arrow: {
    position: "absolute",
    width: `${ARROW_SIZE * 2}px`,
    height: `${ARROW_SIZE * 2}px`,
    backgroundColor: breeze.color.elevated,
    border: `1px solid ${breeze.color.stroke}`,
    transform: "rotate(45deg)",
    // Per-side clipPath trims the diamond to the two edges that face out.
  },
});

export function Popover({
  content,
  title,
  trigger,
  children,
  placement = "bottom",
  action = "click",
  open: openProp,
  onOpenChange,
  arrow = true,
  closeOnOutsideClick = true,
  closeOnEscape = true,
  minWidth = 180,
  maxWidth,
  className,
  style,
}: PopoverProps) {
  const styles = useStyles();
  const [innerOpen, setInnerOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [position, setPosition] = useState<{ left: number; top: number; transform: string; origin: string; side: Placed["side"]; arrowOffset: number } | null>(null);
  const triggerWrapRef = useRef<HTMLSpanElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const hoverTimer = useRef<number | undefined>(undefined);

  const open = openProp ?? innerOpen;
  const controlled = openProp !== undefined;

  const setOpen = useCallback((next: boolean) => {
    if (!controlled) setInnerOpen(next);
    onOpenChange?.(next);
  }, [controlled, onOpenChange]);

  const clearClose = () => {
    if (closeTimer.current !== undefined) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = undefined;
    }
  };

  const show = useCallback(() => {
    clearClose();
    if (closing) { setClosing(false); return; }
    setOpen(true);
  }, [closing, setOpen]);

  const hide = useCallback(() => {
    if (!open || closing) return;
    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      setClosing(false);
      setOpen(false);
      closeTimer.current = undefined;
    }, ANIM_MS);
  }, [open, closing, setOpen]);

  // Position after mount / re-measure when the bubble size changes.
  const measure = useCallback(() => {
    const el = triggerWrapRef.current;
    const bubble = bubbleRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const next = place(rect, placement);
    if (bubble) {
      const clamped = clamp(next, bubble.offsetWidth, bubble.offsetHeight);
      setPosition({ left: clamped.x, top: clamped.y, transform: clamped.transform, origin: clamped.origin, side: clamped.side, arrowOffset: clamped.arrowOffset });
    } else {
      setPosition({ left: next.x, top: next.y, transform: next.transform, origin: next.origin, side: next.side, arrowOffset: next.arrowOffset });
    }
  }, [placement]);

  useEffect(() => {
    if (!open) { setPosition(null); return; }
    measure();
    const onScroll = () => measure();
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [open, measure]);

  // Outside click + Escape.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!closeOnOutsideClick) return;
      const target = e.target as Node | null;
      if (!target) return;
      if (bubbleRef.current?.contains(target)) return;
      if (triggerWrapRef.current?.contains(target)) return;
      hide();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (closeOnEscape && e.key === "Escape") hide();
    };
    // Defer so the opening click itself is not treated as an outside click.
    const timer = window.setTimeout(() => document.addEventListener("pointerdown", onPointerDown, true), 0);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, closeOnOutsideClick, closeOnEscape, hide]);

  useEffect(() => () => {
    if (closeTimer.current !== undefined) window.clearTimeout(closeTimer.current);
    if (hoverTimer.current !== undefined) window.clearTimeout(hoverTimer.current);
  }, []);

  const triggerProps: Record<string, unknown> = {};
  if (action === "click") triggerProps.onClick = () => (open ? hide() : show());
  else if (action === "contextMenu") triggerProps.onContextMenu = (e: React.MouseEvent) => { e.preventDefault(); open ? hide() : show(); };
  else {
    triggerProps.onMouseEnter = () => { if (hoverTimer.current) window.clearTimeout(hoverTimer.current); show(); };
    triggerProps.onMouseLeave = () => { hoverTimer.current = window.setTimeout(hide, 80); };
  }

  const arrowStyle = (): CSSProperties => {
    if (!position) return {};
    const off = position.arrowOffset;
    switch (position.side) {
      case "top":
        return { bottom: `-${ARROW_SIZE + 1}px`, left: off ? `${off}px` : "50%", marginLeft: off ? 0 : `-${ARROW_SIZE}px`, clipPath: "polygon(0 100%, 100% 100%, 50% 50%)" };
      case "bottom":
        return { top: `-${ARROW_SIZE + 1}px`, left: off ? `${off}px` : "50%", marginLeft: off ? 0 : `-${ARROW_SIZE}px`, clipPath: "polygon(0 0, 100% 0, 50% 50%)" };
      case "left":
        return { right: `-${ARROW_SIZE + 1}px`, top: "50%", marginTop: `-${ARROW_SIZE}px`, clipPath: "polygon(0 0, 100% 50%, 0 100%)" };
      case "right":
        return { left: `-${ARROW_SIZE + 1}px`, top: "50%", marginTop: `-${ARROW_SIZE}px`, clipPath: "polygon(100% 0, 100% 100%, 0 50%)" };
    }
  };

  return (
    <>
      <span ref={triggerWrapRef} style={{ display: "inline-flex" }} {...triggerProps}>
        {trigger ?? children}
      </span>
      {open &&
        createPortal(
          <div
            ref={bubbleRef}
            role="dialog"
            className={[styles.bubble, className, closing && styles.bubbleClosing].filter(Boolean).join(" ")}
            style={{
              ...style,
              left: position?.left ?? 0,
              top: position?.top ?? 0,
              minWidth,
              maxWidth,
              transformOrigin: position?.origin,
              visibility: position ? "visible" : "hidden",
              "--pop-transform": position?.transform ?? "none",
            } as CSSProperties}
            onAnimationEnd={(e) => {
              if (e.target === e.currentTarget && closing) setClosing(false);
            }}
          >
            {arrow && <span className={styles.arrow} style={arrowStyle()} aria-hidden="true" />}
            {title !== undefined && <div className={styles.title}>{title}</div>}
            {content}
          </div>,
          document.body,
        )}
    </>
  );
}
