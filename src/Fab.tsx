/**
 * BreezeFab — floating action button (MD3-aligned).
 *
 * Variants:
 *   - primary  : brand-colored fill, white text/icon (the default)
 *   - standard : surface-colored fill with subtle stroke, regular text
 *
 * Modes:
 *   - icon-only (default): 56px circle
 *   - extended (when `text` is set): pill-shaped, icon + label side by side
 *
 * The `visible` prop controls visibility with a smooth scale + opacity
 * transition — when false the button scales down to 0 and fades out,
 * when true it scales up to 1 and fades in.
 *
 * Usage:
 *   <Fab icon={<ArrowUpRegular />} visible={scrolled} onClick={scrollToTop} />
 *   <Fab icon={<AddRegular />} text="New" variant="primary" visible onClick={...} />
 */

import { forwardRef, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { Tooltip } from "./Tooltip";

export type FabVariant = "primary" | "standard";

const useStyles = makeStyles({
  root: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    columnGap: "8px",
    height: "56px",
    minWidth: "56px",
    paddingInline: "16px",
    borderRadius: breeze.radius.full,
    border: "none",
    cursor: "pointer",
    userSelect: "none",
    fontFamily: breeze.font.family,
    fontSize: breeze.text.md,
    fontWeight: breeze.weight.medium,
    lineHeight: "1",
    whiteSpace: "nowrap",
    boxShadow: breeze.shadow.lg,
    transitionProperty: "background-color, color, border-color, box-shadow, transform",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":active": {
      transform: "scale(0.92)",
    },
    ":focus-visible": {
      outline: `2px solid ${breeze.color.brand}`,
      outlineOffset: "2px",
    },
  },
  // Floating (fixed-position) — default for standalone Fabs.
  floating: {
    position: "fixed",
    bottom: "24px",
    right: "24px",
    zIndex: "100",
  },
  // Absolute-positioned — for demos / isolated containers. The parent
  // must be position: relative. Offset matches the fixed variant.
  floatingAbsolute: {
    position: "absolute",
    bottom: "24px",
    right: "24px",
    zIndex: "100",
  },
  // Icon-only: circular (width = height = 56px, no horizontal padding).
  iconOnly: {
    width: "56px",
    minWidth: "56px",
    paddingInline: "0",
  },
  // ── Primary variant: brand fill ─────────────────────────────────────
  primary: {
    backgroundColor: breeze.color.brand,
    color: breeze.color.textOnBrand,
    ":hover": {
      backgroundColor: breeze.color.brandHover,
    },
    ":active": {
      backgroundColor: breeze.color.brandPressed,
    },
  },
  // ── Standard variant: surface fill + stroke ─────────────────────────
  standard: {
    backgroundColor: breeze.color.elevated,
    color: breeze.color.text,
    border: `1px solid ${breeze.color.stroke}`,
    ":hover": {
      backgroundColor: breeze.color.cardHover,
    },
    ":active": {
      backgroundColor: breeze.color.surface2,
    },
  },
  icon: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "24px",
    flexShrink: 0,
  },
  label: {
    fontSize: breeze.text.md,
    fontWeight: breeze.weight.medium,
  },
});

export interface FabProps {
  /** Icon element (typically a Fluent icon like <ArrowUpRegular />). */
  icon: ReactNode;
  /** Optional label text. When set, the FAB becomes an extended (pill) FAB. */
  text?: string;
  /** Visual style. primary = brand fill; standard = surface fill + stroke. */
  variant?: FabVariant;
  /** Whether the button is visible. Animates in/out on toggle. */
  visible: boolean;
  /** Click handler. */
  onClick: () => void;
  /** Accessibility label. */
  "aria-label": string;
  /**
   * Positioning mode.
   *   - "fixed" (default): fixed to the bottom-right of the viewport.
   *   - "absolute": absolute-positioned relative to the nearest
   *     positioned ancestor (use for demos / isolated containers).
   *   - false: no positioning, flows in normal layout (for FabGroup).
   */
  floating?: "fixed" | "absolute" | false;
  /** Override position. Default: fixed bottom-right. */
  style?: React.CSSProperties;
  className?: string;
}

