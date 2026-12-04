/**
 * BreezeNavigation — sidebar navigation menu with collapsible groups.
 *
 * A vertical menu for app sidebars. Top-level items can be plain links or
 * collapsible groups that expand to reveal nested children with a height
 * slide animation. The active item is highlighted; clicking an item fires
 * onSelect with its key path.
 *
 *   - items: a tree of NavItem. Leaf items are selectable; group items
 *     (with `children`) expand/collapse on click.
 *   - selectedKey: controlled active leaf key.
 *   - defaultSelectedKey: uncontrolled initial active key.
 *   - onSelect: fired when a leaf is clicked.
 *   - defaultOpenKeys / openKeys: which groups are expanded.
 *   - collapsed: collapse the whole sidebar to a narrow rail (icons only).
 *     Hovering a group in collapsed mode pops out its children as a flyout.
 *
 * Usage:
 *   <Navigation
 *     items={[
 *       { key: "home", label: "Home", icon: <HomeIcon /> },
 *       { key: "docs", label: "Docs", icon: <BookIcon />, children: [
 *         { key: "docs/getting-started", label: "Getting Started" },
 *         { key: "docs/api", label: "API" },
 *       ]},
 *     ]}
 *     selectedKey="docs/api"
 *     onSelect={(key) => navigate(key)}
 *   />
 */

import {
  Children,
  cloneElement,
  isValidElement,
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
import { ChevronRightRegular } from "./icons";

export interface NavItem {
  /** Stable key. Use a path-like key for nested items (e.g. "docs/api"). */
  key: string;
  label: string;
  /** Leading icon. */
  icon?: ReactNode;
  /** Nested items. Presence makes this a collapsible group. */
  children?: NavItem[];
  /** Right-aligned trailing content (badge count, tag, etc.). */
  trailing?: ReactNode;
  disabled?: boolean;
}

export interface NavigationProps {
  items: NavItem[];
  /** Controlled active leaf key. */
  selectedKey?: string;
  /** Uncontrolled initial active key. */
  defaultSelectedKey?: string;
  /** Fired when a leaf is clicked. */
  onSelect?: (key: string, item: NavItem) => void;
  /** Controlled expanded group keys. */
  openKeys?: string[];
  /** Uncontrolled initial expanded group keys. */
  defaultOpenKeys?: string[];
  /** Fired when a group expands/collapses. */
  onOpenChange?: (openKeys: string[]) => void;
  /** Collapse the whole sidebar to an icon-only rail. */
  collapsed?: boolean;
  /** Sidebar width when expanded (px). Default 240. */
  width?: number;
  /** Sidebar width when collapsed (px). Default 64. */
  collapsedWidth?: number;
  className?: string;
}

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    backgroundColor: breeze.color.surface,
    borderRight: `1px solid ${breeze.color.stroke}`,
    userSelect: "none",
    overflow: "hidden",
    transitionProperty: "width",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: "2px",
    padding: "8px",
    overflowY: "auto",
    overflowX: "hidden",
    flex: "1",
  },
  // ── Item ──
  item: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "8px 12px",
    borderRadius: breeze.radius.sm,
    cursor: "pointer",
    color: breeze.color.text2,
    fontSize: breeze.text.sm,
    lineHeight: "20px",
    transitionProperty: "background-color, color",
    transitionDuration: breeze.duration.fast,
    ":hover": { backgroundColor: breeze.color.surface2, color: breeze.color.text },
  },
  itemDisabled: {
    cursor: "not-allowed",
    opacity: "0.4",
    ":hover": { backgroundColor: "transparent" },
  },
  itemActive: {
    color: breeze.color.brand,
    backgroundColor: breeze.color.brandSoft,
    fontWeight: breeze.weight.semibold,
    ":hover": { backgroundColor: breeze.color.brandSoft, color: breeze.color.brand },
  },
  itemIcon: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "20px",
    height: "20px",
    flexShrink: "0",
    color: "inherit",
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
  },
  chevron: {
    flexShrink: "0",
    display: "inline-flex",
    alignItems: "center",
    color: breeze.color.text3,
    transitionProperty: "transform",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
  },
  chevronOpen: { transform: "rotate(90deg)" },
  // ── Collapsible children ──
  group: {
    display: "flex",
    flexDirection: "column",
  },
  // The children wrapper animates its height via max-height. The actual
  // max-height value is driven by inline style (so it wins over Griffel's
  // atomic class order); the transition lives here.
  childrenWrap: {
    overflow: "hidden",
    transitionProperty: "max-height",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
  },
  childrenInner: {
    display: "flex",
    flexDirection: "column",
    gap: "2px",
    paddingLeft: "30px", // align under the parent's label (icon + gap)
  },
  // ── Collapsed rail flyout ──
  flyout: {
    position: "fixed",
    zIndex: "1000002",
    minWidth: "180px",
    backgroundColor: breeze.color.elevated,
    borderRadius: breeze.radius.md,
    boxShadow: breeze.shadow.lg,
    padding: "6px",
    animationName: {
      from: { opacity: "0", transform: "scale(0.96)" },
      to: { opacity: "1", transform: "scale(1)" },
    },
    animationDuration: breeze.duration.fast,
    animationTimingFunction: breeze.ease.out,
    transformOrigin: "center left",
  },
  flyoutLabel: {
    padding: "6px 10px",
    fontSize: breeze.text.xs,
    color: breeze.color.text3,
    fontWeight: breeze.weight.semibold,
  },
});

