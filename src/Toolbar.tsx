/**
 * BreezeToolbar — horizontal action bar with overflow menu.
 *
 * A compact row of action buttons. Each item carries an icon and/or a text
 * label; the `displayMode` prop controls what is rendered:
 *   - "both"  (default): icon + label side by side
 *   - "icon":  icon only (label still used for tooltip + overflow menu)
 *   - "text":  label only
 *
 * When the row is too narrow to fit every item, the items that don't fit are
 * collapsed into a trailing "overflow" button (···). Clicking it opens a
 * Breeze Menu listing the hidden items with their full icon + label — the
 * same pattern VS Code's editor toolbar uses.
 *
 * Usage:
 *   <Toolbar
 *     displayMode="icon"
 *     items={[
 *       { key: "new", label: "New File", icon: <AddRegular />, onClick: newFile },
 *       { key: "save", label: "Save", icon: <SaveRegular />, onClick: save },
 *     ]}
 *   />
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { MoreHorizontalRegular } from "./icons";
import { Menu, type MenuItem } from "./Menu";
import { Tooltip } from "./Tooltip";

// ── Types ─────────────────────────────────────────────────────────────

export type ToolbarDisplayMode = "icon" | "text" | "both";
export type ToolbarSize = "sm" | "md";

export interface ToolbarItem {
  /** Stable key. */
  key: string;
  /** Text label. Always shown in the overflow menu; shown on the button when
   *  displayMode is "text" or "both", and used as the tooltip in "icon" mode. */
  label: string;
  /** Leading icon. Shown when displayMode is "icon" or "both". */
  icon?: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
}

export interface ToolbarProps {
  items: ToolbarItem[];
  /** What each button shows. Default "both". */
  displayMode?: ToolbarDisplayMode;
  /** Size preset. Default "md". */
  size?: ToolbarSize;
  /** Gap between items in px. Default 4. */
  gap?: number;
  className?: string;
  style?: CSSProperties;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    display: "flex",
    alignItems: "center",
    width: "100%",
    minWidth: "0",
    height: "100%",
    boxSizing: "border-box",
    fontFamily: breeze.font.family,
    color: breeze.color.text,
    overflow: "hidden",
  },
  row: {
    display: "flex",
    alignItems: "center",
    minWidth: "0",
    height: "100%",
  },
  // Hidden measurement row: out of flow, invisible, but laid out so each
  // item reports its natural offsetWidth. Used to compute the overflow cut.
  measure: {
    position: "absolute",
    visibility: "hidden",
    pointerEvents: "none",
    display: "flex",
    alignItems: "center",
    height: "100%",
    top: "0",
    left: "0",
    zIndex: "-1",
  },
  item: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    columnGap: "6px",
    height: "100%",
    paddingInline: "8px",
    border: "none",
    background: "transparent",
    color: breeze.color.text2,
    cursor: "pointer",
    borderRadius: breeze.radius.sm,
    whiteSpace: "nowrap",
    flexShrink: "0",
    boxSizing: "border-box",
    fontFamily: "inherit",
    transitionProperty: "background-color, color",
    transitionDuration: breeze.duration.fast,
    ":hover": {
      backgroundColor: breeze.color.cardHover,
      color: breeze.color.text,
    },
    ":active": {
      backgroundColor: breeze.color.surface2,
    },
  },
  itemSm: {
    height: "28px",
    fontSize: breeze.text.xs,
  },
  itemMd: {
    height: "34px",
    fontSize: breeze.text.sm,
  },
  itemIconOnly: {
    // Square-ish hit target when there's no label.
    paddingInline: "0",
    width: "34px",
  },
  itemIconOnlySm: {
    width: "28px",
  },
  itemDisabled: {
    cursor: "default",
    opacity: "0.4",
    ":hover": {
      backgroundColor: "transparent",
      color: breeze.color.text2,
    },
  },
  itemActive: {
    color: breeze.color.brand,
    backgroundColor: breeze.color.brandSoft,
    ":hover": {
      color: breeze.color.brand,
      backgroundColor: "var(--breeze-menu-selected-hover)",
    },
  },
  iconWrap: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "16px",
    flexShrink: "0",
  },
  label: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  overflowBtn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    columnGap: "6px",
    height: "100%",
    paddingInline: "8px",
    border: "none",
    background: "transparent",
    color: breeze.color.text2,
    cursor: "pointer",
    borderRadius: breeze.radius.sm,
    whiteSpace: "nowrap",
    flexShrink: "0",
    boxSizing: "border-box",
    fontFamily: "inherit",
    transitionProperty: "background-color, color",
    transitionDuration: breeze.duration.fast,
    ":hover": {
      backgroundColor: breeze.color.cardHover,
      color: breeze.color.text,
    },
  },
  overflowBtnSm: {
    height: "28px",
    fontSize: breeze.text.xs,
  },
  overflowBtnMd: {
    height: "34px",
    fontSize: breeze.text.sm,
  },
});

