/**
 * BreezeMentions — mention-aware text input with a caret-anchored dropdown.
 *
 * Built on top of Breeze Input (the editable field) and Breeze Menu (the
 * suggestion dropdown). When the user types a trigger prefix (default "@"),
 * a filtered list of options appears anchored to the caret. Picking an option
 * inserts "prefix + value + split" at the caret and closes the dropdown.
 *
 * Supports both single-line (<input>) and multi-line (<textarea>) modes; the
 * default is multi-line, matching the common chat/comment use case.
 *
 * Keyboard:
 *   - ArrowUp / ArrowDown : move the active highlight
 *   - Enter               : select the active option
 *   - Escape              : close the dropdown
 *
 * Usage:
 *   <Mentions
 *     options={[{ key: "alice", value: "alice", label: "Alice" }]}
 *     value={text}
 *     onChange={setText}
 *   />
 *
 * The dropdown is positioned at the caret via a mirror-div measurement
 * (getCaretCoordinates): a hidden div replicating the input's font/padding/
 * width renders the text up to the caret, and a trailing <span> is measured
 * to obtain viewport coordinates. This works for both <input> (single-line,
 * horizontal scroll) and <textarea> (wrapped lines, vertical scroll).
 */

import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { Input, type InputProps } from "./Input";
import { Menu, type MenuItem } from "./Menu";

// ── Types ─────────────────────────────────────────────────────────────

/** A single mention suggestion. Maps to a Menu action item. */
export interface MentionsOption {
  key: string;
  /** The value inserted into the text when this option is picked. */
  value: string;
  /** Display label. Defaults to `value` if omitted. */
  label?: string;
  /** Optional leading icon. */
  icon?: ReactNode;
  /** Disable this option (greyed out, not selectable). */
  disabled?: boolean;
}

export interface MentionsProps
  extends Omit<
    InputProps,
    | "onChange"
    | "onInput"
    | "search"
    | "onSearch"
    | "onSelect"
    | "multiline"
    | "value"
    | "defaultValue"
    | "prefix"
    | "onKeyDown"
    | "onBlur"
  > {
  /** Suggestion options. */
  options: MentionsOption[];
  /** Current text value (controlled). */
  value?: string;
  /** Initial text value (uncontrolled). Default "". */
  defaultValue?: string;
  /** Called with the new text whenever it changes (typing or pick). */
  onChange?: (value: string) => void;
  /** Called when an option is picked. Receives the option and the active prefix. */
  onSelect?: (option: MentionsOption, prefix: string) => void;
  /**
   * Called when the mention query changes (text typed after the prefix).
   * Use this to fetch async options. Receives the query and the active prefix.
   */
  onSearch?: (text: string, prefix: string) => void;
  /** Trigger prefix character(s). Each must be a single character. Default "@". */
  prefix?: string | string[];
  /** String inserted after a picked mention. Default " " (space). */
  split?: string;
  /** Render a <textarea> instead of <input>. Default true. */
  multiline?: boolean;
  /** Custom filter. Defaults to case-insensitive substring match on value/label. */
  filter?: (
    options: MentionsOption[],
    query: string,
    prefix: string,
  ) => MentionsOption[];
  /** Maximum items to show before scrolling. Default 8. */
  maxItems?: number;
  /** Fired on keydown. Receives the native keyboard event. */
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  /** Fired on blur. Receives the native focus event. */
  onBlur?: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}

const useStyles = makeStyles({
  root: {
    position: "relative",
    display: "block",
    width: "100%",
  },
});

// ── Caret coordinate measurement (mirror-div technique) ───────────────
//
// Clone the input's geometry into a hidden div, render the text up to the
// caret, append a trailing <span>, and measure the span's viewport position.
// The mirror is position:fixed at (0,0) so its getBoundingClientRect is in
// viewport coords unaffected by page scroll; the span's offset within the
// mirror equals the caret's offset within the input's content box. We then
// add the input's own rect and subtract its scrollTop/scrollLeft to get the
// visible caret position.

const MIRROR_PROPS = [
  "boxSizing", "width", "height",
  "overflowX", "overflowY",
  "borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth",
  "paddingTop", "paddingRight", "paddingBottom", "paddingLeft",
  "fontStyle", "fontVariant", "fontWeight", "fontStretch", "fontSize",
  "fontSizeAdjust", "lineHeight", "fontFamily",
  "textAlign", "textTransform", "textIndent", "textDecoration",
  "letterSpacing", "wordSpacing", "tabSize",
] as const;

