/**
 * BreezeSelect — dropdown selector built on Breeze Input + Menu.
 *
 * A versatile selection component that wraps a trigger (styled like Breeze
 * Input) and a Breeze Menu dropdown. Supports:
 *
 *   - Single selection (default)
 *   - Multiple selection (mode="multiple")
 *   - Tags mode (mode="tags" — type to create new options)
 *   - Searchable (showSearch — the trigger becomes an editable input)
 *   - Clearable (allowClear — shows a × button)
 *   - Grouped options (optionGroups)
 *   - Disabled / loading / readOnly
 *   - Sizes (small / medium / large) and appearances (filled / outline / underline)
 *   - Keyboard navigation (ArrowUp / Down / Enter / Escape / Backspace)
 *   - maxTagCount / maxTagTextLength for tag overflow
 *   - Custom option / tag / label rendering
 *
 * The trigger is a custom div that visually matches Breeze Input. In search
 * or tags mode, a bare <input> is rendered inline for typing. The dropdown
 * reuses the Breeze Menu component (portal + positioning + click-outside).
 *
 * Usage:
 *   <Select
 *     options={[{ value: "a", label: "Apple" }, { value: "b", label: "Banana" }]}
 *     defaultValue="a"
 *     onChange={(v) => console.log(v)}
 *   />
 */

