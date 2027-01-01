/**
 * BreezeMenu — dropdown menu with icon + text + shortcut + submenu support.
 *
 * A floating list of actions that appears when triggered by a Dropdown or
 * another menu item (submenu). Items can be:
 *   - plain actions (icon + label + optional shortcut)
 *   - checkbox / radio toggle rows (checked state + callback)
 *   - dividers (visual separators)
 *   - submenus (expand into a nested menu on hover)
 *
 * The menu is positioned via a portal + absolute positioning relative to
 * the trigger element. Submenus position themselves to the right (or left
 * if there's no room) of their parent item.
 *
 * Usage:
 *   <Menu items={[...]} onDismiss={() => ...} />
 *
 * Typically not used directly — the Dropdown component renders a Menu
 * internally. But it can be used standalone with a custom trigger via
 * the useMenuPosition hook (future).
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "./style/react";
import { ChevronRightRegular } from "./icons";
import { breeze } from "./tokens";

// ── Types ─────────────────────────────────────────────────────────────

export interface MenuItemBase {
  /** Stable key for React reconciliation. */
  key: string;
}

export interface MenuAction extends MenuItemBase {
  type?: "action";
  icon?: ReactNode;
  label: string;
  /** Right-aligned trailing content, e.g. a selected-state checkmark. */
  trailing?: ReactNode;
  /** Right-aligned shortcut hint, e.g. "Ctrl+S". */
  shortcut?: string;
  disabled?: boolean;
  danger?: boolean;
  /** Marks this item as the currently-selected option (e.g. in a dropdown). */
  selected?: boolean;
  onClick?: () => void;
}

export interface MenuCheckItem extends MenuItemBase {
  /** A toggle row with a checkbox or radio indicator. */
  type: "checkbox" | "radio";
  label: string;
  icon?: ReactNode;
  /** Controlled checked state. Omit for uncontrolled use. */
  checked?: boolean;
  /** Initial checked state for uncontrolled use. */
  defaultChecked?: boolean;
  /** Called with the next checked value. */
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  shortcut?: string;
  /** Extra click handler, fired alongside `onCheckedChange`. */
  onClick?: () => void;
  /** Dismiss the menu after toggling. Defaults to false so several rows
   *  can be changed in one visit. */
  closeOnClick?: boolean;
}

export interface MenuDivider extends MenuItemBase {
  type: "divider";
}

export type SubmenuTrigger = "hover" | "click";

export interface MenuSubmenu extends MenuItemBase {
  type: "submenu";
  icon?: ReactNode;
  label: string;
  disabled?: boolean;
  children: MenuItem[];
  /** How the submenu opens. "hover" (default) or "click". */
  trigger?: SubmenuTrigger;
}

