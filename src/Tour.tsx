/**
 * BreezeTour — step-by-step product walkthrough.
 *
 * Portalled bubble anchored to a target element, with previous / next /
 * finish controls, progress dots and an optional spotlight mask. The mask can
 * be turned off entirely (`mask={false}`) so the rest of the page stays
 * interactive — a non-modal tour, like Ant Design's Tour.
 *
 * The bubble follows the same placement and arrow code as Tooltip / Popover.
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { Button } from "./Button";
import { DismissRegular } from "./icons";
import {
  ARROW_GAP,
  getArrowPosition,
  getArrowStyle,
  type ArrowPosition,
  type ArrowSide,
} from "./popupArrow";

export type TourPlacement =
  | "top" | "top-left" | "top-right"
  | "bottom" | "bottom-left" | "bottom-right"
  | "left" | "left-top" | "left-bottom"
  | "right" | "right-top" | "right-bottom"
  | "center";

export type TourType = "default" | "primary";

export type TourTarget = string | HTMLElement | null | (() => HTMLElement | null);

export interface TourStep {
  /** Element (or selector) the bubble points at. Omit for a centred card. */
  target?: TourTarget;
  title?: ReactNode;
  description?: ReactNode;
  /** Optional image / video above the title. */
  cover?: ReactNode;
  placement?: TourPlacement;
  type?: TourType;
  arrow?: boolean;
  /** Scroll the target into view before showing this step. Default true. */
  scrollIntoView?: boolean;
  nextButtonText?: ReactNode;
}

export interface TourProps {
  steps: TourStep[];
  /** Controlled visibility. */
  open?: boolean;
  /** Controlled step index. */
  current?: number;
  onChange?: (current: number) => void;
  onClose?: () => void;
  onFinish?: () => void;
  /**
   * Spotlight mask. `false` makes the tour non-modal: no overlay and the page
   * behind stays fully interactive. An object customises the fill colour.
   * Default true.
   */
  mask?: boolean | { color?: string };
  /** Default bubble style. Default "default". */
  type?: TourType;
  /** Hide the pointer arrow on every step. Default false. */
  arrow?: boolean;
  zIndex?: number;
  className?: string;
  style?: CSSProperties;
}