import {
  forwardRef,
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
import { Menu, type MenuItem, type MenuAction } from "./Menu";
import {
  ChevronDownRegular,
  CheckmarkRegular,
  DismissRegular,
  SpinnerRegular,
} from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export interface SelectOption {
  /** The option's value (stored in the selection). */
  value: string;
  /** Display label for the option in the dropdown and trigger. */
  label: ReactNode;
  /** Disable this specific option (greyed out, not selectable). */
  disabled?: boolean;
  /** Optional icon shown before the label in the dropdown. */
  icon?: ReactNode;
  /** Optional title (native tooltip) for the option. */
  title?: string;
}

export interface SelectOptionGroup {
  /** Group header label. */
  label: ReactNode;
  /** Options in this group. */
  options: SelectOption[];
}

export type SelectMode = "default" | "multiple" | "tags";

export type SelectSize = "small" | "medium" | "large";
export type SelectAppearance = "filled" | "outline" | "underline" | "none";
export type SelectStatus = "default" | "success" | "warning" | "error";

export interface SelectProps {
  /** Current value (controlled). string for single, string[] for multiple/tags. */
  value?: string | string[];
  /** Initial value (uncontrolled). */
  defaultValue?: string | string[];
  /** Fired when the selection changes. Receives the value and the option(s). */
  onChange?: (
    value: string | string[],
    option: SelectOption | SelectOption[],
  ) => void;

  /** Flat option list. */
  options?: SelectOption[];
  /** Grouped option list. Mutually exclusive with `options`. */
  optionGroups?: SelectOptionGroup[];

  /** Selection mode. "default" (single), "multiple", or "tags". */
  mode?: SelectMode;
  /** Enable search. The trigger becomes an editable input that filters options. */
  showSearch?: boolean;
  /** Show a clear (×) button when there is a selection. */
  allowClear?: boolean;
  /** Disable the entire select. */
  disabled?: boolean;
  /** Read-only — shows the value but prevents opening / changing. */
  readOnly?: boolean;
  /** Show a loading spinner in the trigger (e.g. fetching options). */
  loading?: boolean;
  /** Placeholder text when no value is selected. */
  placeholder?: ReactNode;
  /** Maximum number of visible tags (multiple/tags mode). Excess shows "+N". */
  maxTagCount?: number;
  /** Truncate tag text to this many characters. */
  maxTagTextLength?: number;
  /** Maximum number of selectable items (multiple/tags mode). */
  maxCount?: number;

  /** Custom option renderer. */
  optionRender?: (
    option: SelectOption,
    state: { selected: boolean; active: boolean; inputValue: string },
  ) => ReactNode;
  /** Custom tag renderer (multiple/tags mode). */
  tagRender?: (option: SelectOption, onClose: () => void) => ReactNode;
  /** Custom label renderer for the trigger (single mode). */
  labelRender?: (option: SelectOption) => ReactNode;
  /** Custom content when no options match the search. */
  notFoundContent?: ReactNode;

  /** Fired when the search text changes (showSearch / tags mode). */
  onSearch?: (value: string) => void;
  /** Custom filter function. Default: case-insensitive substring match on label. */
  filterOption?: (inputValue: string, option: SelectOption) => boolean;
  /** Characters that split the input into tags (tags mode). E.g. [",", " "]. */
  tokenSeparators?: string[];

  /** Fired when the dropdown visibility changes. */
  onDropdownVisibleChange?: (open: boolean) => void;
  /** Fired on focus. */
  onFocus?: () => void;
  /** Fired on blur. */
  onBlur?: () => void;

  /** Size preset. Default "medium". */
  size?: SelectSize;
  /** Visual style. Default "filled". */
  appearance?: SelectAppearance;
  /** Validation status. */
  status?: SelectStatus;
  /** Leading icon / text in the trigger. */
  prefix?: ReactNode;
  /** Custom suffix icon (replaces the chevron). */
  suffixIcon?: ReactNode;
  /** Custom clear icon. */
  clearIcon?: ReactNode;

  style?: CSSProperties;
  className?: string;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    width: "100%",
    minWidth: "0",
    minHeight: "32px",
    borderRadius: breeze.radius.md,
    transitionProperty: "background-color, border-color, box-shadow",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    cursor: "pointer",
    boxSizing: "border-box",
  },
  rootSmall: { minHeight: "28px" },
  rootLarge: { minHeight: "40px" },

  // Appearances (mirror Breeze Input)
  filled: {
    backgroundColor: breeze.color.surface2,
    border: "1px solid transparent",
    ":hover": { backgroundColor: breeze.color.cardHover },
  },
  outline: {
    backgroundColor: "transparent",
    border: `1px solid ${breeze.color.stroke}`,
    ":hover": { border: `1px solid ${breeze.color.text3}` },
  },
  underline: {
    backgroundColor: "transparent",
    border: "none",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    borderRadius: 0,
    ":hover": { borderBottom: `1px solid ${breeze.color.text3}` },
  },
  none: {
    backgroundColor: "transparent",
    border: "none",
  },

  // Status (focus treatment is applied via inline style, same as Input)
  statusSuccess: {},
  statusWarning: {},
  statusError: {},

  // States
  focused: {},
  disabled: {
    cursor: "not-allowed",
    opacity: 0.5,
    pointerEvents: "none",
  },

  // Inner layout
  prefix: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    color: breeze.color.text3,
    paddingLeft: "8px",
  },
  prefixSmall: { paddingLeft: "8px" },
  prefixLarge: { paddingLeft: "12px" },

  selection: {
    flex: "1",
    minWidth: "0",
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "4px",
    paddingInline: "12px",
    minHeight: "100%",
  },
  selectionSmall: { paddingInline: "8px" },
  selectionLarge: { paddingInline: "16px" },

  // Single-mode label
  label: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    color: breeze.color.text,
    fontSize: breeze.text.sm,
    lineHeight: "20px",
    flex: "1",
    minWidth: "0",
  },
  labelLarge: { fontSize: breeze.text.base },
  placeholder: {
    color: breeze.color.text3,
    userSelect: "none",
  },

  // Search input (inline, bare)
  searchInput: {
    flex: "1",
    minWidth: "20px",
    border: "none",
    outline: "none",
    backgroundColor: "transparent",
    color: breeze.color.text,
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    lineHeight: "20px",
    padding: 0,
    margin: 0,
    "::placeholder": { color: breeze.color.text3 },
  },
  searchInputLarge: { fontSize: breeze.text.base },

  // Tags
  tag: {
    display: "inline-flex",
    alignItems: "center",
    gap: "2px",
    maxWidth: "100%",
    paddingInline: "6px",
    height: "20px",
    borderRadius: breeze.radius.sm,
    backgroundColor: breeze.color.surface2,
    border: `1px solid ${breeze.color.stroke}`,
    color: breeze.color.text,
    fontSize: breeze.text.xs,
    lineHeight: "1",
    whiteSpace: "nowrap",
    flexShrink: 0,
  },
  tagText: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  tagClose: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "14px",
    height: "14px",
    border: "none",
    backgroundColor: "transparent",
    color: breeze.color.text3,
    cursor: "pointer",
    padding: 0,
    borderRadius: breeze.radius.sm,
    ":hover": { color: breeze.color.text, backgroundColor: breeze.color.cardHover },
    flexShrink: 0,
  },
  tagOverflow: {
    display: "inline-flex",
    alignItems: "center",
    height: "20px",
    paddingInline: "4px",
    color: breeze.color.text2,
    fontSize: breeze.text.xs,
    flexShrink: 0,
  },

  // Actions (clear, loading, chevron)
  actions: {
    display: "flex",
    alignItems: "center",
    gap: "2px",
    flexShrink: 0,
    paddingRight: "8px",
    color: breeze.color.text3,
  },
  actionsSmall: { paddingRight: "8px" },
  actionsLarge: { paddingRight: "12px" },
  actionBtn: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "16px",
    height: "16px",
    border: "none",
    backgroundColor: "transparent",
    color: breeze.color.text3,
    cursor: "pointer",
    padding: 0,
    ":hover": { color: breeze.color.text },
    flexShrink: 0,
  },
  chevron: {
    transitionProperty: "transform",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
  },
  chevronOpen: {
    transform: "rotate(180deg)",
  },
  spin: {
    animationName: {
      from: { transform: "rotate(0deg)" },
      to: { transform: "rotate(360deg)" },
    },
    animationDuration: "0.8s",
    animationIterationCount: "infinite",
    animationTimingFunction: "linear",
  },
});

