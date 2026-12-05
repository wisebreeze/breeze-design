/**
 * BreezeBottomBar — bottom navigation bar with icon / label / icon-label modes.
 *
 * A fixed/sticky bottom bar for primary navigation. Each item picks a
 * display mode:
 *   - "icon": icon only (selected state just recolours the icon)
 *   - "label": label only
 *   - "icon-label" (default): icon when unselected; icon + label when
 *     selected. This is the classic Material bottom-nav behaviour where
 *     the active item grows to show its text.
 *
 * The bar supports blur / solid backgrounds, controlled or uncontrolled
 * selection, and a top border. Items are evenly distributed via flex.
 *
 * Usage:
 *   <BottomBar
 *     defaultValue="home"
 *     onChange={(k) => console.log(k)}
 *     items={[
 *       { key: "home", icon: <HomeIcon/>, label: "Home" },
 *       { key: "search", icon: <SearchIcon/>, label: "Search", mode: "icon" },
 *       { key: "profile", icon: <UserIcon/>, label: "Profile" },
 *     ]}
 *   />
 */

import { useState, type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

// ── Types ─────────────────────────────────────────────────────────────

export type BottomBarItemMode = "icon" | "label" | "icon-label" | "icon-label-always";

export interface BottomBarItem {
  /** Unique key — also the selection value. */
  key: string;
  /** Icon node. Required for "icon", "icon-label", and "icon-label-always" modes. */
  icon?: ReactNode;
  /** Text label. Required for "label" and "icon-label-always" modes;
   * shown on selection for "icon-label" mode. */
  label?: ReactNode;
  /**
   * Display mode.
   *   - "icon": icon only, always
   *   - "label": label only, always
   *   - "icon-label" (default): icon when unselected, icon + label when
   *     selected
   *   - "icon-label-always": icon + label always shown (selection only
   *     recolours)
   */
  mode?: BottomBarItemMode;
  /** Disable the item (non-interactive, dimmed). */
  disabled?: boolean;
}

export type BottomBarVariant = "blur" | "solid";

export interface BottomBarProps {
  /** Navigation items. */
  items: BottomBarItem[];
  /** Controlled selected key. */
  value?: string;
  /** Initial selected key (uncontrolled). */
  defaultValue?: string;
  /** Called when the selection changes. */
  onChange?: (key: string) => void;
  /**
   * Background mode.
   *   - "blur" (default): translucent surface + backdrop-filter
   *   - "solid": opaque surface
   */
  variant?: BottomBarVariant;
  /** Bar height in px. Default 72. */
  height?: number;
  /** Show a 1px top border. Default true. */
  showTopBorder?: boolean;
  className?: string;
  style?: CSSProperties;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    position: "relative",
    width: "100%",
    display: "flex",
    alignItems: "stretch",
    boxSizing: "border-box",
    fontFamily: breeze.font.family,
    color: breeze.color.text,
    zIndex: "100",
  },

  sticky: {
    position: "sticky",
    bottom: "0",
  },

  // ── Variants ───────────────────────────────────────────────────────
  blur: {
    backgroundColor: "color-mix(in srgb, var(--breeze-surface) 72%, transparent)",
    backdropFilter: "blur(20px) saturate(180%)",
    WebkitBackdropFilter: "blur(20px) saturate(180%)",
  },

  solid: {
    backgroundColor: breeze.color.surface,
  },

  // ── Top border ─────────────────────────────────────────────────────
  topBorder: {
    borderTopWidth: "1px",
    borderTopStyle: "solid",
    borderTopColor: breeze.color.stroke,
  },

  // ── Item ───────────────────────────────────────────────────────────
  item: {
    flex: "1 1 0",
    minWidth: "0",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "4px",
    padding: "8px 12px",
    border: "none",
    background: "transparent",
    cursor: "pointer",
    color: breeze.color.text3,
    fontFamily: "inherit",
    transition: `color ${breeze.duration.fast} ${breeze.ease.standard}`,
    ":hover": {
      color: breeze.color.text2,
    },
  },

  itemSelected: {
    color: breeze.color.brand,
    ":hover": {
      color: breeze.color.brand,
    },
  },

  itemDisabled: {
    cursor: "not-allowed",
    opacity: "0.4",
    ":hover": {
      color: breeze.color.text3,
    },
  },

  // Icon sizing container — keeps icons centred regardless of label.
  // The pill is a ::before pseudo-element so the icon itself is never
  // transformed. The pseudo-element has no transition by default
  // (unselected → instant hide); the transition is added only in the
  // active state so the pill expands on selection but snaps away on
  // deselect.
  iconWrap: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "22px",
    lineHeight: "1",
    padding: "4px 16px",
    borderRadius: breeze.radius.lg,
    position: "relative",
    "::before": {
      content: '""',
      position: "absolute",
      inset: "0",
      borderRadius: "inherit",
      backgroundColor: breeze.color.brandSoft,
      transform: "scaleX(0)",
      transformOrigin: "center",
      zIndex: "-1",
    },
  },

  // Selected icon: pill ::before expands from centre + subtle lift.
  // Transition lives here so only the expand animates; collapse is instant.
  iconWrapActive: {
    transform: "translateY(-1px)",
    "::before": {
      transform: "scaleX(1)",
      transition: `transform ${breeze.duration.normal} ${breeze.ease.out}`,
    },
  },

  label: {
    fontSize: breeze.text.xs,
    lineHeight: "16px",
    fontWeight: breeze.weight.medium,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    maxWidth: "100%",
    padding: "2px 12px",
    borderRadius: breeze.radius.md,
    position: "relative",
    "::before": {
      content: '""',
      position: "absolute",
      inset: "0",
      borderRadius: "inherit",
      backgroundColor: breeze.color.brandSoft,
      transform: "scaleX(0)",
      transformOrigin: "center",
      zIndex: "-1",
    },
  },

  // Selected label pill — used in "label" mode where there is no icon.
  labelPill: {
    "::before": {
      transform: "scaleX(1)",
      transition: `transform ${breeze.duration.normal} ${breeze.ease.out}`,
    },
  },
});

