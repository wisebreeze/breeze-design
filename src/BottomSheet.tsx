/**
 * BreezeBottomSheet — bottom-anchored sheet with drag-to-dismiss.
 *
 * A modal panel that slides up from the bottom of the screen. Features:
 *   - Drag handle at the top: a small grab bar the user can pull down
 *     to dismiss the sheet. A drag past the threshold snaps closed;
 *     releasing before the threshold snaps back open.
 *   - Optional close button (top-right), toggleable via `closable`.
 *   - Optional bottom action bar (`footer`) pinned below the body.
 *   - Backdrop click + Escape to close (both toggleable).
 *   - Scroll lock while open.
 *
 * Use it for mobile-style action menus, quick forms, and detail views
 * that benefit from a bottom-anchored, dismissible surface.
 *
 * Usage:
 *   <BottomSheet
 *     open={open}
 *     onOpenChange={setOpen}
 *     title="Sort by"
 *     closable
 *     footer={<Button variant="primary" onClick={apply}>Apply</Button>}
 *   >
 *     <RadioGroup options={...} />
 *   </BottomSheet>
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { DismissRegular } from "./icons";

const ANIM_MS = 280;
const DRAG_THRESHOLD = 120;

// ── Types ─────────────────────────────────────────────────────────────

export interface BottomSheetProps {
  /** Controlled open state. */
  open: boolean;
  /** Called when the sheet requests to close (drag-dismiss, backdrop, escape, ×). */
  onOpenChange: (open: boolean) => void;
  /** Sheet title in the header. */
  title?: ReactNode;
  /** Body content. */
  children?: ReactNode;
  /** Footer action bar pinned to the bottom. */
  footer?: ReactNode;
  /** Show the × close button in the header. Default true. */
  closable?: boolean;
  /** Close when the backdrop is pressed. Default true. */
  closeOnBackdrop?: boolean;
  /** Close on Escape. Default true. */
  closeOnEscape?: boolean;
  /** Freeze page scroll while open. Default true. */
  lockScroll?: boolean;
  /** Max body height as a fraction of viewport height (0–1). Default 0.7. */
  maxHeightRatio?: number;
  /** zIndex base. Default 1000. */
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
    alignItems: "flex-end",
    justifyContent: "center",
    pointerEvents: "auto",
    opacity: 0,
    backgroundColor: "var(--breeze-overlay)",
    animationName: {
      from: { opacity: "0" },
      to: { opacity: "1" },
    },
    animationDuration: `${ANIM_MS}ms`,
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

  sheet: {
    boxSizing: "border-box",
    width: "100%",
    maxWidth: "640px",
    display: "flex",
    flexDirection: "column",
    backgroundColor: breeze.color.elevated,
    color: breeze.color.text,
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    borderRadius: `${breeze.radius.lg} ${breeze.radius.lg} 0 0`,
    boxShadow: breeze.shadow.lg,
    overflow: "hidden",
    opacity: 0,
    transform: "translateY(0)",
    animationName: {
      from: { opacity: "0", transform: "translateY(100%)" },
      to: { opacity: "1", transform: "translateY(0)" },
    },
    animationDuration: `${ANIM_MS}ms`,
    animationTimingFunction: breeze.ease.out,
    animationFillMode: "forwards",
    // Allow transform override during drag via a CSS var.
    // When dragging, inline style sets transform directly.
  },
  sheetClosing: {
    animationName: {
      from: { opacity: "1", transform: "translateY(0)" },
      to: { opacity: "0", transform: "translateY(100%)" },
    },
  },

  // Drag handle area — full-width touch target at the top.
  handle: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "10px 0 4px",
    cursor: "grab",
    touchAction: "none",
    userSelect: "none",
    flexShrink: 0,
  },
  handleDragging: {
    cursor: "grabbing",
  },
  handleBar: {
    width: "36px",
    height: "4px",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.strokeStrong,
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.fast,
  },
  handleBarActive: {
    backgroundColor: breeze.color.brand,
  },

  header: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "8px 16px 12px",
    flexShrink: 0,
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
  closeBtn: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "28px",
    height: "28px",
    borderRadius: breeze.radius.sm,
    border: "none",
    background: "transparent",
    cursor: "pointer",
    color: breeze.color.text3,
    fontSize: "16px",
    flexShrink: 0,
    ":hover": {
      backgroundColor: breeze.color.cardHover,
      color: breeze.color.text,
    },
  },

  body: {
    flex: "1",
    minHeight: "0",
    overflowY: "auto",
    padding: "0 16px 16px",
    WebkitOverflowScrolling: "touch",
  },

  footer: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "12px 16px",
    borderTop: `1px solid ${breeze.color.stroke}`,
    flexShrink: 0,
  },
});

// ── Component ─────────────────────────────────────────────────────────