function getCaretCoordinates(
  el: HTMLInputElement | HTMLTextAreaElement,
  position: number,
  multiline: boolean,
): { top: number; left: number; lineHeight: number } {
  const style = window.getComputedStyle(el);
  const mirror = document.createElement("div");
  const styleMap = style as unknown as Record<string, string>;
  const mirrorStyle = mirror.style as unknown as Record<string, string>;
  for (const p of MIRROR_PROPS) {
    mirrorStyle[p] = styleMap[p];
  }
  mirror.style.position = "fixed";
  mirror.style.top = "0";
  mirror.style.left = "0";
  mirror.style.visibility = "hidden";
  // pre-wrap for textarea (so wrapped lines match), pre for input (no wrap).
  mirror.style.whiteSpace = multiline ? "pre-wrap" : "pre";
  mirror.style.wordWrap = multiline ? "break-word" : "normal";

  document.body.appendChild(mirror);

  mirror.textContent = el.value.slice(0, position);

  const span = document.createElement("span");
  // Zero-width space so the span has a measurable rect even at EOF.
  span.textContent = el.value.slice(position) || "\u200b";
  mirror.appendChild(span);

  const spanRect = span.getBoundingClientRect();
  const lineHeight = parseFloat(style.lineHeight) || 20;

  document.body.removeChild(mirror);

  const rect = el.getBoundingClientRect();
  return {
    top: rect.top + spanRect.top - el.scrollTop,
    left: rect.left + spanRect.left - el.scrollLeft,
    lineHeight,
  };
}

// ── Trigger detection ─────────────────────────────────────────────────
//
// Walk backwards from the caret. Stop at the first whitespace (no mention).
// If a prefix char is found, check that it sits at a word boundary (start of
// text or preceded by whitespace) so "email@host" does not trigger. The
// query is the text between the prefix and the caret.

interface MentionMeasure {
  prefix: string;
  query: string;
  /** Index of the prefix char in the value. */
  start: number;
}

function detectMention(
  value: string,
  caret: number,
  prefixes: string[],
): MentionMeasure | null {
  for (let i = caret - 1; i >= 0; i--) {
    const ch = value[i];
    if (/\s/.test(ch)) return null;
    if (prefixes.includes(ch)) {
      const before = value[i - 1];
      if (i === 0 || /\s/.test(before)) {
        return { prefix: ch, query: value.slice(i + 1, caret), start: i };
      }
      return null;
    }
  }
  return null;
}

// ── Component ─────────────────────────────────────────────────────────

export const Mentions = forwardRef<
  HTMLInputElement | HTMLTextAreaElement,
  MentionsProps
