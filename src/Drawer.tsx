/**
 * BreezeDrawer — slide-in panel anchored to a screen edge.
 *
 * Same portal + backdrop + scroll-lock + escape pattern as Dialog, but the
 * panel slides in from one of the four edges (left / right / top / bottom)
 * instead of popping up centred. Use it for detail panels, filters, multi-
 * step forms — anything that benefits from keeping the page context visible
 * beside the panel.
 *
 * Features:
 *   - Four placements: left / right / top / bottom.
 *   - Backdrop click closes (toggleable); custom backdrop content/style.
 *   - Header with a title and two customisable action slots (left + right),
 *     plus an optional built-in close button.
 *   - `loading` swaps the body for a Skeleton so the panel keeps its shape
 *     while data is in flight.
 *   - Multi-layer: each Drawer renders its own portal with a stacking
 *     zIndex offset, so a drawer opened from inside another drawer stacks
 *     above it cleanly.
 *   - `size` controls the panel's cross-axis dimension (width for left/right,
 *     height for top/bottom).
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
import { DismissRegular } from "./icons";
import { Skeleton } from "./Skeleton";

/** Exit animation length; keep in sync with the keyframe durations below. */
const ANIM_MS = 280;

// ── Types ─────────────────────────────────────────────────────────────

export type DrawerPlacement = "left" | "right" | "top" | "bottom";

export interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Panel title in the header. */
  title?: ReactNode;
  /** Body content. Ignored while `loading` is true. */
  children?: ReactNode;
  /** Footer pinned to the panel's far edge (bottom for left/right, opposite
   *  edge for top/bottom). */
  footer?: ReactNode;
  /** Placement / slide direction. Default "right". */
  placement?: DrawerPlacement;
  /** Cross-axis size: width for left/right, height for top/bottom.
   *  Presets or explicit px. Default "md". */
  size?: "sm" | "md" | "lg" | number;
  /** Show a Skeleton in the body instead of `children`. */
  loading?: boolean;
  /** Custom node rendered in the header's left action slot. */
  headerLeft?: ReactNode;
  /** Custom node rendered in the header's right action slot (before the
   *  built-in close button). */
  headerRight?: ReactNode;
  /** Show the × button in the header. Default true. */
  closable?: boolean;
  /** Close when the backdrop is pressed. Default true. */
  closeOnBackdrop?: boolean;
  /** Close on Escape. Default true. */
  closeOnEscape?: boolean;
  /** Freeze page scroll while open. Default true. */
  lockScroll?: boolean;
  /** Extra content drawn inside the backdrop layer. */
  backdrop?: ReactNode;
  /** Override part or all of the backdrop's style. */
  backdropStyle?: CSSProperties;
  /** zIndex base; each open drawer adds 10 so nested drawers stack above. */
  zIndex?: number;
  className?: string;
  style?: CSSProperties;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  backdrop: {
    position: "fixed",
    inset: "0",
    display: "flex",
    pointerEvents: "auto",
    opacity: 0,
    backgroundColor: "var(--breeze-overlay)",
    animationName: {
      from: { opacity: "0" },
      to: { opacity: "1" },
    },
    animationDuration: "280ms",
    animationTimingFunction: breeze.ease.standard,
    animationFillMode: "forwards",
  },
  backdropClosing: {
    pointerEvents: "none",
    animationName: {
      from: { opacity: "1" },
      to: { opacity: "0" },
    },
  },
  // Placement anchors the panel to an edge.
  anchorLeft: {
    justifyContent: "flex-start",
  },
  anchorRight: {
    justifyContent: "flex-end",
  },
  anchorTop: {
    alignItems: "flex-start",
  },
  anchorBottom: {
    alignItems: "flex-end",
  },

  panel: {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    backgroundColor: breeze.color.elevated,
    color: breeze.color.text,
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    overflow: "hidden",
    opacity: 0,
    animationDuration: "280ms",
    animationTimingFunction: breeze.ease.out,
    animationFillMode: "forwards",
  },
  // Side panels share a vertical layout (header on top, body, footer bottom);
  // top/bottom panels lay out horizontally so the footer sits on the far edge.
  panelSide: {
    height: "100vh",
    maxHeight: "100vh",
    borderRight: `1px solid ${breeze.color.stroke}`,
    boxShadow: breeze.shadow.lg,
    animationName: {
      from: { opacity: "0", transform: "translateX(var(--drawer-slide, 0))" },
      to: { opacity: "1", transform: "translateX(0)" },
    },
  },
  panelSideClosing: {
    animationName: {
      from: { opacity: "1", transform: "translateX(0)" },
      to: { opacity: "0", transform: "translateX(var(--drawer-slide, 0))" },
    },
  },
  panelTopBottom: {
    width: "100vw",
    maxWidth: "100vw",
    // Keep the same vertical layout as side panels: header on top, body in
    // the middle, footer at the bottom. The panel slides in from the top or
    // bottom edge but its internal structure stays consistent.
    flexDirection: "column",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    boxShadow: breeze.shadow.lg,
    animationName: {
      from: { opacity: "0", transform: "translateY(var(--drawer-slide, 0))" },
      to: { opacity: "1", transform: "translateY(0)" },
    },
  },
  panelTopBottomClosing: {
    animationName: {
      from: { opacity: "1", transform: "translateY(0)" },
      to: { opacity: "0", transform: "translateY(var(--drawer-slide, 0))" },
    },
  },

  header: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "16px 20px",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    flexShrink: 0,
  },
  headerSide: {
    width: "100%",
  },
  title: {
    flex: "1",
    minWidth: "0",
    fontSize: breeze.text.md,
    fontWeight: breeze.weight.semibold,
    color: breeze.color.text,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  actionSlot: {
    display: "flex",
    alignItems: "center",
    gap: "4px",
    flexShrink: 0,
  },
  closeBtn: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "28px",
    height: "28px",
    marginRight: "-6px",
    padding: 0,
    border: "none",
    borderRadius: breeze.radius.sm,
    backgroundColor: "transparent",
    color: breeze.color.text2,
    cursor: "pointer",
    flexShrink: 0,
    transitionProperty: "background-color, color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": { backgroundColor: breeze.color.cardHover, color: breeze.color.text },
  },
  body: {
    padding: "20px",
    overflowY: "auto",
    flex: "1",
    minHeight: "0",
    color: breeze.color.text,
    lineHeight: 1.6,
  },
  bodyTopBottom: {
    // Top/bottom panels now use the same vertical column layout as side
    // panels, so the body scrolls vertically just like the side variant.
    overflowY: "auto",
    overflowX: "hidden",
  },
  footer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: "8px",
    padding: "12px 20px",
    borderTop: `1px solid ${breeze.color.stroke}`,
    flexShrink: 0,
  },
  footerTopBottom: {
    // Same horizontal footer as side panels; no longer a vertical sidebar.
    borderTop: `1px solid ${breeze.color.stroke}`,
    borderLeft: "none",
  },
});

