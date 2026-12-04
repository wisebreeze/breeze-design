/**
 * BreezeBreadcrumb — navigation trail showing the path to the current page.
 *
 * Features:
 *   - Each item can have a leading icon
 *   - Custom separator between items (default chevron-right); each item can
 *     also override the separator that appears *after* it
 *   - An item can carry a dropdown menu (overflow / sibling pages) that
 *     opens on click via a trailing chevron
 *   - The last item is rendered as the current page (non-clickable, bold)
 *   - Items render as <a> when href is set, <button> when onClick is set,
 *     or a plain <span> otherwise
 *
 * Usage:
 *   <Breadcrumb
 *     items={[
 *       { key: "home", label: "Home", icon: <HomeRegular />, href: "/" },
 *       { key: "lib", label: "Library", href: "/lib", menu: { items: [...] } },
 *       { key: "mods", label: "Mods" },  // current (last)
 *     ]}
 *   />
 *
 *   <Breadcrumb
 *     items={[...]}
 *     separator={<SlashRegular />}  // custom separator for all gaps
 *   />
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
import { ChevronRightRegular, ChevronDownRegular } from "./icons";
import { breeze } from "./tokens";
import { Menu, type MenuItem } from "./Menu";

// ── Types ─────────────────────────────────────────────────────────────

export interface BreadcrumbMenu {
  /** Menu items shown when the item's trailing chevron is clicked. */
  items: MenuItem[];
}

export interface BreadcrumbItem {
  /** Stable key for React reconciliation. */
  key: string;
  /** Item label. */
  label: ReactNode;
  /** Leading icon. */
  icon?: ReactNode;
  /** Navigate to this URL when the item is clicked (renders an <a>). */
  href?: string;
  /** Called when the item is clicked (renders a <button>). */
  onClick?: () => void;
  /** A dropdown menu attached to this item (e.g. sibling pages / overflow). */
  menu?: BreadcrumbMenu;
  /**
   * Separator rendered *after* this item. Overrides the Breadcrumb-level
   * `separator` prop for this single gap. Pass `null` to hide the separator
   * after this item entirely.
   */
  separator?: ReactNode | null;
  /** Disable the item (muted, no pointer events). */
  disabled?: boolean;
}

export interface BreadcrumbProps {
  /** Ordered list of trail items. The last item is the current page. */
  items: BreadcrumbItem[];
  /**
   * Default separator between items. Defaults to a chevron-right icon.
   * Each item can override via `item.separator`.
   */
  separator?: ReactNode;
  /** Maximum number of items to show before collapsing the middle into a
   *  dropdown. The first and last (current) items stay visible; the rest
   *  collapse into a "…" node whose click opens a Menu listing them. */
  maxItems?: number;
  className?: string;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    columnGap: "4px",
    rowGap: "2px",
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    color: breeze.color.text2,
    minWidth: "0",
  },
  item: {
    display: "inline-flex",
    alignItems: "center",
    columnGap: "6px",
    padding: "2px 6px",
    borderRadius: breeze.radius.sm,
    border: "none",
    backgroundColor: "transparent",
    color: "inherit",
    fontFamily: "inherit",
    fontSize: "inherit",
    textDecoration: "none",
    cursor: "pointer",
    transitionProperty: "background-color, color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": {
      backgroundColor: breeze.color.cardHover,
      color: breeze.color.text,
    },
    ":focus-visible": {
      outline: `2px solid ${breeze.color.brand}`,
      outlineOffset: "1px",
    },
  },
  itemCurrent: {
    // The last item — current page. Bold, non-interactive, no hover.
    fontWeight: breeze.weight.semibold,
    color: breeze.color.text,
    cursor: "default",
    ":hover": {
      backgroundColor: "transparent",
      color: breeze.color.text,
    },
  },
  itemDisabled: {
    opacity: 0.5,
    cursor: "not-allowed",
    pointerEvents: "none",
    ":hover": {
      backgroundColor: "transparent",
      color: "inherit",
    },
  },
  icon: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    color: breeze.color.text3,
  },
  label: {
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  separator: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    color: breeze.color.text3,
    flexShrink: 0,
    userSelect: "none",
  },
  // Inline chevron hint shown after the label when an item has a dropdown
  // menu. Smaller and subtler than a standalone trigger button since the
  // whole item is clickable.
  menuHint: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    color: breeze.color.text3,
    transitionProperty: "transform, color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
  },
  menuHintOpen: {
    color: breeze.color.brand,
    transform: "rotate(180deg)",
  },
});

// ── Default separator icon ────────────────────────────────────────────

function DefaultSeparator() {
  return <ChevronRightRegular fontSize={12} />;
}

// ── Component ─────────────────────────────────────────────────────────