>(function Mentions(
  {
    options,
    value: valueProp,
    defaultValue = "",
    onChange,
    onSelect,
    onSearch,
    prefix = "@",
    split = " ",
    multiline = true,
    filter,
    maxItems = 8,
    onKeyDown,
    onBlur,
    ...inputProps
  },
  ref,
) {
  const styles = useStyles();
  const prefixes = useMemo(
    () => (Array.isArray(prefix) ? prefix : [prefix]),
    [prefix],
  );

  // ── Controlled / uncontrolled value ────────────────────────────────
  const isControlled = valueProp !== undefined;
  const [internalValue, setInternalValue] = useState(defaultValue);
  const value = isControlled ? (valueProp as string) : internalValue;

  // ── Refs ───────────────────────────────────────────────────────────
  const inputRef = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null);
  const lastCaret = useRef(0);
  const lastSearch = useRef<{ prefix: string; query: string } | null>(null);
  const pendingCaret = useRef<number | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const openRef = useRef(false);

  // ── Open / close state ─────────────────────────────────────────────
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [anchor, setAnchor] = useState<{ top: number; left: number } | null>(
    null,
  );
  const [activeIndex, setActiveIndex] = useState(-1);
  const [measure, setMeasure] = useState<MentionMeasure | null>(null);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const setRefs = useCallback(
    (el: HTMLInputElement | HTMLTextAreaElement | null) => {
      inputRef.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref)
        (ref as React.MutableRefObject<HTMLInputElement | HTMLTextAreaElement | null>).current = el;
    },
    [ref],
  );

  const closeMenu = useCallback(() => {
    if (!openRef.current) return;
    setClosing(true);
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      setActiveIndex(-1);
      setMeasure(null);
      setAnchor(null);
      lastSearch.current = null;
      closeTimer.current = undefined;
    }, 120);
  }, []);

  // ── Trigger detection + caret measurement ──────────────────────────
  const evaluate = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    const caret = el.selectionStart ?? el.value.length;
    lastCaret.current = caret;
    const m = detectMention(el.value, caret, prefixes);
    if (m) {
      const prev = lastSearch.current;
      if (!prev || prev.prefix !== m.prefix || prev.query !== m.query) {
        lastSearch.current = { prefix: m.prefix, query: m.query };
        onSearch?.(m.query, m.prefix);
      }
      const coords = getCaretCoordinates(el, caret, multiline);
      setAnchor({ top: coords.top + coords.lineHeight, left: coords.left });
      setMeasure(m);
      setClosing(false);
      setOpen(true);
    } else {
      lastSearch.current = null;
      if (openRef.current) closeMenu();
      setMeasure(null);
    }
  }, [prefixes, onSearch, multiline, closeMenu]);

  // ── Filtered options ───────────────────────────────────────────────
  const filtered = useMemo(() => {
    if (!measure) return [];
    if (filter) return filter(options, measure.query, measure.prefix);
    const q = measure.query.toLowerCase();
    if (!q) return options;
    return options.filter((o) => {
      const hay = (o.value || o.label || "").toLowerCase();
      return hay.includes(q);
    });
  }, [options, measure, filter]);

  // Reset active index when the filtered list changes.
  useEffect(() => {
    setActiveIndex(-1);
  }, [filtered]);

  // ── Select an option ───────────────────────────────────────────────
  const selectOption = useCallback(
    (o: MentionsOption) => {
      if (o.disabled || !measure) return;
      const el = inputRef.current;
      if (!el) return;
      const caret = lastCaret.current;
      const before = el.value.slice(0, measure.start);
      const after = el.value.slice(caret);
      const insertion = `${measure.prefix}${o.value}${split}`;
      const next = before + insertion + after;
      const nextCaret = before.length + insertion.length;

      if (!isControlled) setInternalValue(next);
      onChange?.(next);
      onSelect?.(o, measure.prefix);

      // Defer caret restoration until after React commits the new value.
      pendingCaret.current = nextCaret;
      closeMenu();
    },
    [measure, split, isControlled, onChange, onSelect, closeMenu],
  );

  // ── Build menu items ───────────────────────────────────────────────
  const menuItems: MenuItem[] = useMemo(() => {
    const visible = filtered.slice(0, maxItems);
    return visible.map((o, i) => ({
      key: o.key,
      type: "action" as const,
      icon: o.icon,
      label: o.label ?? o.value,
      disabled: o.disabled,
      selected: i === activeIndex,
      onClick: () => selectOption(o),
    }));
  }, [filtered, maxItems, activeIndex, selectOption]);

  // ── Input event handlers ───────────────────────────────────────────
  const handleChange = useCallback(
    (v: string) => {
      if (!isControlled) setInternalValue(v);
      onChange?.(v);
      // The DOM value + selection are already updated by the browser when
      // onChange fires, so evaluate synchronously.
      evaluate();
    },
    [isControlled, onChange, evaluate],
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
              selectOption(o);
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
      onKeyDown?.(e);
    },
    [open, filtered, activeIndex, selectOption, closeMenu, onKeyDown],
  );

  const handleBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      // Delay closing so a click on a menu option registers before the menu
      // is torn down (the option's onClick fires on mouseup → click, which
      // happens after the input blurs on mousedown).
      window.setTimeout(() => {
        if (document.activeElement !== inputRef.current) {
          closeMenu();
        }
      }, 150);
      onBlur?.(e);
    },
    [closeMenu, onBlur],
  );

  // ── Re-evaluate on caret movement (mouse select, arrow keys) ───────
  // selectionchange covers all caret position changes including drag-select
  // and arrow-key navigation that don't fire onChange.
  useEffect(() => {
    const onSelectionChange = () => {
      const el = inputRef.current;
      if (!el) return;
      if (document.activeElement !== el) return;
      evaluate();
    };
    document.addEventListener("selectionchange", onSelectionChange);
    return () => document.removeEventListener("selectionchange", onSelectionChange);
  }, [evaluate]);

  // ── Keep the menu anchored to the caret on scroll / resize ─────────
  useEffect(() => {
    if (!open || !measure) return;
    const update = () => {
      if (closing) return;
      const el = inputRef.current;
      if (!el) return;
      const caret = lastCaret.current;
      const coords = getCaretCoordinates(el, caret, multiline);
      setAnchor({ top: coords.top + coords.lineHeight, left: coords.left });
    };
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [open, closing, measure, multiline]);

  // ── Restore caret after a pick (once the new value is committed) ───
  useLayoutEffect(() => {
    if (pendingCaret.current == null) return;
    const el = inputRef.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(pendingCaret.current, pendingCaret.current);
    pendingCaret.current = null;
  }, [value]);

  // ── Cleanup ────────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    };
  }, []);

  return (
    <div className={styles.root}>
      <Input
        {...inputProps}
        ref={setRefs}
        multiline={multiline}
        value={value}
        onChange={handleChange}
        // Input's onKeyDown/onBlur are intersections of <input> and <textarea>
        // handler types (InputHTMLAttributes & TextareaHTMLAttributes). A
        // single union-typed handler can't satisfy both, so cast through the
        // intersection shape.
        onKeyDown={handleKeyDown as unknown as NonNullable<React.ComponentProps<typeof Input>["onKeyDown"]>}
        onBlur={handleBlur as unknown as NonNullable<React.ComponentProps<typeof Input>["onBlur"]>}
      />
      {open && anchor && createPortal(
        <Menu
          items={menuItems}
          onDismiss={closeMenu}
          anchor={anchor}
          minWidth={220}
          closing={closing}
        />,
        document.body,
      )}
    </div>
  );
});