interface Spot {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Placed {
  left: number;
  top: number;
  arrow: ArrowPosition | null;
}

const GAP = ARROW_GAP;
const ANIM_MS = 140;

const PALETTE: Record<TourType, { bg: string; color: string; border: string; subtle: string }> = {
  default: {
    bg: breeze.color.elevated,
    color: breeze.color.text,
    border: breeze.color.stroke,
    subtle: breeze.color.text2,
  },
  primary: {
    bg: "var(--breeze-brand)",
    color: "var(--breeze-text-on-brand)",
    border: "var(--breeze-brand)",
    subtle: "var(--breeze-text-on-brand)",
  },
};

function resolveTarget(target: TourTarget | undefined): HTMLElement | null {
  if (!target) return null;
  if (typeof target === "function") return target();
  if (typeof target === "string") return document.querySelector(target);
  return target;
}

function placeBubble(
  target: DOMRect | null,
  size: { width: number; height: number },
  placement: TourPlacement,
  vw: number,
  vh: number,
): Placed {
  if (!target || placement === "center") {
    return {
      left: Math.max(8, (vw - size.width) / 2),
      top: Math.max(8, (vh - size.height) / 2),
      arrow: null,
    };
  }

  const cx = (target.left + target.right) / 2;
  const cy = (target.top + target.bottom) / 2;
  let left = cx - size.width / 2;
  let top = cy - size.height / 2;

  if (placement.startsWith("top")) top = target.top - GAP - size.height;
  else if (placement.startsWith("bottom")) top = target.bottom + GAP;
  else if (placement.startsWith("left")) left = target.left - GAP - size.width;
  else if (placement.startsWith("right")) left = target.right + GAP;

  if (placement.endsWith("-left")) left = target.left;
  else if (placement.endsWith("-right")) left = target.right - size.width;
  else if (placement.endsWith("-top")) top = target.top;
  else if (placement.endsWith("-bottom")) top = target.bottom - size.height;

  left = Math.max(8, Math.min(left, vw - size.width - 8));
  top = Math.max(8, Math.min(top, vh - size.height - 8));

  const side: ArrowSide = placement.startsWith("top") ? "top"
    : placement.startsWith("bottom") ? "bottom"
    : placement.startsWith("left") ? "left" : "right";
  const bubbleRect = {
    left, top,
    right: left + size.width,
    bottom: top + size.height,
    width: size.width,
    height: size.height,
  };
  return { left, top, arrow: getArrowPosition(side, target, bubbleRect) };
}

const useStyles = makeStyles({
  layer: {
    position: "fixed",
    inset: "0",
    pointerEvents: "none",
  },
  maskPiece: {
    position: "fixed",
    pointerEvents: "auto",
  },
  bubble: {
    position: "fixed",
    boxSizing: "border-box",
    width: "280px",
    maxWidth: "calc(100vw - 16px)",
    padding: "14px 16px",
    borderRadius: breeze.radius.md,
    border: `1px solid ${breeze.color.stroke}`,
    backgroundColor: breeze.color.elevated,
    boxShadow: breeze.shadow.lg,
    color: breeze.color.text,
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    lineHeight: 1.55,
    pointerEvents: "auto",
    animationName: {
      "0%": { opacity: "0", transform: "translateY(4px) scale(0.97)" },
      "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
    },
    animationDuration: `${ANIM_MS}ms`,
    animationTimingFunction: breeze.ease.out,
  },
  bubbleClosing: {
    animationName: {
      "0%": { opacity: "1", transform: "translateY(0) scale(1)" },
      "100%": { opacity: "0", transform: "translateY(4px) scale(0.97)" },
    },
    animationDuration: `${ANIM_MS}ms`,
    animationTimingFunction: breeze.ease.standard,
    animationFillMode: "forwards",
    pointerEvents: "none",
  },
  close: {
    position: "absolute",
    top: "8px",
    right: "8px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "20px",
    height: "20px",
    padding: "0",
    border: "none",
    borderRadius: breeze.radius.sm,
    background: "transparent",
    color: "inherit",
    opacity: 0.75,
    cursor: "pointer",
    ":hover": { opacity: 1 },
  },
  cover: { marginBottom: "8px", borderRadius: breeze.radius.sm, overflow: "hidden" },
  title: { fontSize: breeze.text.md, fontWeight: breeze.weight.semibold, paddingRight: "20px" },
  description: { marginTop: "4px", opacity: 0.85 },
  footer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "8px",
    marginTop: "14px",
  },
  indicators: { display: "inline-flex", alignItems: "center", gap: "5px" },
  dot: {
    width: "6px",
    height: "6px",
    borderRadius: "50%",
    backgroundColor: "color-mix(in srgb, currentColor 25%, transparent)",
  },
  dotActive: { width: "14px", borderRadius: "3px", backgroundColor: "currentColor" },
  actions: { display: "inline-flex", alignItems: "center", gap: "8px" },
  arrow: getArrowStyle("var(--tour-bg)", "var(--tour-border)"),
});