export type MenuItem = MenuAction | MenuCheckItem | MenuDivider | MenuSubmenu;

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  menu: {
    position: "fixed",
    zIndex: 1000,
    minWidth: "200px",
    maxWidth: "320px",
    borderRadius: breeze.radius.md,
    backgroundColor: breeze.color.elevated,
    boxShadow: breeze.shadow.lg,
    userSelect: "none",
    pointerEvents: "auto",
    // Clip everything (including the scrollbar) to the rounded corners.
    overflow: "hidden",
    animationName: {
      "0%": { opacity: "0", transform: "scale(0.96)" },
      "100%": { opacity: "1", transform: "scale(1)" },
    },
    animationDuration: breeze.duration.fast,
    animationTimingFunction: breeze.ease.out,
    transformOrigin: "center top",
  },
  // Exit animation: reverse of the enter (scale down + fade out).
  // animationFillMode: "forwards" is critical — without it the element
  // snaps back to opacity:1 for 1-2 frames between the animation ending
  // and the unmount timer firing, causing a visible flash on close.
  menuClosing: {
    // Atomic rules are sorted by key, so an unscoped animation-name can lose
    // to `menu`'s enter animation and make the menu vanish without fading out.
    // "&&" gives the exit animation higher specificity and a later bucket.
    "&&": {
      animationName: {
        "0%": { opacity: "1", transform: "scale(1)" },
        "100%": { opacity: "0", transform: "scale(0.96)" },
      },
      animationDuration: breeze.duration.fast,
      animationTimingFunction: breeze.ease.standard,
      transformOrigin: "center top",
      animationFillMode: "forwards",
    },
  },
  // Inner scroll container: fills the menu's full height so the scrollbar
  // spans edge-to-edge (clipped by the menu's borderRadius + overflow:hidden).
  // The vertical padding lives here so items don't touch the top/bottom.
  scrollBody: {
    overflowY: "auto",
    paddingBlock: "4px",
  },
  item: {
    display: "flex",
    alignItems: "center",
    columnGap: "8px",
    paddingBlock: "5px",
    paddingInline: "10px",
    cursor: "pointer",
    fontSize: breeze.text.sm,
    color: breeze.color.text,
    borderRadius: breeze.radius.sm,
    marginBlock: "1px",
    marginInline: "4px",
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.fast,
    ":hover": {
      backgroundColor: breeze.color.cardHover,
    },
  },
  itemDisabled: {
    cursor: "default",
    opacity: "0.4",
    ":hover": { backgroundColor: "transparent" },
  },
  // Checkbox / radio indicator shown at the leading edge of a toggle row.
  checkIndicator: {
    width: "16px",
    height: "16px",
    flexShrink: "0",
    boxSizing: "border-box",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    border: `1.5px solid ${breeze.color.strokeStrong}`,
    borderRadius: breeze.radius.sm,
    color: breeze.color.textOnBrand,
    transitionProperty: "background-color, border-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
  },
  checkIndicatorRadio: {
    // `&&` so the round shape wins over the square base class regardless of
    // Griffel's atomic class order.
    "&&": { borderRadius: breeze.radius.full },
  },
  checkIndicatorOn: {
    "&&": {
      border: `1.5px solid ${breeze.color.brand}`,
      backgroundColor: breeze.color.brand,
    },
  },
  checkMark: {
    display: "block",
    width: "11px",
    height: "11px",
  },
  radioDot: {
    width: "6px",
    height: "6px",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.textOnBrand,
  },
  itemDanger: {
    color: breeze.color.danger,
    ":hover": { backgroundColor: breeze.color.dangerSoft },
  },
  itemSelected: {
    color: breeze.color.brand,
    fontWeight: breeze.weight.semibold,
    backgroundColor: breeze.color.brandSoft,
    // Only deepen/lighten the selected tint on hover — keep the row's
    // original soft background otherwise.
    ":hover": {
      backgroundColor: "var(--breeze-menu-selected-hover)",
    },
  },
  itemIcon: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "20px",
    height: "20px",
    flexShrink: "0",
    fontSize: "16px",
  },
  itemLabel: {
    flex: "1",
    minWidth: "0",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  itemTrailing: {
    flexShrink: "0",
    display: "inline-flex",
    alignItems: "center",
    color: breeze.color.brand,
    marginLeft: "8px",
  },
  itemShortcut: {
    flexShrink: "0",
    fontSize: breeze.text.xs,
    color: breeze.color.text3,
    marginLeft: "16px",
  },
  itemChevron: {
    flexShrink: "0",
    display: "inline-flex",
    alignItems: "center",
    color: breeze.color.text3,
    marginLeft: "8px",
  },
  divider: {
    height: "1px",
    marginBlock: "4px",
    marginInline: "8px",
    backgroundColor: breeze.color.strokeStrong,
  },
});

// ── Component ─────────────────────────────────────────────────────────

interface MenuProps {
  items: MenuItem[];
  /** Called when the menu is dismissed (click outside, escape, action). */
  onDismiss?: () => void;
  /** Anchor position in viewport coordinates. The menu appears below-left. */
  anchor: { top: number; left: number };
  /** Minimum width in px (e.g. the trigger button's width). Default 200. */
  minWidth?: number;
  /** When true, plays the exit (collapse) animation before unmount. */
  closing?: boolean;
  /** Called when the mouse enters the menu (used by parent submenu rows). */
  onMouseEnter?: () => void;
  /** Called when the mouse leaves the menu (used by parent submenu rows). */
  onMouseLeave?: () => void;
  /** When false, clicking an action item does not dismiss the menu — the
   *  menu stays open so the user can toggle multiple items (e.g. filters).
   *  Default true (standard menu behaviour: click → close). */
  closeOnActionClick?: boolean;
}

