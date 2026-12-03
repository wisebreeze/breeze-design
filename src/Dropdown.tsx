/**
 * BreezeDropdown — a Button trigger that opens a Breeze Menu.
 *
 * Wraps the Breeze Button component as the trigger. When clicked (or
 * hovered, if trigger="hover"), a Menu appears below the button with a
 * list of actions. The trigger button shows a chevron that rotates 180°
 * when the menu is open.
 *
 * Usage:
 *   <Dropdown
 *     items={[
 *       { key: "new", label: "New", icon: <AddRegular />, shortcut: "Ctrl+N", onClick: ... },
 *       { key: "sep1", type: "divider" },
 *       { key: "export", label: "Export", submenu: [...] },
 *     ]}
 *   >
 *     File
 *   </Dropdown>
 *
 * The children become the button label. If no children are passed, the
 * button is icon-only (pass an `icon` prop).
 *
 * trigger:
 *   - "click" (default): menu opens on click, closes on click-outside
 *   - "hover": menu opens on mouseenter, closes on mouseleave
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { Button, type ButtonVariant, type ButtonSize } from "./Button";
import { ChevronDownRegular } from "./icons";
import { Menu, type MenuItem } from "./Menu";

export type DropdownTrigger = "click" | "hover";
export type DropdownAppearance = "filled" | "outline" | "underline" | "none";

const useStyles = makeStyles({
  // The trigger button: full-width, label left + chevron right (like a
  // native <select>). Overrides the Button's default centering.
  trigger: {
    width: "100%",
    justifyContent: "space-between",
    // Button wraps children in a .content span (inline-flex, gap:6px).
    // Make that span grow so space-between pushes the chevron to the edge.
    // Use :last-child so we only target the content span, not the icon
    // wrapper span (which must stay flexShrink:0 to remain square).
    "& > span:last-child": {
      flex: "1",
      justifyContent: "space-between",
    },
  },
  chevron: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    transitionProperty: "transform",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.out,
  },
  chevronOpen: {
    transform: "rotate(180deg)",
  },

  // ── Appearance styles (input-like, applied on top of Button variant) ──
  // When `appearance` is set, Button uses variant="text" as a neutral base
  // (transparent bg + transparent border), and these classes override the
  // specific border/background properties to match Input's visual language.
  appearanceFilled: {
    backgroundColor: breeze.color.surface2,
    border: `1px solid transparent`,
    ":hover": { backgroundColor: breeze.color.cardHover },
    ":active": { backgroundColor: breeze.color.cardHover },
  },
  appearanceOutline: {
    backgroundColor: "transparent",
    border: `1px solid ${breeze.color.stroke}`,
    ":hover": { border: `1px solid ${breeze.color.strokeStrong}` },
    ":active": { border: `1px solid ${breeze.color.brand}` },
  },
  appearanceUnderline: {
    backgroundColor: "transparent",
    borderRadius: "0",
    border: "none",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    ":hover": { borderBottom: `1px solid ${breeze.color.strokeStrong}` },
    ":active": { borderBottom: `1px solid ${breeze.color.brand}` },
  },
  appearanceNone: {
    backgroundColor: "transparent",
    border: "1px solid transparent",
    ":hover": { backgroundColor: breeze.color.cardHover },
    ":active": { backgroundColor: breeze.color.surface2 },
  },
});

export interface DropdownProps {
  /** Menu items. */
  items: MenuItem[];
  /** Button label (text). Pass icon for icon-only, or both. */
  children?: ReactNode;
  /** Leading icon. */
  icon?: ReactNode;
  /** Button visual style. Default "default". Ignored when `appearance` is set. */
  variant?: ButtonVariant;
  /** Input-style appearance. Overrides `variant` when set. */
  appearance?: DropdownAppearance;
  /** Button size. Default "md". */
  size?: ButtonSize;
  /** How the menu opens. "click" (default) or "hover". */
  trigger?: DropdownTrigger;
  /** When true, hide the chevron — pure icon button that opens a menu. */
  iconOnly?: boolean;
  /** Disabled state (passed to the Button). */
  disabled?: boolean;
  /** Danger state (passed to the Button). */
  danger?: boolean;
  className?: string;
  /** When false, clicking an action item does not close the menu — the
   *  menu stays open so the user can toggle multiple items (e.g. filters).
   *  Default true (standard menu behaviour: click → close). */
  closeOnActionClick?: boolean;
}