export function Breadcrumb({
  items,
  separator,
  maxItems,
  className,
}: BreadcrumbProps) {
  const styles = useStyles();
  const defaultSep = separator ?? <DefaultSeparator />;

  // Collapse the middle items into an overflow menu when the trail is long.
  // Always keep the first item and the last (current) item visible; the rest
  // go into a "…" node whose click opens a Menu listing them.
  const overflow = maxItems != null && items.length > maxItems;
  const visible: BreadcrumbItem[] = overflow
    ? [items[0], { key: "__overflow", label: "…" }, items[items.length - 1]]
    : items;
  const hidden = overflow ? items.slice(1, -1) : [];

  return (
    <nav className={`${styles.root} ${className ?? ""}`} aria-label="breadcrumb">
      {visible.map((item, i) => {
        const isLast = i === visible.length - 1;
        const sep =
          item.separator === undefined
            ? defaultSep
            : item.separator === null
              ? null
              : item.separator;
        // Inject the overflow menu into the ellipsis item.
        if (item.key === "__overflow") {
          const overflowItem: BreadcrumbItem = {
            ...item,
            menu: { items: hidden.map((h) => ({
              key: h.key,
              label: typeof h.label === "string" ? h.label : String(h.label),
              icon: h.icon,
              onClick: () => h.onClick?.(),
            })) },
          };
          return (
            <BreadcrumbNode
              key={item.key}
              item={overflowItem}
              isCurrent={false}
              separator={isLast ? null : sep}
            />
          );
        }
        return (
          <BreadcrumbNode
            key={item.key}
            item={item}
            isCurrent={isLast}
            separator={isLast ? null : sep}
          />
        );
      })}
    </nav>
  );
}

// ── BreadcrumbNode — a single item + its trailing separator ───────────

interface BreadcrumbNodeProps {
  item: BreadcrumbItem;
  isCurrent: boolean;
  separator: ReactNode | null;
}

function BreadcrumbNode({ item, isCurrent, separator }: BreadcrumbNodeProps) {
  const styles = useStyles();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuClosing, setMenuClosing] = useState(false);
  const [anchor, setAnchor] = useState<{ top: number; left: number; width: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openMenu = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    const el = triggerRef.current;
    if (el) {
      const r = el.getBoundingClientRect();
      setAnchor({ top: r.bottom, left: r.left, width: r.width });
    }
    setMenuOpen(true);
    setMenuClosing(false);
  }, []);

  const closeMenu = useCallback(() => {
    // Play the exit animation before unmounting.
    setMenuClosing(true);
    closeTimer.current = setTimeout(() => {
      setMenuOpen(false);
      setMenuClosing(false);
    }, 120);
  }, []);

  useEffect(() => {
    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  // Close on Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, closeMenu]);

  // Keep the menu anchored to the item on scroll / resize. The menu is
  // position:fixed, so without this it stays put while the item scrolls
  // away. Capture phase covers nested scroll containers. The menu is not
  // closed when the item scrolls out of view — it follows the item
  // off-screen.
  useEffect(() => {
    if (!menuOpen) return;
    const update = () => {
      if (menuClosing) return;
      const el = triggerRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setAnchor({ top: r.bottom, left: r.left, width: r.width });
    };
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [menuOpen, menuClosing]);

  const hasMenu = !!item.menu && !item.disabled;

  const itemClasses = [
    styles.item,
    isCurrent ? styles.itemCurrent : "",
    item.disabled ? styles.itemDisabled : "",
  ].filter(Boolean).join(" ");

  // Render the item as <a>, <button> or <span> depending on props.
  // When the item has a dropdown menu, the whole item becomes the trigger
  // (clicking the item opens the menu) — no separate chevron button. A
  // trailing chevron icon is shown inline as a visual hint.
  let itemEl: ReactNode;
  const itemInner = (
    <>
      {item.icon && <span className={styles.icon}>{item.icon}</span>}
      <span className={styles.label}>{item.label}</span>
      {hasMenu && (
        <span className={`${styles.menuHint} ${menuOpen ? styles.menuHintOpen : ""}`}>
          <ChevronDownRegular fontSize={10} />
        </span>
      )}
    </>
  );

  if (hasMenu) {
    // The item itself is the menu trigger. We use a <button> so it's
    // keyboard-accessible; href/onClick are ignored when a menu is
    // attached (the menu is the primary action).
    itemEl = (
      <button
        ref={triggerRef}
        type="button"
        className={itemClasses}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => (menuOpen ? closeMenu() : openMenu())}
      >
        {itemInner}
      </button>
    );
  } else if (item.href && !item.disabled) {
    itemEl = (
      <a className={itemClasses} href={item.href}>
        {itemInner}
      </a>
    );
  } else if (item.onClick && !item.disabled && !isCurrent) {
    itemEl = (
      <button type="button" className={itemClasses} onClick={item.onClick}>
        {itemInner}
      </button>
    );
  } else {
    itemEl = (
      <span className={itemClasses} aria-current={isCurrent ? "page" : undefined}>
        {itemInner}
      </span>
    );
  }

  return (
    <>
      {itemEl}
      {separator && <span className={styles.separator}>{separator}</span>}
      {menuOpen && anchor && item.menu && createPortal(
        <Menu
          items={item.menu.items}
          onDismiss={closeMenu}
          anchor={anchor}
          minWidth={anchor.width}
          closing={menuClosing}
        />,
        document.body,
      )}
    </>
  );
}