export function Menu({ items, onDismiss, anchor, minWidth, closing, onMouseEnter, onMouseLeave, closeOnActionClick = true }: MenuProps) {
  const styles = useStyles();
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(anchor);
  // Base z-index exceeds Fluent UI Portal's hardcoded 1000000 so the
  // menu renders above any Fluent Dialog. Submenus portal to the same
  // document.body and render after their parent in DOM order, so they
  // naturally stack above without needing a higher z-index.
  const [zIndex, setZIndex] = useState(1000002);

  useEffect(() => {
    const parentMenus = document.querySelectorAll("[data-breeze-menu]");
    setZIndex(1000002 + parentMenus.length);
  }, []);

  // After mount, clamp the menu so it stays within the viewport:
  //
  // Horizontal: shift left if the right edge overflows (same as before).
  //
  // Vertical: if the menu would extend below the viewport bottom AND there
  // is room above the anchor, flip it to open upward (anchor.top - menuHeight).
  // This handles the common case of a dropdown near the bottom of the page —
  // the menu opens upward instead of being cut off. When the anchor itself
  // has scrolled off-screen (top < 0 or top > viewport), the menu follows
  // the anchor's fixed coordinates so it scrolls with the trigger.
  useEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    let { top, left } = anchor;

    // Horizontal clamp.
    if (left + rect.width > window.innerWidth) {
      left = window.innerWidth - rect.width - 8;
    }
    left = Math.max(8, left);

    // Vertical flip: only when the anchor is within the viewport. If the
    // anchor has scrolled off-screen (trigger no longer visible), keep the
    // menu pinned to the anchor so it scrolls with the page.
    const anchorVisible = anchor.top >= 0 && anchor.top <= window.innerHeight;
    if (anchorVisible) {
      const menuBottom = top + rect.height;
      const viewportBottom = window.innerHeight;
      if (menuBottom > viewportBottom) {
        // Try flipping upward: place the menu's bottom at the anchor's top.
        const flippedTop = anchor.top - rect.height;
        // Only flip if the flipped position is still on-screen (don't flip
        // if it would overflow the top edge — in that case the downward
        // overflow is the lesser evil, and maxHeight scrolling handles it).
        if (flippedTop >= 8) {
          top = flippedTop;
        }
      }
    }

    setPos({ top, left });
  }, [anchor]);

  // Close on Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDismiss?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onDismiss]);

  // Close on click outside. Use pointerdown (fires before click) so the
  // menu dismisses before any underlying element processes the same click.
  // Clicks inside this menu (or any descendant submenu portal marked with
  // data-breeze-menu) are ignored so interaction with menu items isn't
  // treated as an outside click.
  //
  // The listener is registered on the next tick (setTimeout 0) so the
  // pointerdown that *opened* the menu (from a Dropdown trigger or
  // Breadcrumb item) isn't caught as an outside click and immediately
  // dismiss the menu.
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      // Right-click (button 2) is handled by the contextmenu event, not
      // pointerdown. Treating it as an outside click would dismiss the
      // menu before contextmenu can reposition it — so right-clicking
      // inside the menu's trigger area while the menu is open would
      // close it instead of moving it.
      if (e.button === 2) return;
      const target = e.target as Node | null;
      if (!target) return;
      // Walk up from the target; if we hit this menu or any nested
      // [data-breeze-menu] element, it's an inside click — ignore.
      let node: Node | null = target;
      while (node) {
        if (node instanceof HTMLElement && node.dataset.breezeMenu !== undefined) {
          return;
        }
        node = node.parentNode;
      }
      onDismiss?.();
    };
    // Suppress the native context menu when right-clicking inside this
    // Breeze menu. Without this, right-clicking on a menu item shows the
    // browser's default context menu (Copy/Inspect/etc.) instead of
    // letting the parent ContextMenu reposition or the click be ignored.
    const onContextMenu = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      let node: Node | null = target;
      while (node) {
        if (node instanceof HTMLElement && node.dataset.breezeMenu !== undefined) {
          e.preventDefault();
          return;
        }
        node = node.parentNode;
      }
    };
    const timer = setTimeout(() => {
      document.addEventListener("pointerdown", onPointerDown, true);
      // Suppress the native context menu when right-clicking inside this
      // Breeze menu. Without this, right-clicking on a menu item shows the
      // browser's default context menu (Copy/Inspect/etc.) instead of
      // letting the parent ContextMenu reposition or the click be ignored.
      document.addEventListener("contextmenu", onContextMenu, true);
    }, 0);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("contextmenu", onContextMenu, true);
    };
  }, [onDismiss]);

  // Cap the menu height so a long item list scrolls inside the menu
  // instead of growing unbounded. Use a fixed cap rather than viewport-
  // based clamping so the menu height stays stable as the anchor scrolls.
  const maxHeight = useMemo(() => 320, []);

  return (
    <div
      ref={menuRef}
      className={`${styles.menu}${closing ? ` ${styles.menuClosing}` : ""}`}
      data-breeze-menu
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{
        top: pos.top,
        left: pos.left,
        minWidth: minWidth ? `${Math.max(minWidth, 200)}px` : undefined,
        maxHeight: `${maxHeight}px`,
        zIndex,
      }}
    >
      <div
        className={styles.scrollBody}
        style={{ maxHeight: `${maxHeight}px` }}
      >
        {items.map((item) => (
          <MenuRow key={item.key} item={item} onDismiss={onDismiss} closeOnActionClick={closeOnActionClick} />
        ))}
      </div>
    </div>
  );
}