// Width reserved for the overflow button (used in the fit calculation).
// Measured empirically; a little slack avoids a one-pixel fl::icker.
const OVERFLOW_BTN_WIDTH = 40;

// Exit-animation duration for the overflow Menu (matches Menu's closing anim).
const MENU_CLOSE_MS = 120;

// ── Component ─────────────────────────────────────────────────────────

export function Toolbar({
  items,
  displayMode = "both",
  size = "md",
  gap = 4,
  className,
  style,
}: ToolbarProps) {
  const styles = useStyles();

  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);

  // Natural (unconstrained) width of each item, in displayMode order.
  const [itemWidths, setItemWidths] = useState<number[]>([]);
  // Available content width of the toolbar row.
  const [containerWidth, setContainerWidth] = useState(0);

  // Overflow menu state.
  const overflowBtnRef = useRef<HTMLButtonElement>(null);
  const [overflowAnchor, setOverflowAnchor] = useState<{ top: number; left: number } | null>(null);
  const [overflowClosing, setOverflowClosing] = useState(false);

  // ── Measure natural item widths ───────────────────────────────────
  // Re-measure whenever the items or displayMode changes (both affect width).
  useLayoutEffect(() => {
    const el = measureRef.current;
    if (!el) return;
    const widths = Array.from(el.children).map((child) => (child as HTMLElement).offsetWidth);
    setItemWidths(widths);
  }, [items, displayMode, size]);

  // ── Observe container width ───────────────────────────────────────
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    setContainerWidth(el.clientWidth);
    const ro = new ResizeObserver((entries) => {
      setContainerWidth(entries[0].contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── Compute how many items fit ────────────────────────────────────
  const { visibleCount, hasOverflow } = useMemo(() => {
    if (!itemWidths.length || !containerWidth) {
      return { visibleCount: items.length, hasOverflow: false };
    }
    const total = itemWidths.reduce((a, b) => a + b, 0) + gap * (itemWidths.length - 1);
    if (total <= containerWidth) {
      return { visibleCount: items.length, hasOverflow: false };
    }
    // Reserve space for the overflow button, then greedily pack items.
    const avail = containerWidth - OVERFLOW_BTN_WIDTH;
    let acc = 0;
    let count = 0;
    for (let i = 0; i < itemWidths.length; i++) {
      const w = itemWidths[i] + (count > 0 ? gap : 0);
      if (acc + w > avail) break;
      acc += w;
      count++;
    }
    return { visibleCount: count, hasOverflow: true };
  }, [itemWidths, containerWidth, items.length, gap]);

  const visibleItems = items.slice(0, visibleCount);
  const overflowItems = items.slice(visibleCount);

  // ── Overflow menu open / close ────────────────────────────────────
  const openOverflow = useCallback(() => {
    const btn = overflowBtnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    setOverflowAnchor({ top: rect.bottom, left: rect.left });
    setOverflowClosing(false);
  }, []);

  const closeOverflow = useCallback(() => {
    setOverflowClosing(true);
    window.setTimeout(() => {
      setOverflowAnchor(null);
      setOverflowClosing(false);
    }, MENU_CLOSE_MS);
  }, []);

  // Build Menu items for the overflow list. Always show icon + label so the
  // user gets full context regardless of displayMode.
  const overflowMenuItems = useMemo<MenuItem[]>(
    () =>
      overflowItems.map((it) => ({
        key: it.key,
        label: it.label,
        icon: it.icon,
        disabled: it.disabled,
        onClick: () => {
          closeOverflow();
          it.onClick?.();
        },
      })),
    [overflowItems, closeOverflow],
  );

  const itemClass =
    size === "sm"
      ? `${styles.item} ${styles.itemSm}`
      : `${styles.item} ${styles.itemMd}`;
  const iconOnlyClass =
    size === "sm" ? styles.itemIconOnlySm : styles.itemIconOnly;
  const overflowBtnClass =
    size === "sm"
      ? `${styles.overflowBtn} ${styles.overflowBtnSm}`
      : `${styles.overflowBtn} ${styles.overflowBtnMd}`;

  const showIcon = displayMode === "icon" || displayMode === "both";
  const showLabel = displayMode === "text" || displayMode === "both";
  const isIconOnly = displayMode === "icon";

  // Render a single toolbar button. Shared by the visible row and the
  // (invisible) measurement row so their widths match exactly.
  const renderItem = (it: ToolbarItem) => {
    const btn = (
      <button
        key={it.key}
        type="button"
        className={`${itemClass}${isIconOnly ? ` ${iconOnlyClass}` : ""}${it.disabled ? ` ${styles.itemDisabled}` : ""}`}
        disabled={it.disabled}
        onClick={it.onClick}
        aria-label={it.label}
      >
        {showIcon && it.icon && <span className={styles.iconWrap}>{it.icon}</span>}
        {showLabel && <span className={styles.label}>{it.label}</span>}
      </button>
    );
    // In icon-only mode, surface the label as a tooltip so the user can
    // still discover what each button does.
    if (isIconOnly) {
      return (
        <Tooltip key={it.key} content={it.label} placement="bottom">
          {btn}
        </Tooltip>
      );
    }
    return btn;
  };

  return (
    <div
      ref={containerRef}
      className={`${styles.root}${className ? ` ${className}` : ""}`}
      style={style}
    >
      <div className={styles.row} style={{ columnGap: `${gap}px` }}>
        {visibleItems.map(renderItem)}
        {hasOverflow && (
          <button
            ref={overflowBtnRef}
            type="button"
            className={overflowBtnClass}
            onClick={overflowAnchor ? closeOverflow : openOverflow}
            aria-label="More actions"
            aria-expanded={!!overflowAnchor}
          >
            <span className={styles.iconWrap}>
              <MoreHorizontalRegular fontSize={16} />
            </span>
            {showLabel && <span className={styles.label}>More</span>}
          </button>
        )}
      </div>

      {/* Hidden measurement row: renders every item so we can read natural
          widths. Kept in the DOM at all times; visibility:hidden + absolute
          positioning means it never affects layout or catches pointer events. */}
      <div ref={measureRef} className={styles.measure} style={{ columnGap: `${gap}px` }} aria-hidden="true">
        {items.map((it) => (
          <button
            key={it.key}
            type="button"
            tabIndex={-1}
            className={`${itemClass}${isIconOnly ? ` ${iconOnlyClass}` : ""}`}
          >
            {showIcon && it.icon && <span className={styles.iconWrap}>{it.icon}</span>}
            {showLabel && <span className={styles.label}>{it.label}</span>}
          </button>
        ))}
      </div>

      {overflowAnchor &&
        createPortal(
          <Menu
            items={overflowMenuItems}
            anchor={overflowAnchor}
            onDismiss={closeOverflow}
            closing={overflowClosing}
            minWidth={180}
          />,
          document.body,
        )}
    </div>
  );
}