// ── Helpers ───────────────────────────────────────────────────────────

/** Flatten options + optionGroups into a single SelectOption[]. */
function flattenOptions(
  options?: SelectOption[],
  optionGroups?: SelectOptionGroup[],
): SelectOption[] {
  if (optionGroups) {
    return optionGroups.flatMap((g) => g.options);
  }
  return options ?? [];
}

/** Default filter: case-insensitive substring match on the label. */
function defaultFilterOption(input: string, option: SelectOption): boolean {
  if (!input) return true;
  const label =
    typeof option.label === "string"
      ? option.label
      : String(option.label ?? "");
  return label.toLowerCase().includes(input.toLowerCase());
}

/** Find an option by value. */
function findOption(
  options: SelectOption[],
  value: string,
): SelectOption | undefined {
  return options.find((o) => o.value === value);
}

// ── Component ─────────────────────────────────────────────────────────

export const Select = forwardRef<HTMLDivElement, SelectProps>(
  function Select(
    {
      value: valueProp,
      defaultValue,
      onChange,
      options: optionsProp,
      optionGroups,
      mode = "default",
      showSearch = false,
      allowClear = false,
      disabled = false,
      readOnly = false,
      loading = false,
      placeholder = "Please select",
      maxTagCount,
      maxTagTextLength,
      maxCount,
      optionRender,
      tagRender,
      labelRender,
      notFoundContent = "No results found",
      onSearch,
      filterOption = defaultFilterOption,
      tokenSeparators = [],
      onDropdownVisibleChange,
      onFocus,
      onBlur,
      size = "medium",
      appearance = "filled",
      status = "default",
      prefix,
      suffixIcon,
      clearIcon,
      style,
      className,
    },
    ref,
  ) {
    const styles = useStyles();
    const triggerRef = useRef<HTMLDivElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const dismissTimeRef = useRef(0);
    const closeAnimTimer = useRef<number | undefined>(undefined);

    const isMultiple = mode === "multiple" || mode === "tags";
    const isTags = mode === "tags";

    // ── Value state ──────────────────────────────────────────────────
    const isControlled = valueProp !== undefined;
    const [internalValue, setInternalValue] = useState<string | string[]>(
      () => {
        if (defaultValue !== undefined) return defaultValue;
        return isMultiple ? [] : "";
      },
    );
    const rawValue = isControlled ? valueProp! : internalValue;
    const selectedValues: string[] = useMemo(
      () => (isMultiple ? (rawValue as string[]) : rawValue ? [rawValue as string] : []),
      [rawValue, isMultiple],
    );

    // ── Created options (tags mode) ──────────────────────────────────
    const [createdOptions, setCreatedOptions] = useState<SelectOption[]>([]);
    const allOptions = useMemo(
      () => [...createdOptions, ...flattenOptions(optionsProp, optionGroups)],
      [createdOptions, optionsProp, optionGroups],
    );

    // ── UI state ─────────────────────────────────────────────────────
    const [open, setOpen] = useState(false);
    const [closing, setClosing] = useState(false);
    const [anchor, setAnchor] = useState<{ top: number; left: number; width: number } | null>(null);
    const [searchValue, setSearchValue] = useState("");
    const [activeIndex, setActiveIndex] = useState(-1);
    const [focused, setFocused] = useState(false);

    // ── Filtered options ─────────────────────────────────────────────
    const filteredOptions = useMemo(() => {
      if (!searchValue) return allOptions;
      return allOptions.filter((o) => filterOption(searchValue, o));
    }, [allOptions, searchValue, filterOption]);

    // ── Open / close ─────────────────────────────────────────────────
    const openMenu = useCallback(() => {
      if (disabled || readOnly) return;
      const el = triggerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setAnchor({ top: rect.bottom, left: rect.left, width: rect.width });
      setClosing(false);
      setOpen(true);
      setFocused(true);
      // Set active index to the first selected option (single) or 0.
      if (selectedValues.length > 0) {
        const idx = filteredOptions.findIndex(
          (o) => o.value === selectedValues[0],
        );
        setActiveIndex(idx >= 0 ? idx : 0);
      } else {
        setActiveIndex(0);
      }
      onDropdownVisibleChange?.(true);
    }, [disabled, readOnly, selectedValues, filteredOptions, onDropdownVisibleChange]);

    const closeMenu = useCallback(() => {
      if (!open) return;
      setClosing(true);
      if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current);
      closeAnimTimer.current = window.setTimeout(() => {
        setOpen(false);
        setClosing(false);
        setSearchValue("");
        setActiveIndex(-1);
        closeAnimTimer.current = undefined;
      }, 120);
      onDropdownVisibleChange?.(false);
    }, [open, onDropdownVisibleChange]);

    const handleDismiss = useCallback(() => {
      dismissTimeRef.current = Date.now();
      closeMenu();
    }, [closeMenu]);

    // ── Trigger click ────────────────────────────────────────────────
    const handleTriggerClick = useCallback(() => {
      // If the menu was just dismissed by this same click (click-outside),
      // don't reopen — the user intended to close.
      if (Date.now() - dismissTimeRef.current < 150) return;
      if (open) {
        closeMenu();
      } else {
        openMenu();
      }
    }, [open, openMenu, closeMenu]);

    // ── Select / deselect ────────────────────────────────────────────
    const selectOption = useCallback(
      (option: SelectOption) => {
        if (option.disabled) return;
        if (isTags && !allOptions.find((o) => o.value === option.value)) {
          setCreatedOptions((prev) => [...prev, option]);
        }
        if (isMultiple) {
          const current = selectedValues.slice();
          const idx = current.indexOf(option.value);
          if (idx >= 0) {
            current.splice(idx, 1);
          } else {
            if (maxCount && current.length >= maxCount) return;
            current.push(option.value);
          }
          const newOptions = current
            .map((v) => findOption([...createdOptions, ...allOptions], v))
            .filter(Boolean) as SelectOption[];
          if (!isControlled) setInternalValue(current);
          onChange?.(current, newOptions);
        } else {
          if (!isControlled) setInternalValue(option.value);
          onChange?.(option.value, option);
          closeMenu();
        }
      },
      [isMultiple, isTags, isControlled, selectedValues, allOptions, createdOptions, maxCount, onChange, closeMenu],
    );

    // ── Remove tag (multiple/tags) ───────────────────────────────────
    const removeTag = useCallback(
      (val: string, e?: React.MouseEvent) => {
        e?.stopPropagation();
        e?.preventDefault();
        if (disabled || readOnly) return;
        const current = selectedValues.filter((v) => v !== val);
        const newOptions = current
          .map((v) => findOption(allOptions, v))
          .filter(Boolean) as SelectOption[];
        if (!isControlled) setInternalValue(current);
        onChange?.(current, newOptions);
      },
      [disabled, readOnly, selectedValues, allOptions, isControlled, onChange],
    );

    // ── Clear all ────────────────────────────────────────────────────
    const handleClear = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        if (disabled || readOnly) return;
        const empty = isMultiple ? [] : "";
        const emptyOpt = isMultiple ? [] : undefined;
        if (!isControlled) setInternalValue(empty);
        onChange?.(empty, emptyOpt as SelectOption | SelectOption[]);
        setSearchValue("");
      },
      [disabled, readOnly, isMultiple, isControlled, onChange],
    );

    // ── Search input ─────────────────────────────────────────────────
    const handleSearchChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const v = e.target.value;
        setSearchValue(v);
        onSearch?.(v);
        // Token separators (tags mode)
        if (isTags && tokenSeparators.length > 0) {
          const parts = v.split(new RegExp(`[${tokenSeparators.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("")}]`));
          if (parts.length > 1) {
            for (const part of parts) {
              const trimmed = part.trim();
              if (trimmed) {
                const existing = allOptions.find((o) => o.value === trimmed);
                selectOption(existing ?? { value: trimmed, label: trimmed });
              }
            }
            setSearchValue("");
            return;
          }
        }
        // Reset active index to the first matching option.
        setActiveIndex(0);
      },
      [isTags, tokenSeparators, allOptions, selectOption, onSearch],
    );

    // ── Create tag on Enter (tags mode) ──────────────────────────────
    const createTag = useCallback(() => {
      if (!isTags || !searchValue.trim()) return;
      const trimmed = searchValue.trim();
      const existing = allOptions.find((o) => o.value === trimmed);
      selectOption(existing ?? { value: trimmed, label: trimmed });
      setSearchValue("");
    }, [isTags, searchValue, allOptions, selectOption]);

    // ── Keyboard ─────────────────────────────────────────────────────
    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (disabled || readOnly) return;

        // Open on ArrowDown when closed.
        if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
          e.preventDefault();
          openMenu();
          return;
        }

        if (!open) return;

        if (e.key === "ArrowDown") {
          e.preventDefault();
          setActiveIndex((i) => {
            let next = i + 1;
            while (next < filteredOptions.length && filteredOptions[next].disabled) next++;
            return next < filteredOptions.length ? next : i;
          });
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          setActiveIndex((i) => {
            let next = i - 1;
            while (next >= 0 && filteredOptions[next].disabled) next--;
            return next >= 0 ? next : i;
          });
          return;
        }
        if (e.key === "Enter") {
          e.preventDefault();
          if (isTags && searchValue.trim()) {
            createTag();
            return;
          }
          if (activeIndex >= 0 && activeIndex < filteredOptions.length) {
            selectOption(filteredOptions[activeIndex]);
          }
          return;
        }
        if (e.key === "Escape") {
          e.preventDefault();
          closeMenu();
          return;
        }
        if (e.key === "Backspace" && isMultiple) {
          if (!searchValue && selectedValues.length > 0) {
            e.preventDefault();
            const last = selectedValues[selectedValues.length - 1];
            removeTag(last);
          }
          return;
        }
      },
      [disabled, readOnly, open, openMenu, isTags, searchValue, activeIndex, filteredOptions, selectOption, closeMenu, isMultiple, removeTag],
    );

    // ── Focus the search input when the menu opens ───────────────────
    useLayoutEffect(() => {
      if (open && (showSearch || isMultiple)) {
        // Defer focus to next tick so the input is mounted.
        const id = window.setTimeout(() => searchInputRef.current?.focus(), 0);
        return () => window.clearTimeout(id);
      }
    }, [open, showSearch, isMultiple]);

    // ── Re-measure anchor on scroll / resize while open ──────────────
    useEffect(() => {
      if (!open) return;
      const update = () => {
        const el = triggerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        setAnchor({ top: rect.bottom, left: rect.left, width: rect.width });
      };
      window.addEventListener("scroll", update, true);
      window.addEventListener("resize", update);
      return () => {
        window.removeEventListener("scroll", update, true);
        window.removeEventListener("resize", update);
      };
    }, [open]);

    // ── Cleanup ──────────────────────────────────────────────────────
    useEffect(() => {
      return () => {
        if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current);
      };
    }, []);

    // ── Build Menu items ─────────────────────────────────────────────
    const menuItems = useMemo((): MenuItem[] => {
      const items: MenuItem[] = [];
      const buildAction = (o: SelectOption, idx: number): MenuAction => {
        const isSelected = selectedValues.includes(o.value);
        const isActive = idx === activeIndex;
        const customLabel = optionRender
          ? optionRender(o, { selected: isSelected, active: isActive, inputValue: searchValue })
          : o.label;
        return {
          key: o.value,
          type: "action",
          // MenuAction.label is typed as string, but the Menu renders it as
          // {item.label} which accepts any ReactNode. Cast to satisfy the type.
          label: customLabel as unknown as string,
          icon:
            isSelected
              ? <CheckmarkRegular fontSize={12} />
              : o.icon,
          disabled: o.disabled,
          selected: isSelected || isActive,
          onClick: () => selectOption(o),
        };
      };

      if (optionGroups) {
        optionGroups.forEach((group, gi) => {
          if (gi > 0) items.push({ key: `__divider_${gi}`, type: "divider" });
          // Group header as a disabled action.
          if (group.label) {
            items.push({
              key: `__group_${gi}`,
              type: "action",
              label: group.label as unknown as string,
              disabled: true,
            });
          }
          group.options
            .filter((o) => !searchValue || filterOption(searchValue, o))
            .forEach((o) => {
              const filteredIdx = filteredOptions.indexOf(o);
              if (filteredIdx >= 0) items.push(buildAction(o, filteredIdx));
            });
        });
      } else {
        filteredOptions.forEach((o, idx) => items.push(buildAction(o, idx)));
      }

      // If no items, show notFoundContent.
      if (items.length === 0 && notFoundContent) {
        items.push({
          key: "__empty",
          type: "action",
          label: notFoundContent as unknown as string,
          disabled: true,
        });
      }

      return items;
    }, [optionGroups, filteredOptions, selectedValues, activeIndex, searchValue, optionRender, notFoundContent, selectOption, filterOption]);

    // ── Trigger display ──────────────────────────────────────────────
    const hasValue = selectedValues.length > 0;
    const showSearchInput = open && (showSearch || isMultiple);

    // Tags for multiple mode
    const visibleTags = useMemo((): { visible: SelectOption[]; overflow: number } => {
      if (!isMultiple) return { visible: [], overflow: 0 };
      const tags = selectedValues
        .map((v) => findOption(allOptions, v))
        .filter(Boolean) as SelectOption[];
      if (maxTagCount !== undefined && tags.length > maxTagCount) {
        return {
          visible: tags.slice(0, maxTagCount),
          overflow: tags.length - maxTagCount,
        };
      }
      return { visible: tags, overflow: 0 };
    }, [isMultiple, selectedValues, allOptions, maxTagCount]);

    const truncateText = (text: string): string => {
      if (maxTagTextLength && text.length > maxTagTextLength) {
        return text.slice(0, maxTagTextLength) + "…";
      }
      return text;
    };

    // ── Classes ──────────────────────────────────────────────────────
    const sizeClass =
      size === "small" ? styles.rootSmall
      : size === "large" ? styles.rootLarge
      : undefined;

    const variantClass =
      appearance === "outline" ? styles.outline
      : appearance === "underline" ? styles.underline
      : appearance === "none" ? styles.none
      : styles.filled;

    const statusClass =
      status === "success" ? styles.statusSuccess
      : status === "warning" ? styles.statusWarning
      : status === "error" ? styles.statusError
      : undefined;

    const selectionSizeClass =
      size === "small" ? styles.selectionSmall
      : size === "large" ? styles.selectionLarge
      : undefined;

    const actionsSizeClass =
      size === "small" ? styles.actionsSmall
      : size === "large" ? styles.actionsLarge
      : undefined;

    const rootClasses = [
      styles.root,
      sizeClass,
      variantClass,
      statusClass,
      focused && styles.focused,
      disabled && styles.disabled,
      className,
    ].filter(Boolean).join(" ");

    // ── Selected option (single mode) ────────────────────────────────
    const selectedOption = useMemo(
      () => (isMultiple ? undefined : findOption(allOptions, rawValue as string)),
      [isMultiple, allOptions, rawValue],
    );

    // ── Render ───────────────────────────────────────────────────────
    return (
      <>
        <div
          ref={(el) => {
            triggerRef.current = el;
            if (typeof ref === "function") ref(el);
            else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = el;
          }}
          className={rootClasses}
          style={style}
          onClick={handleTriggerClick}
          onFocus={() => {
            setFocused(true);
            onFocus?.();
          }}
          onBlur={(e) => {
            // Only blur if focus moves outside the trigger.
            const related = e.relatedTarget as Node | null;
            if (!triggerRef.current?.contains(related)) {
              setFocused(false);
              onBlur?.();
            }
          }}
          tabIndex={disabled ? -1 : 0}
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-disabled={disabled}
        >
          {prefix && (
            <span className={[styles.prefix, size === "small" ? styles.prefixSmall : size === "large" ? styles.prefixLarge : undefined].filter(Boolean).join(" ")}>
              {prefix}
            </span>
          )}

          <div className={[styles.selection, selectionSizeClass].filter(Boolean).join(" ")}>
            {/* Single mode (no search or menu closed) */}
            {!isMultiple && !showSearchInput && (
              <span
                className={[
                  styles.label,
                  size === "large" ? styles.labelLarge : undefined,
                  !hasValue ? styles.placeholder : undefined,
                ].filter(Boolean).join(" ")}
                title={
                  selectedOption && typeof selectedOption.label === "string"
                    ? selectedOption.label
                    : undefined
                }
              >
                {hasValue
                  ? (labelRender && selectedOption
                      ? labelRender(selectedOption)
                      : selectedOption?.label ?? "")
                  : placeholder}
              </span>
            )}

            {/* Single mode with search (menu open) */}
            {!isMultiple && showSearchInput && (
              <input
                ref={searchInputRef}
                className={[styles.searchInput, size === "large" ? styles.searchInputLarge : undefined].filter(Boolean).join(" ")}
                value={searchValue}
                onChange={handleSearchChange}
                onKeyDown={handleKeyDown}
                placeholder={hasValue && !searchValue ? (typeof selectedOption?.label === "string" ? selectedOption.label : "") : undefined}
                readOnly={readOnly}
              />
            )}

            {/* Multiple / tags mode */}
            {isMultiple && (
              <>
                {visibleTags.visible.map((opt) => {
                  const text = typeof opt.label === "string" ? opt.label : String(opt.label ?? opt.value);
                  if (tagRender) {
                    return tagRender(opt, () => removeTag(opt.value));
                  }
                  return (
                    <span key={opt.value} className={styles.tag}>
                      <span className={styles.tagText} title={text}>
                        {truncateText(text)}
                      </span>
                      {!disabled && !readOnly && (
                        <button
                          type="button"
                          className={styles.tagClose}
                          tabIndex={-1}
                          aria-label={`Remove ${text}`}
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => removeTag(opt.value, e)}
                        >
                          <DismissRegular fontSize={8} />
                        </button>
                      )}
                    </span>
                  );
                })}
                {visibleTags.overflow > 0 && (
                  <span className={styles.tagOverflow}>+{visibleTags.overflow}</span>
                )}
                <input
                  ref={searchInputRef}
                  className={[styles.searchInput, size === "large" ? styles.searchInputLarge : undefined].filter(Boolean).join(" ")}
                  value={searchValue}
                  onChange={handleSearchChange}
                  onKeyDown={handleKeyDown}
                  placeholder={hasValue ? "" : (typeof placeholder === "string" ? placeholder : undefined)}
                  readOnly={readOnly}
                  style={{ width: searchValue ? `${searchValue.length + 1}ch` : undefined }}
                />
              </>
            )}
          </div>

          {/* Actions: clear, loading, chevron */}
          <div className={[styles.actions, actionsSizeClass].filter(Boolean).join(" ")}>
            {allowClear && hasValue && !disabled && !readOnly && (
              <button
                type="button"
                className={styles.actionBtn}
                tabIndex={-1}
                aria-label="Clear"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={handleClear}
              >
                {clearIcon ?? <DismissRegular fontSize={12} />}
              </button>
            )}
            {loading && (
              <span className={styles.spin}>
                <SpinnerRegular fontSize={14} />
              </span>
            )}
            {suffixIcon ?? (
              <span className={[styles.chevron, open ? styles.chevronOpen : undefined].filter(Boolean).join(" ")}>
                <ChevronDownRegular fontSize={14} />
              </span>
            )}
          </div>
        </div>

        {open && anchor && createPortal(
          <Menu
            items={menuItems}
            onDismiss={handleDismiss}
            anchor={anchor}
            minWidth={anchor.width}
            closing={closing}
            closeOnActionClick={!isMultiple}
          />,
          document.body,
        )}
      </>
    );
  },
);
