/**
 * BreezeSpeedDial — a Fab that expands into a stack of action Fabs.
 *
 * Renders a single primary Fab. On hover or click it reveals a vertical
 * stack of secondary Fabs above it, each with an optional label tooltip.
 * The whole cluster (trigger + actions) is one hover region, so moving the
 * pointer from the trigger up to an action Fab does NOT collapse the dial —
 * the dial only closes when the pointer leaves the entire cluster.
 *
 * Behaviour:
 *   - Hover opens, leave closes (with a small close delay so a quick
 *     pointer dip outside doesn't snap it shut).
 *   - Click toggles too — useful on touch / when hover isn't available.
 *     Clicking an action closes the dial.
 *   - Expand/collapse uses a staggered scale + opacity animation: actions
 *     pop in one after another from bottom to top.
 *   - The trigger icon rotates 45° when open (the classic "+" → "×" feel)
 *     when `rotateIconOnOpen` is set (default true).
 *
 * Usage:
 *   <SpeedDial
 *     icon={<AddRegular />}
 *     aria-label="Actions"
 *     actions={[
 *       { key: "edit",   icon: <EditRegular />,   label: "Edit",   onClick: onEdit },
 *       { key: "share",  icon: <ShareRegular />,  label: "Share",  onClick: onShare },
 *       { key: "delete", icon: <DeleteRegular />, label: "Delete", onClick: onDelete },
 *     ]}
 *   />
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
import { Fab, type FabVariant } from "./Fab";
import { Tooltip } from "./Tooltip";

// ── Types ─────────────────────────────────────────────────────────────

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
   *   - "absolute": absolute-positioned relative to the nearest
   *     positioned ancestor (use for demos / isolated containers).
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

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    display: "inline-flex",
    flexDirection: "column",
    alignItems: "flex-end",
    zIndex: "100",
  },
  // Positioning — mirrors Fab's floating / floatingAbsolute.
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
  actions: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    rowGap: "12px",
    marginBottom: "12px",
  },
  actionItem: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    columnGap: "12px",
    // Each action animates independently; the inline transition + transform
    // are set per-item below.
  },
  triggerIcon: {
    display: "inline-flex",
    transitionProperty: "transform",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
  },
});

// ── Component ─────────────────────────────────────────────────────────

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
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);

  const clearCloseTimer = useCallback(() => {
    if (closeTimer.current !== undefined) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = undefined;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    closeTimer.current = window.setTimeout(() => setOpen(false), closeDelay);
  }, [clearCloseTimer, closeDelay]);

  const openNow = useCallback(() => {
    clearCloseTimer();
    setOpen(true);
  }, [clearCloseTimer]);

  // Cleanup on unmount.
  useEffect(() => clearCloseTimer, [clearCloseTimer]);

  const handleActionClick = useCallback(
    (action: SpeedDialAction) => {
      action.onClick?.();
      setOpen(false);
    },
    [],
  );

  const rootClasses = [
    styles.root,
    floating === "fixed" && styles.floatingFixed,
    floating === "absolute" && styles.floatingAbsolute,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={rootClasses}
      style={{ rowGap: `${gap}px`, ...style }}
      onMouseEnter={openNow}
      onMouseLeave={scheduleClose}
    >
      {/* Action stack — always rendered so the enter animation can play;
          visibility is driven by per-item transform/opacity. */}
      <div className={styles.actions} style={{ rowGap: `${gap}px` }}>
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
        onClick={() => setOpen((v) => !v)}
      />
    </div>
  );
}