// ── Row (action / divider / submenu) ─────────────────────────────────

function MenuRow({
  item,
  onDismiss,
  closeOnActionClick,
}: {
  item: MenuItem;
  onDismiss?: () => void;
  closeOnActionClick?: boolean;
}) {
  const styles = useStyles();

  if (item.type === "divider") {
    return <div className={styles.divider} />;
  }

  if (item.type === "checkbox" || item.type === "radio") {
    return <MenuCheckRow item={item} onDismiss={onDismiss} />;
  }

  return (
    <MenuActionRow
      item={item as MenuAction | MenuSubmenu}
      onDismiss={onDismiss}
      closeOnActionClick={closeOnActionClick}
    />
  );
}

// ── Row (checkbox / radio) ───────────────────────────────────────────

function MenuCheckRow({
  item,
  onDismiss,
}: {
  item: MenuCheckItem;
  onDismiss?: () => void;
}) {
  const styles = useStyles();
  const [innerChecked, setInnerChecked] = useState(item.defaultChecked ?? false);
  const isControlled = item.checked !== undefined;
  const checked = isControlled ? item.checked : innerChecked;

  const handleClick = () => {
    if (item.disabled) return;
    const next = !checked;
    if (!isControlled) setInnerChecked(next);
    item.onCheckedChange?.(next);
    item.onClick?.();
    // Toggle rows default to keeping the menu open so several options can
    // be changed in one visit; set `closeOnClick` to opt out.
    if (item.closeOnClick) onDismiss?.();
  };

  const classes = [
    styles.item,
    item.disabled ? styles.itemDisabled : "",
    checked ? styles.itemSelected : "",
  ]
    .filter(Boolean)
    .join(" ");

  const indicatorClasses = [
    styles.checkIndicator,
    item.type === "radio" ? styles.checkIndicatorRadio : "",
    checked ? styles.checkIndicatorOn : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={classes}
      onClick={handleClick}
      role={item.type === "radio" ? "menuitemradio" : "menuitemcheckbox"}
      aria-checked={checked}
      aria-disabled={item.disabled || undefined}
    >
      <span className={indicatorClasses} aria-hidden="true">
        {checked &&
          (item.type === "radio" ? (
            <span className={styles.radioDot} />
          ) : (
            <svg className={styles.checkMark} viewBox="0 0 12 12" fill="none">
              <path
                d="M2 6.2l2.4 2.4L10 3"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ))}
      </span>
      {item.icon && <span className={styles.itemIcon}>{item.icon}</span>}
      <span className={styles.itemLabel}>{item.label}</span>
      {item.shortcut && (
        <span className={styles.itemShortcut}>{item.shortcut}</span>
      )}
    </div>
  );
}