export function Dropdown({
  items,
  children,
  icon,
  variant = "default",
  appearance,
  size = "md",
  trigger = "click",
  iconOnly = false,
  disabled,
  danger,
  className,
  closeOnActionClick = true,
}: DropdownProps) {
  const styles = useStyles();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [anchor, setAnchor] = useState<{ top: number; left: number; width: number } | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const closeAnimTimer = useRef<number | undefined>(undefined);

  const openMenu = useCallback(() => {
    if (disabled) return;
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setAnchor({ top: rect.bottom, left: rect.left, width: rect.width });
    setClosing(false);
    setOpen(true);
  }, [disabled]);

  const closeMenu = useCallback(() => {
    // Start the exit animation, then unmount after it finishes.
    if (!open) return;
    setClosing(true);
    if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current);
    closeAnimTimer.current = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      closeAnimTimer.current = undefined;
    }, 120);
  }, [open]);

  // For hover trigger: open on mouseenter, close on mouseleave (with delay).
  const handleMouseEnter = useCallback(() => {
    if (trigger !== "hover") return;
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = undefined;
    }
    openMenu();
  }, [trigger, openMenu]);

  const handleMouseLeave = useCallback(() => {
    if (trigger !== "hover") return;
    closeTimer.current = window.setTimeout(() => {
      closeMenu();
      closeTimer.current = undefined;
    }, 150);
  }, [trigger, closeMenu]);

  const handleClick = useCallback(() => {
    if (trigger !== "click") return;
    if (open) {
      closeMenu();
    } else {
      openMenu();
    }
  }, [trigger, open, openMenu, closeMenu]);

  // Close on click-outside (for click trigger).
  useEffect(() => {
    if (!open || trigger !== "click") return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target)) return;
      // The menu is portaled to document.body; check if the click is
      // inside any menu element (menus have [data-breeze-menu]).
      const menuEl = (target as HTMLElement).closest("[data-breeze-menu]");
      if (menuEl) return;
      closeMenu();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [open, trigger, closeMenu]);

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, closeMenu]);

  // Keep the menu anchored to the trigger on scroll / resize. The menu is
  // position:fixed, so without this it stays put while the trigger scrolls
  // away. Capture phase covers nested scroll containers. The menu is not
  // closed when the trigger scrolls out of view — it follows the trigger
  // off-screen.
  useEffect(() => {
    if (!open) return;
    const update = () => {
      if (closing) return;
      const el = triggerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setAnchor({ top: rect.bottom, left: rect.left, width: rect.width });
    };
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [open, closing]);

  useEffect(() => {
    return () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
      if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current);
    };
  }, []);

  const chevron = (
    <span
      className={`${styles.chevron} ${open ? styles.chevronOpen : ""}`}
    >
      <ChevronDownRegular />
    </span>
  );

  // The Button's icon slot is used for the leading icon; the label + chevron
  // are children. The trigger class makes the button span its container and
  // push the chevron to the right edge.
  // When iconOnly is true, no chevron is shown — just a plain icon button.
  const buttonChildren = iconOnly ? undefined : (
    <>
      {children}
      {chevron}
    </>
  );

  // When appearance is set, use "text" as the neutral Button base and apply
  // the appearance class to override border/background properties.
  const appearanceClass = appearance === "filled" ? styles.appearanceFilled
    : appearance === "outline" ? styles.appearanceOutline
    : appearance === "underline" ? styles.appearanceUnderline
    : appearance === "none" ? styles.appearanceNone
    : undefined;
  const effectiveVariant: ButtonVariant = appearance ? "text" : variant;

  // When iconOnly is true, skip the trigger class so the Button keeps its
  // native square icon-only shape (aspectRatio:1, centered icon). The
  // trigger class forces width:100% + space-between which stretches the
  // button and pushes the icon off-center.
  const triggerClasses = [
    !iconOnly && styles.trigger,
    appearanceClass,
    className,
  ].filter(Boolean).join(" ");

  return (
    <>
      <Button
        ref={triggerRef}
        variant={effectiveVariant}
        size={size}
        icon={icon}
        disabled={disabled}
        danger={danger}
        onClick={handleClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={triggerClasses}
      >
        {buttonChildren}
      </Button>
      {open && anchor && createPortal(
        <Menu
          items={items}
          onDismiss={closeMenu}
          anchor={anchor}
          minWidth={anchor.width}
          closing={closing}
          closeOnActionClick={closeOnActionClick}
        />,
        document.body,
      )}
    </>
  );
}
