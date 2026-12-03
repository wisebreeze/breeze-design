/**
 * BreezeDialog — modal dialog with a backdrop.
 *
 * Portalled to document.body and rendered above everything else. While open
 * it locks page scroll and makes the rest of the page inert, so neither
 * scrolling nor clicking leaks to the content underneath. The backdrop is
 * customisable (children of the backdrop layer), the panel takes a title,
 * body content and footer, and Escape / backdrop clicks can be disabled.
 *
 * Usage:
 *   <Dialog open={open} onOpenChange={setOpen} title="Rename"
 *     footer={<><Button>Cancel</Button><Button variant="primary">Save</Button></>}>
 *     <Input />
 *   </Dialog>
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

/** Exit animation length; keep in sync with the keyframe durations. */
const ANIM_MS = 260;

// Backdrop and panel share one animation slot per phase: enter fades the
// backdrop in and pops the panel up, exit reverses both. Each phase animates
// the custom properties the element's base style already reads.
const ANIM_VARS = {
  // Backdrop only fades; the panel pops. Separate slots so the backdrop never
  // picks up the panel's transform.
  enter: {
    "--dlg-fade": "breeze-dialog-fade-in",
    "--dlg-pop": "breeze-dialog-pop-in",
    "--dlg-bg": "var(--breeze-overlay)",
    "--dlg-xform": "translateY(10px) scale(0.96)",
  },
  exit: {
    "--dlg-fade": "breeze-dialog-fade-out",
    "--dlg-pop": "breeze-dialog-pop-out",
    "--dlg-bg": "var(--breeze-overlay)",
    "--dlg-xform": "translateY(10px) scale(0.96)",
  },
} as const;

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** Panel width preset or explicit px. Default "md". */
  width?: "sm" | "md" | "lg" | number;
  /** Extra content drawn inside the backdrop layer (e.g. a visual). */
  backdrop?: ReactNode;
  /** Override part or all of the backdrop's style. */
  backdropStyle?: CSSProperties;
  /** Show the × button in the header. Default true. */
  closable?: boolean;
  /** Close when the backdrop is pressed. Default true. */
  closeOnBackdrop?: boolean;
  /** Close on Escape. Default true. */
  closeOnEscape?: boolean;
  /** Vertically centre the panel. Default true. */
  centered?: boolean;
  /** Freeze page scroll while open. Default true. */
  lockScroll?: boolean;
  /** Show a Skeleton in the body instead of `children`. Default false. */
  loading?: boolean;
  className?: string;
  style?: CSSProperties;
}

const useStyles = makeStyles({
  // Enter / exit retarget the `--dlg-*` custom properties instead of swapping
  // keyframe sets: the backdrop and panel each own one animation slot, so the
  // backdrop only ever fades and never inherits the panel's transform.
  backdrop: {
    position: "fixed",
    inset: "0",
    zIndex: 20000,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
    opacity: 0,
    backgroundColor: "var(--dlg-bg)",
    animationName: "var(--dlg-fade)",
    animationDuration: "260ms",
    animationTimingFunction: breeze.ease.standard,
    animationFillMode: "forwards",
  },
  // Both phases keep the layer interactive, but an exiting backdrop must not
  // swallow clicks that land during its 260ms fade.
  backdropClosing: {
    pointerEvents: "none",
  },
  backdropTop: { alignItems: "flex-start" },

  panel: {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    maxHeight: "calc(100vh - 48px)",
    maxWidth: "100%",
    borderRadius: breeze.radius.lg,
    backgroundColor: breeze.color.elevated,
    border: `1px solid ${breeze.color.stroke}`,
    boxShadow: breeze.shadow.lg,
    color: breeze.color.text,
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    overflow: "hidden",
    opacity: 0,
    transform: "var(--dlg-xform)",
    animationName: "var(--dlg-pop)",
    animationDuration: "260ms",
    animationTimingFunction: breeze.ease.standard,
    animationFillMode: "forwards",
  },

  header: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "16px 20px",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    flexShrink: 0,
  },
  title: {
    flex: "1",
    minWidth: "0",
    fontSize: breeze.text.md,
    fontWeight: breeze.weight.semibold,
    color: breeze.color.text,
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
  footer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: "8px",
    padding: "12px 20px",
    borderTop: `1px solid ${breeze.color.stroke}`,
    flexShrink: 0,
  },
});

const WIDTH_MAP = { sm: 360, md: 520, lg: 760 } as const;

/** Elements made inert while the dialog is open, restored on close. */
function setBackgroundInert(on: boolean) {
  const nodes = Array.from(document.body.children) as HTMLElement[];
  if (on) {
    nodes.forEach((el) => {
      if (el.dataset.breezeDialogRoot !== undefined) return;
      el.dataset.breezeDialogPrevInert = el.inert ? "1" : "0";
      el.inert = true;
    });
  } else {
    document.querySelectorAll<HTMLElement>("[data-breeze-dialog-prev-inert]").forEach((el) => {
      if (el.dataset.breezeDialogPrevInert === "0") el.inert = false;
      delete el.dataset.breezeDialogPrevInert;
    });
  }
}

export function Dialog({
  open,
  onOpenChange,
  title,
  children,
  footer,
  width = "md",
  backdrop,
  backdropStyle,
  closable = true,
  closeOnBackdrop = true,
  closeOnEscape = true,
  centered = true,
  lockScroll = true,
  loading = false,
  className,
  style,
}: DialogProps) {
  const styles = useStyles();
  const panelRef = useRef<HTMLDivElement>(null);
  const downOnBackdrop = useRef(false);
  // `closing` keeps the portal mounted through the exit animation; `mounted`
  // is the render gate so the open state can animate in from scratch.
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
    // Render-time start of the exit animation, so the panel never flashes
    // as removed before the animation gets a frame.
    setClosing(true);
    closeTimer.current = window.setTimeout(finishClose, ANIM_MS);
  }

  // Exiting dialogs stop blocking the page; the keep-alive timers above are
  // keyed on `open`, not on `mounted`, so they end with the exit animation.
  const requestClose = () => {
    if (!open) return;
    onOpenChange(false);
  };

  useEffect(() => () => {
    if (closeTimer.current !== undefined) window.clearTimeout(closeTimer.current);
  }, []);

  // Scroll lock: hide the body overflow and compensate for the scrollbar so
  // nothing under the dialog can scroll while it is open.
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

  // Background inert so pointer and keyboard focus cannot reach the page.
  useEffect(() => {
    if (!open) return;
    setBackgroundInert(true);
    return () => setBackgroundInert(false);
  }, [open]);

  // Escape closes; move focus into the panel on open.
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

  const px = typeof width === "number" ? width : WIDTH_MAP[width];

  return createPortal(
    <div
      className={[styles.backdrop, !centered && styles.backdropTop, closing && styles.backdropClosing].filter(Boolean).join(" ")}
      style={{ ...ANIM_VARS[closing ? "exit" : "enter"], ...backdropStyle } as CSSProperties}
      data-breeze-dialog-root=""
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
        className={[styles.panel, className].filter(Boolean).join(" ")}
        style={{ width: px, ...style }}
      >
        {(title !== undefined || closable) && (
          <div className={styles.header}>
            <div className={styles.title}>{title}</div>
            {closable && (
              <button type="button" className={styles.closeBtn} aria-label="Close" onClick={requestClose}>
                <DismissRegular fontSize={14} />
              </button>
            )}
          </div>
        )}
        <div className={styles.body}>{loading ? <Skeleton rows={6} /> : children}</div>
        {footer !== undefined && <div className={styles.footer}>{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