function MenuActionRow({
  item,
  onDismiss,
  closeOnActionClick = true,
}: {
  item: MenuAction | MenuSubmenu;
  onDismiss?: () => void;
  closeOnActionClick?: boolean;
}) {
  const styles = useStyles();
  const rowRef = useRef<HTMLDivElement>(null);
  const [submenuOpen, setSubmenuOpen] = useState(false);
  const [submenuClosing, setSubmenuClosing] = useState(false);
  const [submenuPos, setSubmenuPos] = useState<{ top: number; left: number } | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const closeAnimTimer = useRef<number | undefined>(undefined);

  const isSubmenu = item.type === "submenu";
  const disabled = item.disabled;
  const submenuTrigger = isSubmenu ? (item as MenuSubmenu).trigger ?? "hover" : "hover";
  const isClickTrigger = isSubmenu && submenuTrigger === "click";

  const openSubmenu = useCallback(() => {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = undefined;
    }
    if (closeAnimTimer.current) {
      window.clearTimeout(closeAnimTimer.current);
      closeAnimTimer.current = undefined;
    }
    const rect = rowRef.current?.getBoundingClientRect();
    if (rect) {
      // Default: submenu opens to the right of the row. If there isn't
      // enough space on the right (assuming a ~200px submenu width),
      // open to the left instead.
      const estimatedWidth = 200;
      const spaceRight = window.innerWidth - rect.right;
      if (spaceRight < estimatedWidth + 8 && rect.left > estimatedWidth + 8) {
        // Open to the left: right edge aligns with the row's left edge.
        setSubmenuPos({ top: rect.top, left: Math.max(8, rect.left - estimatedWidth) });
      } else {
        setSubmenuPos({ top: rect.top, left: rect.right });
      }
    }
    setSubmenuClosing(false);
    setSubmenuOpen(true);
  }, []);

  const closeSubmenu = useCallback(() => {
    if (!submenuOpen) return;
    setSubmenuClosing(true);
    if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current);
    closeAnimTimer.current = window.setTimeout(() => {
      setSubmenuOpen(false);
      setSubmenuClosing(false);
      closeAnimTimer.current = undefined;
    }, 120);
  }, [submenuOpen]);

  const handleClick = useCallback(() => {
    if (disabled) return;
    if (isSubmenu) {
      if (isClickTrigger) {
        if (submenuOpen) {
          closeSubmenu();
        } else {
          openSubmenu();
        }
      }
      return;
    }
    (item as MenuAction).onClick?.();
    if (closeOnActionClick) onDismiss?.();
  }, [disabled, isSubmenu, isClickTrigger, submenuOpen, item, onDismiss, openSubmenu, closeSubmenu, closeOnActionClick]);

  const handleMouseEnter = useCallback(() => {
    if (disabled || !isSubmenu || isClickTrigger) return;
    openSubmenu();
  }, [disabled, isSubmenu, isClickTrigger, openSubmenu]);

  const handleMouseLeave = useCallback(() => {
    if (!isSubmenu || isClickTrigger) return;
    closeTimer.current = window.setTimeout(() => {
      closeSubmenu();
      closeTimer.current = undefined;
    }, 150);
  }, [isSubmenu, isClickTrigger, closeSubmenu]);

  useEffect(() => {
    if (!submenuOpen || !isClickTrigger) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (rowRef.current?.contains(target)) return;
      const menuEl = (target as HTMLElement).closest("[data-breeze-menu]");
      if (menuEl) return;
      closeSubmenu();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [submenuOpen, isClickTrigger, closeSubmenu]);

  useEffect(() => {
    return () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
      if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current);
    };
  }, []);

  const isAction = item.type === "action" || item.type === undefined;
  const danger = isAction && (item as MenuAction).danger;
  const selected = isAction && (item as MenuAction).selected;

  const classes = [
    styles.item,
    disabled && styles.itemDisabled,
    danger && styles.itemDanger,
    selected && styles.itemSelected,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <div
        ref={rowRef}
        className={classes}
        onClick={handleClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {item.icon && <span className={styles.itemIcon}>{item.icon}</span>}
        <span className={styles.itemLabel}>{item.label}</span>
        {isAction && (item as MenuAction).trailing && (
          <span className={styles.itemTrailing}>{(item as MenuAction).trailing}</span>
        )}
        {"shortcut" in item && item.shortcut && (
          <span className={styles.itemShortcut}>{item.shortcut}</span>
        )}
        {isSubmenu && <span className={styles.itemChevron}><ChevronRightRegular fontSize={12} /></span>}
      </div>
      {submenuOpen && submenuPos && isSubmenu && createPortal(
        <Menu
          items={(item as MenuSubmenu).children}
          onDismiss={() => {
            closeSubmenu();
            onDismiss?.();
          }}
          anchor={submenuPos}
          closing={submenuClosing}
          onMouseEnter={() => {
            if (!isClickTrigger && closeTimer.current) {
              window.clearTimeout(closeTimer.current);
              closeTimer.current = undefined;
            }
          }}
          onMouseLeave={() => {
            if (isClickTrigger) return;
            closeTimer.current = window.setTimeout(() => {
              closeSubmenu();
              closeTimer.current = undefined;
            }, 150);
          }}
        />,
        document.body,
      )}
    </>
  );
}