export function Navigation({
  items,
  selectedKey,
  defaultSelectedKey,
  onSelect,
  openKeys,
  defaultOpenKeys = [],
  onOpenChange,
  collapsed = false,
  width = 240,
  collapsedWidth = 64,
  className,
}: NavigationProps) {
  const styles = useStyles();
  const [innerSelected, setInnerSelected] = useState(defaultSelectedKey);
  const [innerOpen, setInnerOpen] = useState<string[]>(defaultOpenKeys);
  const selected = selectedKey ?? innerSelected;
  const open = openKeys ?? innerOpen;

  const toggleGroup = useCallback((key: string) => {
    const next = open.includes(key) ? open.filter((k) => k !== key) : [...open, key];
    if (openKeys === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  }, [open, openKeys, onOpenChange]);

  const handleSelect = useCallback((item: NavItem) => {
    if (item.disabled) return;
    if (selectedKey === undefined) setInnerSelected(item.key);
    onSelect?.(item.key, item);
  }, [selectedKey, onSelect]);

  const rootStyle: CSSProperties = { width: collapsed ? collapsedWidth : width };

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")} style={rootStyle}>
      <div className={styles.list}>
        {items.map((item) => (
          <NavNode
            key={item.key}
            item={item}
            level={0}
            selected={selected}
            open={open}
            collapsed={collapsed}
            onToggle={toggleGroup}
            onSelect={handleSelect}
          />
        ))}
      </div>
    </div>
  );
}

// ── Node ─────────────────────────────────────────────────────────────

interface NavNodeProps {
  item: NavItem;
  level: number;
  selected: string | undefined;
  open: string[];
  collapsed: boolean;
  onToggle: (key: string) => void;
  onSelect: (item: NavItem) => void;
}

function NavNode({ item, level, selected, open, collapsed, onToggle, onSelect }: NavNodeProps) {
  const styles = useStyles();
  const hasChildren = !!item.children?.length;
  const isOpen = open.includes(item.key);
  // Only leaf items show a selected state. Group items indicate their state
  // via the expand arrow, not a selected highlight — even when a descendant
  // is the active leaf.
  const isActive = !hasChildren && selected === item.key;

  // Collapsed rail: hover pops a flyout with the children.
  const [flyoutPos, setFlyoutPos] = useState<{ top: number; left: number } | null>(null);
  const itemRef = useRef<HTMLDivElement>(null);
  // Whether the expand animation has been primed. We render the children
  // wrapper collapsed on the first paint, then flip to open on the next frame
  // so the max-height transition runs — even when the group starts open.
  const [primed, setPrimed] = useState(false);
  useEffect(() => {
    if (!hasChildren || !isOpen || primed) return;
    const id = requestAnimationFrame(() => setPrimed(true));
    return () => cancelAnimationFrame(id);
  }, [hasChildren, isOpen, primed]);
  // Inline maxHeight so it wins over the base class's maxHeight:0 regardless
  // of Griffel's atomic class order. The transition lives on the class.
  const animateOpen = isOpen && primed;
  const childrenStyle: CSSProperties = animateOpen ? { maxHeight: "1000px" } : { maxHeight: "0" };
  // Shared close timer so moving the pointer from the nav item to the flyout
  // (crossing the gap between them) doesn't dismiss the flyout mid-transition.
  const closeTimer = useRef<number | undefined>(undefined);
  const cancelClose = useCallback(() => {
    if (closeTimer.current != null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = undefined;
    }
  }, []);
  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => setFlyoutPos(null), 150);
  }, [cancelClose]);

  const showFlyout = collapsed && hasChildren && flyoutPos;

  const handleItemClick = () => {
    if (item.disabled) return;
    if (hasChildren) onToggle(item.key);
    else onSelect(item);
  };

  const handleMouseEnter = () => {
    if (!collapsed || !hasChildren) return;
    cancelClose();
    const el = itemRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setFlyoutPos({ top: r.top, left: r.right + 4 });
  };

  const handleMouseLeave = () => {
    if (collapsed && hasChildren) scheduleClose();
  };

  const itemClasses = [
    styles.item,
    isActive && styles.itemActive,
    item.disabled && styles.itemDisabled,
  ].filter(Boolean).join(" ");

  return (
    <div className={styles.group}>
      <div
        ref={itemRef}
        className={itemClasses}
        onClick={handleItemClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        title={collapsed ? item.label : undefined}
      >
        {item.icon && <span className={styles.itemIcon}>{item.icon}</span>}
        {!collapsed && <span className={styles.itemLabel}>{item.label}</span>}
        {!collapsed && item.trailing && <span className={styles.itemTrailing}>{item.trailing}</span>}
        {hasChildren && !collapsed && (
          <span className={[styles.chevron, isOpen && styles.chevronOpen].filter(Boolean).join(" ")}>
            <ChevronRightRegular fontSize={12} />
          </span>
        )}
      </div>

      {/* Expanded children (inline, animated) */}
      {hasChildren && !collapsed && (
        <div className={styles.childrenWrap} style={childrenStyle}>
          <div className={styles.childrenInner}>
            {item.children!.map((child) => (
              <NavNode
                key={child.key}
                item={child}
                level={level + 1}
                selected={selected}
                open={open}
                collapsed={collapsed}
                onToggle={onToggle}
                onSelect={onSelect}
              />
            ))}
          </div>
        </div>
      )}

      {/* Collapsed flyout */}
      {showFlyout && createPortal(
        <div
          className={styles.flyout}
          style={{ top: flyoutPos!.top, left: flyoutPos!.left }}
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
        >
          <div className={styles.flyoutLabel}>{item.label}</div>
          {item.children!.map((child) => (
            <NavNode
              key={child.key}
              item={child}
              level={1}
              selected={selected}
              open={open}
              collapsed={false}
              onToggle={onToggle}
              onSelect={(it) => { onSelect(it); setFlyoutPos(null); }}
            />
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}
