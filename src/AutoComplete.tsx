/**
 * BreezeAutoComplete — text input with a filtered suggestion dropdown.
 *
 * Combines the Breeze Input (for typing) and Breeze Menu (for the
 * suggestion list). As the user types, the options are filtered by
 * case-insensitive substring match and shown in a dropdown anchored to
 * the input. The dropdown also opens on focus when there are options.
 *
 * Most props pass through to the underlying Input (appearance, size,
 * status, placeholder, clearable, contentBefore/After, etc.). The
 * suggestion items reuse the Menu's MenuItem shape (icon + label +
 * shortcut), so each option can carry an icon.
 *
 * Keyboard:
 *   - ArrowDown / ArrowUp : move the active highlight
 *   - Enter               : select the active option (or submit if none)
 *   - Escape              : close the dropdown
 *
 * Usage:
 *   <AutoComplete
 *     options={[
 *       { key: "apple", label: "Apple" },
 *       { key: "banana", label: "Banana", icon: <.../> },
 *     ]}
 *     value={fruit}
 *     onChange={setFruit}
 *     placeholder="Pick a fruit"
 *   />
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
import { makeStyles } from "@fluentui/react-components";
import { Input, type InputProps } from "./Input";
import { Menu, type MenuItem } from "./Menu";

// ── Types ─────────────────────────────────────────────────────────────

/** A single suggestion option. Maps to a Menu action item. */
export interface AutoCompleteOption {
  key: string;
  /** The value emitted on selection. */
  value: string;
  /** Display label. Defaults to `value` if omitted. */
  label?: string;
  /** Optional leading icon. */
  icon?: ReactNode;
  /** Optional right-aligned shortcut hint. */
  shortcut?: string;
  /** Disable this option (greyed out, not selectable). */
  disabled?: boolean;
}

export interface AutoCompleteProps
  extends Omit<
    InputProps,
    "onChange" | "onInput" | "multiline" | "search" | "onSearch" | "onSelect"
  > {
  /** Suggestion options. */
  options: AutoCompleteOption[];
  /** Current input value. */
  value: string;
  /** Called with the new value whenever the input changes (typing or pick). */
  onChange?: (value: string) => void;
  /**
   * Called when an option is picked from the dropdown. Receives the
   * option's value and the full option object.
   */
  onSelect?: (value: string, option: AutoCompleteOption) => void;
  /**
   * Custom filter. Receives the options and the current input value;
   * returns the filtered list. Defaults to case-insensitive substring
   * match on `value` (or `label`).
   */
  filter?: (options: AutoCompleteOption[], query: string) => AutoCompleteOption[];
  /** Open the dropdown on focus when there are options. Default true. */
  openOnFocus?: boolean;
  /** Maximum items to show before scrolling. Default 8. */
  maxItems?: number;
}

const useStyles = makeStyles({
  root: {
    position: "relative",
    display: "block",
    width: "100%",
  },
});

// ── Component ─────────────────────────────────────────────────────────

export function AutoComplete({
  options,
  value,
  onChange,
  onSelect,
  filter,
  openOnFocus = true,
  maxItems = 8,
  ...inputProps
}: AutoCompleteProps) {
  const styles = useStyles();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [anchor, setAnchor] = useState<{ top: number; left: number; width: number } | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const closeAnimTimer = useRef<number | undefined>(undefined);

  // ── Filter ──────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    if (filter) return filter(options, value);
    const q = value.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => {
      const hay = (o.value || o.label || "").toLowerCase();
      return hay.includes(q);
    });
  }, [options, value, filter]);

  // ── Open / close ────────────────────────────────────────────────────
  const openMenu = useCallback(() => {
    const el = rootRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setAnchor({ top: rect.bottom, left: rect.left, width: rect.width });
    setClosing(false);
    setOpen(true);
  }, []);

  const closeMenu = useCallback(() => {
    if (!open) return;
    setClosing(true);
    if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current);
    closeAnimTimer.current = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      setActiveIndex(-1);
      closeAnimTimer.current = undefined;
    }, 120);
  }, [open]);

  useEffect(() => {
    return () => {
      if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current);
    };
  }, []);

  // While the menu is open, keep its anchor synced to the input's position
  // on scroll and resize. The menu is position:fixed, so without this it
  // stays put while the input scrolls away. The menu is not closed when
  // the input scrolls out of view — it follows the input off-screen.
  useEffect(() => {
    if (!open) return;
    const update = () => {
      if (closing) return;
      const el = rootRef.current;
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

  // ── Build menu items from filtered options ──────────────────────────
  const menuItems: MenuItem[] = useMemo(() => {
    const visible = filtered.slice(0, maxItems);
    return visible.map((o, i) => ({
      key: o.key,
      type: "action" as const,
      icon: o.icon,
      label: o.label ?? o.value,
      shortcut: o.shortcut,
      disabled: o.disabled,
      selected: i === activeIndex,
      onClick: () => {
        onChange?.(o.value);
        onSelect?.(o.value, o);
        closeMenu();
      },
    }));
  }, [filtered, maxItems, activeIndex, onChange, onSelect, closeMenu]);

  // ── Input event handlers ────────────────────────────────────────────
  const handleFocus = useCallback(() => {
    if (openOnFocus && filtered.length > 0) {
      openMenu();
    }
  }, [openOnFocus, filtered.length, openMenu]);

  const handleChange = useCallback(
    (v: string) => {
      onChange?.(v);
      // Open the menu on first keystroke if there are matches.
      if (!open && filtered.length > 0) {
        openMenu();
      }
    },
    [onChange, open, filtered.length, openMenu],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (open && filtered.length > 0) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setActiveIndex((i) => {
            let next = i + 1;
            while (next < filtered.length && filtered[next].disabled) next++;
            return next < filtered.length ? next : i;
          });
          if (!open) openMenu();
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          setActiveIndex((i) => {
            let next = i - 1;
            while (next >= 0 && filtered[next].disabled) next--;
            return next >= 0 ? next : i;
          });
          return;
        }
        if (e.key === "Enter") {
          if (activeIndex >= 0 && activeIndex < filtered.length) {
            const o = filtered[activeIndex];
            if (!o.disabled) {
              e.preventDefault();
              onChange?.(o.value);
              onSelect?.(o.value, o);
              closeMenu();
              return;
            }
          }
        }
        if (e.key === "Escape") {
          e.preventDefault();
          closeMenu();
          return;
        }
      }
      (inputProps as { onKeyDown?: typeof handleKeyDown }).onKeyDown?.(e);
    },
    [open, filtered, activeIndex, onChange, onSelect, closeMenu, openMenu, inputProps],
  );

  useEffect(() => {
    setActiveIndex(-1);
  }, [filtered]);

  return (
    <div className={styles.root} ref={rootRef}>
      <Input
        {...inputProps}
        value={value}
        onChange={handleChange}
        onFocus={handleFocus}
        onKeyDown={handleKeyDown}
      />
      {open && anchor && createPortal(
        <Menu
          items={menuItems}
          onDismiss={closeMenu}
          anchor={anchor}
          minWidth={anchor.width}
          closing={closing}
        />,
        document.body,
      )}
    </div>
  );
}