export function Tour({
  steps,
  open: openProp,
  current: currentProp,
  onChange,
  onClose,
  onFinish,
  mask = true,
  type = "default",
  arrow = true,
  zIndex = 10010,
  className,
  style,
}: TourProps) {
  const styles = useStyles();
  const [innerOpen, setInnerOpen] = useState(openProp ?? false);
  const [innerCurrent, setInnerCurrent] = useState(0);
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [closing, setClosing] = useState(false);
  const [prevHover, setPrevHover] = useState(false);
  const bubbleRef = useRef<HTMLDivElement>(null);

  const open = openProp ?? innerOpen;
  const current = currentProp ?? innerCurrent;
  const maskRefs = useRef<Array<HTMLDivElement | null>>([]);
  const arrowRef = useRef<HTMLSpanElement>(null);
  const motionTimer = useRef<number | undefined>(undefined);
  const step = steps[Math.min(Math.max(current, 0), steps.length - 1)];
  const stepType = step?.type ?? type;
  const palette = PALETTE[stepType];
  const showArrow = (step?.arrow ?? arrow) && !!placed?.arrow;
  const masked = step ? (typeof mask === "object" ? true : mask) : false;
  const maskColor = typeof mask === "object" ? (mask.color ?? "rgba(0,0,0,0.45)") : "rgba(0,0,0,0.45)";

  const goTo = useCallback((next: number) => {
    if (currentProp === undefined) setInnerCurrent(next);
    onChange?.(next);
  }, [currentProp, onChange]);

  const close = useCallback(() => {
    if (currentProp === undefined) {
      setInnerOpen(false);
      setInnerCurrent(0);
    }
    onClose?.();
  }, [currentProp, onClose]);

  const measure = useCallback(() => {
    if (!step) return;
    const target = resolveTarget(step.target);
    const rect = target?.getBoundingClientRect() ?? null;
    const bubble = bubbleRef.current;
    const size = {
      width: bubble?.offsetWidth ?? 280,
      height: bubble?.offsetHeight ?? 120,
    };
    setPlaced(placeBubble(rect, size, step.placement ?? "bottom", window.innerWidth, window.innerHeight));
    setSpot(rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null);
  }, [step]);

  // Scroll only when the step changes — doing this inside measure() would
  // re-trigger itself on every scroll event.
  useLayoutEffect(() => {
    if (!open || !step) return;
    const target = resolveTarget(step.target);
    if (target && step.scrollIntoView !== false) {
      target.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [open, current, step]);

  // Install the transition on the *existing* DOM nodes before the new
  // geometry is committed. React class changes are too late — the browser
  // has already applied the new coordinates by the time the class lands.
  useLayoutEffect(() => {
    if (!open) return;
    const ease = breeze.ease.standard;
    maskRefs.current.forEach((el) => {
      if (el) el.style.transition = `left 260ms ${ease}, top 260ms ${ease}, width 260ms ${ease}, height 260ms ${ease}`;
    });
    const bubbleMotion = `left 260ms ${ease}, top 260ms ${ease}`;
    if (bubbleRef.current) bubbleRef.current.style.transition = bubbleMotion;
    if (arrowRef.current) arrowRef.current.style.transition = bubbleMotion;
    if (motionTimer.current !== undefined) window.clearTimeout(motionTimer.current);
    motionTimer.current = window.setTimeout(() => {
      maskRefs.current.forEach((el) => { if (el) el.style.transition = ""; });
      if (bubbleRef.current) bubbleRef.current.style.transition = "";
      if (arrowRef.current) arrowRef.current.style.transition = "";
      motionTimer.current = undefined;
    }, 320);
  }, [open, current]);

  useLayoutEffect(() => {
    if (!open) { setPlaced(null); setSpot(null); return; }
    measure();
  }, [open, current, measure]);

  // The first pass uses an estimated bubble size; re-measure once the real
  // bubble is mounted so placement and the arrow use its actual dimensions.
  useLayoutEffect(() => {
    if (!open || !placed || !bubbleRef.current) return;
    measure();
  }, [open, !!placed, measure]);

  useEffect(() => {
    setPrevHover(false);
  }, [current]);

  useEffect(() => {
    if (!open) return;
    const onScroll = () => {
      // Keep up with the page instead of trailing behind it.
      if (motionTimer.current !== undefined) window.clearTimeout(motionTimer.current);
      maskRefs.current.forEach((el) => { if (el) el.style.transition = ""; });
      if (bubbleRef.current) bubbleRef.current.style.transition = "";
      if (arrowRef.current) arrowRef.current.style.transition = "";
      measure();
    };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [open, measure]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") goTo(Math.min(current + 1, steps.length - 1));
      if (e.key === "ArrowLeft") goTo(Math.max(current - 1, 0));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close, goTo, current, steps.length]);

  const finish = () => {
    onFinish?.();
    close();
  };

  if (!open || !step || !placed) return null;

  const next = () => {
    if (current === steps.length - 1) finish();
    else goTo(current + 1);
  };

  // Four rectangles instead of one full-screen overlay: the target hole
  // remains clickable, while the rest of the page is blocked in modal mode.
  const edge = 4;
  const hole = spot
    ? { left: spot.left - edge, top: spot.top - edge, right: spot.left + spot.width + edge, bottom: spot.top + spot.height + edge }
    : null;
  const pieces: Spot[] = hole ? [
    { left: 0, top: 0, width: window.innerWidth, height: Math.max(0, hole.top) },
    { left: 0, top: hole.bottom, width: window.innerWidth, height: Math.max(0, window.innerHeight - hole.bottom) },
    { left: 0, top: hole.top, width: Math.max(0, hole.left), height: hole.bottom - hole.top },
    { left: hole.right, top: hole.top, width: Math.max(0, window.innerWidth - hole.right), height: hole.bottom - hole.top },
  ] : [];

  return createPortal(
    <div className={styles.layer} style={{ zIndex }}>
      {masked && pieces.map((piece, i) => piece.width > 0 && piece.height > 0 && (
        <div
          key={i}
          ref={(el) => { maskRefs.current[i] = el; }}
          className={styles.maskPiece}
          style={{ ...piece, backgroundColor: maskColor }}
        />
      ))}
      <div
        ref={bubbleRef}
        role="dialog"
        aria-label={typeof step.title === "string" ? step.title : "Tour"}
        className={[
          styles.bubble,
          closing ? styles.bubbleClosing : undefined,
          className,
        ].filter(Boolean).join(" ")}
        style={{
          ...style,
          left: placed.left,
          top: placed.top,
          backgroundColor: palette.bg,
          color: palette.color,
          borderColor: palette.border,
          "--tour-bg": palette.bg,
          "--tour-border": palette.border,
        } as CSSProperties}
      >
        {step.cover !== undefined && <div className={styles.cover}>{step.cover}</div>}
        {step.title !== undefined && <div className={styles.title}>{step.title}</div>}
        {step.description !== undefined && (
          <div className={styles.description} style={{ color: palette.subtle }}>{step.description}</div>
        )}
        <div className={styles.footer}>
          <span className={styles.indicators} aria-label={`Step ${current + 1} of ${steps.length}`}>
            {steps.map((_, i) => (
              <span key={i} className={[styles.dot, i === current ? styles.dotActive : undefined].filter(Boolean).join(" ")} />
            ))}
          </span>
          <span className={styles.actions}>
            {current > 0 && (
              <Button
                size="sm"
                variant="text"
                style={{
                  color: palette.color,
                  // Inline style wins over the shared text-button hover chip,
                  // which is neutral and looks wrong on a brand-coloured card.
                  backgroundColor: stepType === "primary" && prevHover
                    ? "color-mix(in srgb, var(--breeze-text-on-brand) 18%, transparent)"
                    : undefined,
                }}
                onMouseEnter={() => setPrevHover(true)}
                onMouseLeave={() => setPrevHover(false)}
                onClick={() => goTo(current - 1)}
              >
                Previous
              </Button>
            )}
            <Button size="sm" variant="primary" onClick={next}>
              {current === steps.length - 1 ? "Finish" : (step.nextButtonText ?? "Next")}
            </Button>
          </span>
        </div>
        {showArrow && placed.arrow && (
          <span ref={arrowRef} className={styles.arrow} style={placed.arrow} />
        )}
        <button type="button" className={styles.close} aria-label="Close" onClick={close}>
          <DismissRegular />
        </button>
      </div>
    </div>,
    document.body,
  );
}