export const Fab = forwardRef<HTMLButtonElement, FabProps>(function Fab(
  {
    icon,
    text,
    variant = "standard",
    visible,
    onClick,
    "aria-label": ariaLabel,
    floating = "fixed",
    style,
    className,
  },
  ref,
) {
  const styles = useStyles();
  const isIconOnly = !text;

  // Mount/unmount animation without framer-motion:
  // keep the button in the DOM for one transition cycle after `visible`
  // flips to false, so the exit animation can play.
  const [mounted, setMounted] = useState(visible);
  const [shown, setShown] = useState(visible);
  useEffect(() => {
    if (visible) {
      setMounted(true);
      // next frame: flip to shown so the enter transition runs
      const raf = requestAnimationFrame(() => setShown(true));
      return () => cancelAnimationFrame(raf);
    } else {
      setShown(false);
      const t = setTimeout(() => setMounted(false), 300);
      return () => clearTimeout(t);
    }
  }, [visible]);

  const classes = [
    styles.root,
    floating === "fixed" && styles.floating,
    floating === "absolute" && styles.floatingAbsolute,
    isIconOnly && styles.iconOnly,
    variant === "standard" ? styles.standard : styles.primary,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (!mounted) return null;

  // Callers (e.g. SpeedDial) drive their own enter/exit transform, opacity
  // and timing. Don't overwrite those with the visibility animation when
  // they were supplied explicitly.
  const visualStyle: CSSProperties = { ...style };
  if (visualStyle.transform === undefined) {
    visualStyle.transform = shown ? "scale(1)" : "scale(0)";
  }
  if (visualStyle.opacity === undefined) {
    visualStyle.opacity = shown ? 1 : 0;
  }
  if (visualStyle.transition === undefined) {
    visualStyle.transition =
      "transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1)";
  }

  return (
    <button
      ref={ref}
      type="button"
      className={classes}
      aria-label={ariaLabel}
      onClick={onClick}
      style={visualStyle}
    >
      <span className={styles.icon}>{icon}</span>
      {text && <span className={styles.label}>{text}</span>}
    </button>
  );
});

// ── FabGroup ──────────────────────────────────────────────────────────

/**
 * BreezeFabGroup — lay out multiple Fabs in a fixed-position stack.
 *
 * The group owns the fixed corner positioning; each Fab inside should
 * set `floating={false}` so it flows naturally within the group's flex
 * container. Supports vertical (default) or horizontal layout, custom
 * corner/offset, and a gap between items.
 *
 * Usage:
 *   <FabGroup placement="bottom-right" direction="vertical" gap={12}>
 *     <Fab floating={false} icon={<AddRegular />} visible onClick={...} aria-label="Add" />
 *     <Fab floating={false} icon={<ArrowUpRegular />} visible onClick={...} aria-label="Top" />
 *   </FabGroup>
 */

export type FabGroupPlacement =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export type FabGroupDirection = "vertical" | "horizontal";

export interface FabGroupProps {
  children: ReactNode;
  /** Corner to anchor the group. Default "bottom-right". */
  placement?: FabGroupPlacement;
  /** Stack direction. Default "vertical". */
  direction?: FabGroupDirection;
  /** Gap between Fabs in px. Default 12. */
  gap?: number;
  /** Offset from the viewport edges in px. Default 24. */
  offset?: number;
  /**
   * Positioning mode.
   *   - "fixed" (default): fixed to the viewport corner.
   *   - "absolute": absolute-positioned relative to the nearest
   *     positioned ancestor (use for demos / isolated containers).
   */
  floating?: "fixed" | "absolute";
  className?: string;
  style?: React.CSSProperties;
}

const groupUseStyles = makeStyles({
  group: {
    zIndex: "100",
    display: "inline-flex",
  },
  groupFixed: {
    position: "fixed",
  },
  groupAbsolute: {
    position: "absolute",
  },
  vertical: {
    flexDirection: "column",
  },
  horizontal: {
    flexDirection: "row",
  },
  topLeft: { top: "0", left: "0" },
  topRight: { top: "0", right: "0" },
  bottomLeft: { bottom: "0", left: "0" },
  bottomRight: { bottom: "0", right: "0" },
});

export function FabGroup({
  children,
  placement = "bottom-right",
  direction = "vertical",
  gap = 12,
  offset = 24,
  floating = "fixed",
  className,
  style,
}: FabGroupProps) {
  const styles = groupUseStyles();

  const placementClass =
    placement === "top-left" ? styles.topLeft :
    placement === "top-right" ? styles.topRight :
    placement === "bottom-left" ? styles.bottomLeft :
    styles.bottomRight;

  const classes = [
    styles.group,
    floating === "fixed" ? styles.groupFixed : styles.groupAbsolute,
    placementClass,
    direction === "vertical" ? styles.vertical : styles.horizontal,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  // Offset via padding so Fabs respect the gap from the viewport edge.
  const padding: React.CSSProperties = {};
  if (placement.startsWith("top")) padding.paddingTop = `${offset}px`;
  if (placement.startsWith("bottom")) padding.paddingBottom = `${offset}px`;
  if (placement.endsWith("left")) padding.paddingLeft = `${offset}px`;
  if (placement.endsWith("right")) padding.paddingRight = `${offset}px`;
  if (direction === "vertical") {
    padding.rowGap = `${gap}px`;
  } else {
    padding.columnGap = `${gap}px`;
  }

  return (
    <div className={classes} style={{ ...padding, ...style }}>
      {children}
    </div>
  );
}

// ── SpeedDial ─────────────────────────────────────────────────────────

/**
 * BreezeSpeedDial — a Fab that expands into a stack of action Fabs.
 *
 * Renders a single primary Fab. On hover or click it reveals a vertical
 * stack of secondary Fabs above it, each with an optional label tooltip.
 * The whole cluster (trigger + actions) is one hover region, so moving the
 * pointer from the trigger up to an action Fab does NOT collapse the dial.
 *
 * Hover/click coordination (the tricky part):
 *   - Hover opens, leave closes (with a small close delay).
 *   - Click toggles a "pinned" state. When pinned the dial stays open even
 *     after the pointer leaves — so click-to-open then click-to-close works
 *     reliably without hover fighting the click. This is what fixes the
 *     "click opens but won't close" problem: a click that opens pins the
 *     dial, and the next click unpins + closes.
 *
 * Usage:
 *   <SpeedDial
 *     icon={<AddRegular />}
 *     aria-label="Actions"
 *     actions={[
 *       { key: "edit", icon: <EditRegular />, label: "Edit", onClick: onEdit },
 *     ]}
 *   />
 */

export interface SpeedDialAction {
  /** Stable key. */
  key: string;
  /** Icon for the action Fab. */
  icon: ReactNode;
  /** Label shown as a tooltip beside the Fab (and used for aria-label). */
  label: string;
  /** Visual variant of the action Fab. Default "standard". */
  variant?: FabVariant;
  onClick?: () => void;
}

export interface SpeedDialProps {
  /** The trigger Fab icon. */
  icon: ReactNode;
  /** Trigger Fab variant. Default "primary". */
  variant?: FabVariant;
  /** Accessibility label for the trigger. */
  "aria-label": string;
  /** Action Fabs revealed on open. */
  actions: SpeedDialAction[];
  /**
   * Positioning mode, same semantics as Fab.
   *   - "fixed" (default): fixed to the bottom-right of the viewport.
   *   - "absolute": absolute-positioned relative to the nearest positioned
   *     ancestor (use for demos / isolated containers).
   *   - false: no positioning, flows in normal layout.
   */
  floating?: "fixed" | "absolute" | false;
  /** Gap between action Fabs and between the top action and the trigger, in px. Default 12. */
  gap?: number;
  /** Close delay after the pointer leaves the cluster, in ms. Default 150. */
  closeDelay?: number;
  /** Rotate the trigger icon 45° when open. Default true. */
  rotateIconOnOpen?: boolean;
  className?: string;
  style?: CSSProperties;
}

const speedDialUseStyles = makeStyles({
  root: {
    display: "inline-flex",
    flexDirection: "column",
    alignItems: "flex-end",
    zIndex: "100",
  },
  floatingFixed: {
    position: "fixed",
    bottom: "24px",
    right: "24px",
  },
  floatingAbsolute: {
    position: "absolute",
    bottom: "24px",
    right: "24px",
  },
  // Only in-flow mode needs a positioning context for the absolute action
  // stack. Fixed/absolute modes already establish one via their own class;
  // setting `position` on the base class would compete with them.
  floatingStatic: {
    position: "relative",
  },
  actions: {
    position: "absolute",
    right: "0",
    bottom: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
  },
  actionItem: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  triggerIcon: {
    display: "inline-flex",
    transitionProperty: "transform",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
  },
});

export function SpeedDial({
  icon,
  variant = "primary",
  "aria-label": ariaLabel,
  actions,
  floating = "fixed",
  gap = 12,
  closeDelay = 150,
  rotateIconOnOpen = true,
  className,
  style,
}: SpeedDialProps) {
  const styles = speedDialUseStyles();
  const [open, setOpen] = useState(false);
  // pinned: the dial was opened by a click and should stay open until the
  // next click, regardless of hover. This decouples click-toggle from hover
  // so the two never fight over the `open` state.
  const [pinned, setPinned] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);

  const clearCloseTimer = useCallback(() => {
    if (closeTimer.current !== undefined) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = undefined;
    }
  }, []);

  const handleEnter = useCallback(() => {
    // Hover only opens when the dial isn't pinned by a click.
    if (pinned) return;
    clearCloseTimer();
    setOpen(true);
  }, [pinned, clearCloseTimer]);

  const handleLeave = useCallback(() => {
    // Hover only closes when the dial isn't pinned by a click.
    if (pinned) return;
    clearCloseTimer();
    closeTimer.current = window.setTimeout(() => setOpen(false), closeDelay);
  }, [pinned, clearCloseTimer, closeDelay]);

  const handleTriggerClick = useCallback(() => {
    clearCloseTimer();
    // Toggle: closing un-pins, opening pins.
    setPinned((prev) => {
      const next = !prev;
      setOpen(next);
      return next;
    });
  }, [clearCloseTimer]);

  const handleActionClick = useCallback((action: SpeedDialAction) => {
    action.onClick?.();
    setOpen(false);
    setPinned(false);
  }, []);

  useEffect(() => clearCloseTimer, [clearCloseTimer]);

  const rootClasses = [
    styles.root,
    floating === "fixed" && styles.floatingFixed,
    floating === "absolute" && styles.floatingAbsolute,
    floating === false && styles.floatingStatic,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={rootClasses}
      style={{ rowGap: `${gap}px`, ...style }}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      {/* Action stack — always rendered so the enter animation can play;
          visibility is driven by per-item transform/opacity. */}
      <div
        className={styles.actions}
        style={{
          rowGap: `${gap}px`,
          marginBottom: `${gap}px`,
          pointerEvents: open ? "auto" : "none",
        }}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
      >
        {actions.map((action, i) => {
          // Stagger: actions further from the trigger start later.
          const delay = open ? i * 35 : (actions.length - 1 - i) * 25;
          return (
            <div key={action.key} className={styles.actionItem}>
              <Tooltip content={action.label} placement="left">
                <Fab
                  floating={false}
                  icon={action.icon}
                  variant={action.variant ?? "standard"}
                  visible
                  aria-label={action.label}
                  onClick={() => handleActionClick(action)}
                  style={{
                    transform: open ? "scale(1)" : "scale(0)",
                    opacity: open ? 1 : 0,
                    transition:
                      "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease",
                    transitionDelay: `${delay}ms`,
                    pointerEvents: open ? "auto" : "none",
                  }}
                />
              </Tooltip>
            </div>
          );
        })}
      </div>

      {/* Trigger */}
      <Fab
        floating={false}
        icon={
          <span
            className={styles.triggerIcon}
            style={{ transform: open && rotateIconOnOpen ? "rotate(45deg)" : "rotate(0deg)" }}
          >
            {icon}
          </span>
        }
        variant={variant}
        visible
        aria-label={ariaLabel}
        onClick={handleTriggerClick}
      />
    </div>
  );
}