// ── Component ─────────────────────────────────────────────────────────

export function BottomBar({
  items,
  value,
  defaultValue,
  onChange,
  variant = "blur",
  height = 72,
  showTopBorder = true,
  className,
  style,
}: BottomBarProps) {
  const styles = useStyles();
  const [inner, setInner] = useState(defaultValue ?? "");
  const selected = value ?? inner;

  const variantClass = variant === "blur" ? styles.blur : styles.solid;

  const rootClasses = [
    styles.root,
    styles.sticky,
    variantClass,
    showTopBorder ? styles.topBorder : "",
    className ?? "",
  ].filter(Boolean).join(" ");

  const handleClick = (key: string, disabled?: boolean) => {
    if (disabled) return;
    if (value === undefined) setInner(key);
    onChange?.(key);
  };

  return (
    <nav
      className={rootClasses}
      style={{ height: `${height}px`, ...style }}
      role="navigation"
      aria-label="Bottom navigation"
    >
      {items.map((item) => {
        const mode = item.mode ?? "icon-label";
        const isSelected = item.key === selected;
        const isDisabled = !!item.disabled;

        // Determine what to render based on mode + selection state.
        let showIcon = false;
        let showLabel = false;

        if (mode === "icon") {
          showIcon = true;
        } else if (mode === "label") {
          showLabel = true;
        } else if (mode === "icon-label-always") {
          // icon + label always; selection only recolours.
          showIcon = true;
          showLabel = true;
        } else {
          // icon-label: icon always; label only when selected.
          showIcon = true;
          showLabel = isSelected;
        }

        const itemClasses = [
          styles.item,
          isSelected ? styles.itemSelected : "",
          isDisabled ? styles.itemDisabled : "",
        ].filter(Boolean).join(" ");

        return (
          <button
            key={item.key}
            type="button"
            className={itemClasses}
            onClick={() => handleClick(item.key, item.disabled)}
            aria-current={isSelected ? "page" : undefined}
            aria-disabled={isDisabled || undefined}
            disabled={isDisabled}
          >
            {showIcon && item.icon != null && (
              <span
                className={[
                  styles.iconWrap,
                  isSelected ? styles.iconWrapActive : "",
                ].filter(Boolean).join(" ")}
              >
                {item.icon}
              </span>
            )}
            {showLabel && item.label != null && (
              <span
                className={[
                  styles.label,
                  isSelected && mode === "label" ? styles.labelPill : "",
                ].filter(Boolean).join(" ")}
              >
                {item.label}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
