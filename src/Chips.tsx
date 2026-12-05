/**
 * BreezeChips — selectable chips for tags, filters, and history.
 *
 * A lightweight, interactive pill built on the Tag visual language.
 * Unlike Tag (which is a static status label), Chips is clickable:
 *
 *   - Selectable: click toggles a selected state (controlled via
 *     `selected` + `onSelect`, or uncontrolled via `defaultSelected`).
 *   - Disablable: `disabled` locks interaction and dims the chip.
 *   - Closable: `closable` shows a dismiss button that fires `onClose`
 *     (typically to remove the chip from a list, e.g. search history).
 *
 * No status variants (no success / warning / danger) — Chips is a pure
 * toggle, not a status indicator. Use Tag for status labels.
 *
 * Common use: search-history chips, filter chips, multi-select tags.
 *
 * Usage:
 *   <Chips onClose={() => removeHistory(item)}>recent search</Chips>
 *   <Chips selected={on} onSelect={setOn}>filter: active</Chips>
 *   <Chips disabled>locked</Chips>
 */

import { useState, type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { DismissRegular } from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export interface ChipsProps {
  /** Chip label. */
  children: ReactNode;
  /** Controlled selected state. */
  selected?: boolean;
  /** Initial selected state (uncontrolled). Default false. */
  defaultSelected?: boolean;
  /**
   * Whether the chip toggles a selected state on click. Default true.
   * Set false for action-only chips (e.g. search-history items that
   * fire a query on click and have no selected state).
   */
  selectable?: boolean;
  /** Called when the chip is clicked. Fires before the select toggle. */
  onClick?: () => void;
  /** Called when the chip is clicked and `selectable` is true (toggles selected). */
  onSelect?: (selected: boolean) => void;
  /** Show a close button. Default false. */
  closable?: boolean;
  /** Called when the close button is clicked. */
  onClose?: () => void;
  /** Disable interaction (non-clickable, dimmed). Implies not closable. */
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
    padding: "4px 10px",
    borderRadius: breeze.radius.full,
    fontSize: breeze.text.xs,
    fontWeight: breeze.weight.medium,
    lineHeight: "1",
    whiteSpace: "nowrap",
    flexShrink: "0",
    border: `1px solid ${breeze.color.stroke}`,
    backgroundColor: breeze.color.surface,
    color: breeze.color.text2,
    cursor: "pointer",
    userSelect: "none",
    transition: `background-color ${breeze.duration.fast} ${breeze.ease.standard}, color ${breeze.duration.fast} ${breeze.ease.standard}, border-color ${breeze.duration.fast} ${breeze.ease.standard}`,
    ":hover": {
      backgroundColor: breeze.color.surface2,
      color: breeze.color.text,
    },
  },

  selected: {
    backgroundColor: breeze.color.brandSoft,
    color: breeze.color.brand,
    border: "1px solid transparent",
    ":hover": {
      backgroundColor: breeze.color.brandSoft,
      color: breeze.color.brand,
    },
  },

  disabled: {
    cursor: "not-allowed",
    opacity: "0.45",
    ":hover": {
      backgroundColor: breeze.color.surface,
      color: breeze.color.text2,
    },
  },

  closeBtn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "16px",
    height: "16px",
    marginLeft: "2px",
    marginRight: "-4px",
    border: "none",
    borderRadius: breeze.radius.full,
    backgroundColor: "transparent",
    color: "inherit",
    cursor: "pointer",
    fontSize: "10px",
    transition: `background-color ${breeze.duration.fast} ${breeze.ease.standard}`,
    ":hover": {
      backgroundColor: breeze.color.cardHover,
    },
  },
});

// ── Component ─────────────────────────────────────────────────────────

export function Chips({
  children,
  selected,
  defaultSelected = false,
  selectable = true,
  onClick,
  onSelect,
  closable = false,
  onClose,
  disabled = false,
  className,
  style,
}: ChipsProps) {
  const styles = useStyles();
  const [inner, setInner] = useState(defaultSelected);
  const isSelected = selectable ? (selected ?? inner) : false;

  const handleClick = () => {
    if (disabled) return;
    onClick?.();
    if (!selectable) return;
    const next = !isSelected;
    if (selected === undefined) setInner(next);
    onSelect?.(next);
  };

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (disabled) return;
    onClose?.();
  };

  const rootClasses = [
    styles.root,
    isSelected ? styles.selected : "",
    disabled ? styles.disabled : "",
    className ?? "",
  ].filter(Boolean).join(" ");

  return (
    <span
      className={rootClasses}
      style={style}
      onClick={handleClick}
      role={disabled ? undefined : "button"}
      aria-pressed={disabled || !selectable ? undefined : isSelected}
      aria-disabled={disabled ? true : undefined}
    >
      {children}
      {closable && !disabled && (
        <button
          type="button"
          className={styles.closeBtn}
          onClick={handleClose}
          aria-label="Remove"
        >
          <DismissRegular />
        </button>
      )}
    </span>
  );
}