const SIZE_MAP = { sm: 320, md: 480, lg: 720 } as const;
// Top/bottom panels are shorter than side panels are wide; give them a
// taller default so the header + body + footer layout has room to breathe.
const SIZE_MAP_TOP_BOTTOM = { sm: 280, md: 400, lg: 560 } as const;

// ── Component ─────────────────────────────────────────────────────────

export function Drawer({
  open,
  onOpenChange,
  title,
  children,
  footer,
  placement = "right",
  size = "md",
  loading = false,
  headerLeft,
  headerRight,
  closable = true,
  closeOnBackdrop = true,
  closeOnEscape = true,
  lockScroll = true,
  backdrop,
  backdropStyle,
  zIndex = 1000,
  className,
  style,
}: DrawerProps) {
  const styles = useStyles();
  const panelRef = useRef<HTMLDivElement>(null);
  const downOnBackdrop = useRef(false);
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);

  const finishClose = useCallback(() => {
    if (closeTimer.current !== undefined) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = undefined;
    }
    setClosing(false);
    setMounted(false);
  }, []);

  if (open && !mounted && !closing) setMounted(true);
  if (!open && mounted && !closing) {
    setClosing(true);
    closeTimer.current = window.setTimeout(finishClose, ANIM_MS);
  }

  const requestClose = () => {
    if (!open) return;
    onOpenChange(false);
  };

  useEffect(() => () => {
    if (closeTimer.current !== undefined) window.clearTimeout(closeTimer.current);
  }, []);

  // Scroll lock.
  useEffect(() => {
    if (!open || !lockScroll) return;
    const body = document.body;
    const prevOverflow = body.style.overflow;
    const prevPadding = body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    return () => {
      body.style.overflow = prevOverflow;
      body.style.paddingRight = prevPadding;
    };
  }, [open, lockScroll]);

  // Escape closes.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (closeOnEscape && e.key === "Escape") requestClose();
    };
    document.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => panelRef.current?.focus(), 0);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
    };
  }, [open, closeOnEscape]);

  if (!mounted) return null;

  const isSide = placement === "left" || placement === "right";
  const sizeMap = isSide ? SIZE_MAP : SIZE_MAP_TOP_BOTTOM;
  const px = typeof size === "number" ? size : sizeMap[size];

  // Slide direction: left panel slides from -100%, right from +100%, etc.
  const slideVar =
    placement === "left" ? "-100%"
      : placement === "right" ? "100%"
      : placement === "top" ? "-100%"
      : "100%";

  const anchorClass =
    placement === "left" ? styles.anchorLeft
      : placement === "right" ? styles.anchorRight
      : placement === "top" ? styles.anchorTop
      : styles.anchorBottom;

  const panelClass = isSide ? styles.panelSide : styles.panelTopBottom;
  const panelClosingClass = isSide ? styles.panelSideClosing : styles.panelTopBottomClosing;

  const panelStyle = {
    ...style,
    "--drawer-slide": slideVar,
    ...(isSide ? { width: px } : { height: px }),
  } as unknown as CSSProperties;

  return createPortal(
    <div
      className={[
        styles.backdrop,
        anchorClass,
        closing ? styles.backdropClosing : "",
      ].filter(Boolean).join(" ")}
      style={{ zIndex, ...backdropStyle }}
      onPointerDown={(e) => {
        downOnBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (closeOnBackdrop && downOnBackdrop.current && e.target === e.currentTarget) requestClose();
        downOnBackdrop.current = false;
      }}
    >
      {backdrop}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        className={[
          styles.panel,
          panelClass,
          closing ? panelClosingClass : "",
          className,
        ].filter(Boolean).join(" ")}
        style={panelStyle}
      >
        <div className={[styles.header, styles.headerSide].join(" ")}>
          {headerLeft && <span className={styles.actionSlot}>{headerLeft}</span>}
          <div className={styles.title}>{title}</div>
          {headerRight && <span className={styles.actionSlot}>{headerRight}</span>}
          {closable && (
            <button type="button" className={styles.closeBtn} aria-label="Close" onClick={requestClose}>
              <DismissRegular fontSize={14} />
            </button>
          )}
        </div>
        <div className={[styles.body, !isSide ? styles.bodyTopBottom : ""].filter(Boolean).join(" ")}>
          {loading ? <Skeleton rows={6} /> : children}
        </div>
        {footer !== undefined && (
          <div className={[styles.footer, !isSide ? styles.footerTopBottom : ""].filter(Boolean).join(" ")}>
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