export function BottomSheet({
  open,
  onOpenChange,
  title,
  children,
  footer,
  closable = true,
  closeOnBackdrop = true,
  closeOnEscape = true,
  lockScroll = true,
  maxHeightRatio = 0.7,
  zIndex = 1000,
  className,
  style,
}: BottomSheetProps) {
  const styles = useStyles();
  const [closing, setClosing] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartY = useRef(0);
  const dragYRef = useRef(0);
  // Once the handle has been dragged, the entrance animation must stay off.
  // Re-enabling `animation: none -> <keyframes>` replays the sheet from
  // translateY(100%), so a snap-back looks like a fresh bottom-to-top reveal.
  const [hasDragged, setHasDragged] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  // ── Open / close lifecycle ──
  // `dragClose` marks a close triggered by dragging past the threshold;
  // the sheet should slide down from the current drag offset rather than
  // replay the CSS close animation from translateY(0).
  const [dragClose, setDragClose] = useState(false);

  const close = useCallback((fromDrag = false) => {
    if (fromDrag) setDragClose(true);
    setClosing(true);
    window.setTimeout(() => {
      setClosing(false);
      setDragClose(false);
      setDragY(0);
      onOpenChange(false);
    }, ANIM_MS);
  }, [onOpenChange]);

  // Sync with external open state.
  useEffect(() => {
    setDragY(0);
    dragYRef.current = 0;
    setIsDragging(false);
    setHasDragged(false);
  }, [open]);

  // Escape to close.
  useEffect(() => {
    if (!open || !closeOnEscape) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, closeOnEscape, close]);

  // Scroll lock.
  useEffect(() => {
    if (!open || !lockScroll) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open, lockScroll]);

  // ── Drag handling ──
  const onPointerDown = (e: ReactPointerEvent) => {
    // Without this the browser starts its native text/URL drag gesture when
    // the pointer leaves the sheet — you end up dragging page text or the
    // address bar instead of the sheet.
    e.preventDefault();
    dragStartY.current = e.clientY;
    setIsDragging(true);
    setHasDragged(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    if (!isDragging) return;
    const delta = e.clientY - dragStartY.current;
    // Only allow downward drag (positive delta). Keep a ref so pointerup
    // reads the latest offset even if state hasn't committed yet.
    const next = Math.max(0, delta);
    dragYRef.current = next;
    setDragY(next);
  };

  const onPointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    if (dragYRef.current > DRAG_THRESHOLD) {
      close(true);
    } else {
      // Snap back to the resting position from the current drag offset.
      // Keep dragY as-is for one frame so the transition from
      // translateY(dragY) → translateY(0) is visible, then clear it.
      requestAnimationFrame(() => {
        setDragY(0);
      });
    }
  };

  if (!open && !closing) return null;

  const backdropClasses = [
    styles.backdrop,
    closing ? styles.backdropClosing : "",
  ].filter(Boolean).join(" ");

  const sheetClasses = [
    styles.sheet,
    closing && !dragClose ? styles.sheetClosing : "",
    className ?? "",
  ].filter(Boolean).join(" ");

  const sheetStyle: CSSProperties = {
    zIndex,
    maxHeight: `${maxHeightRatio * 100}vh`,
    ...style,
  };

  // During drag, override the animation transform with the live offset.
  if (isDragging || dragY > 0 || dragClose || hasDragged) {
    sheetStyle.animation = "none";
    sheetStyle.opacity = closing ? 0 : 1;
    sheetStyle.transition = `transform ${ANIM_MS}ms ${breeze.ease.out}, opacity ${ANIM_MS}ms ${breeze.ease.out}`;
    // Once closing, slide down from wherever the sheet currently sits. The
    // CSS close keyframes can't be used here: `animation: none` is kept on
    // purpose to prevent the entrance keyframes replaying on snap-back.
    sheetStyle.transform = dragClose || closing
      ? "translateY(100%)"
      : `translateY(${dragY}px)`;
  }

  return createPortal(
    <div
      className={backdropClasses}
      style={{ zIndex }}
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) close();
      }}
    >
      <div
        ref={sheetRef}
        className={sheetClasses}
        style={sheetStyle}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
      >
        {/* Drag handle */}
        <div
          className={[styles.handle, isDragging && styles.handleDragging].filter(Boolean).join(" ")}
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className={[styles.handleBar, isDragging && styles.handleBarActive].filter(Boolean).join(" ")} />
        </div>

        {/* Header */}
        {(title || closable) && (
          <div className={styles.header}>
            {title != null && <div className={styles.title}>{title}</div>}
            {closable && (
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => close()}
                aria-label="Close"
              >
                <DismissRegular />
              </button>
            )}
          </div>
        )}

        {/* Body */}
        <div className={styles.body}>{children}</div>

        {/* Footer */}
        {footer != null && <div className={styles.footer}>{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
