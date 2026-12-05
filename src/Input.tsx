/**
 * BreezeInput — unified text input (single-line, multi-line, search).
 *
 * A self-contained input component covering all text-entry use cases:
 *
 *   - appearance: "filled" (default) | "outline" | "underline" | "none"
 *   - contentBefore / contentAfter: ReactNode slots (icons, suffixes)
 *   - prepend / append: aliases for contentBefore / contentAfter
 *   - size: "small" | "medium" (default) | "large"
 *   - clearable: shows a clear (×) button when the input has a value
 *   - status: "default" | "success" | "warning" | "error"
 *   - tip: small helper text below the input
 *   - showCount: show "n / maxLength" counter (requires maxLength)
 *   - countPlacement: "below" (default) | "bottom-right" — counter position
 *   - multiline: render a <textarea> instead of <input>
 *   - autoSize: (multiline only) grow to fit content, with height animation
 *   - minRows / maxRows: (multiline only) height bounds
 *   - search: search mode — shows search icon, clearable, onSearch on Enter
 *   - All native <input>/<textarea> props
 *
 * Password support:
 *   When type="password", a visibility toggle button (eye icon) is
 *   automatically appended. Clicking it switches between "password"
 *   (masked) and "text" (visible). Disable via showPasswordToggle={false}.
 *
 * Variants (mirroring Fluent UI):
 *   - filled   : tonal gray background, no border (default)
 *   - outline  : transparent background, 1px stroke border
 *   - underline: transparent background, bottom border only
 *   - none     : raw input, no styling (for custom wrappers)
 *
 * Status colors override the border/halo:
 *   - success: green border + green halo
 *   - warning: amber border + amber halo
 *   - error  : red border + red halo
 */

import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

export type InputAppearance = "filled" | "outline" | "underline" | "none";
export type InputSize = "small" | "medium" | "large";
export type InputStatus = "default" | "success" | "warning" | "error";

// Union of <input> and <textarea> HTML attributes — the component picks
// the right element based on the `multiline` prop.
type InputHTMLAttrs = InputHTMLAttributes<HTMLInputElement> &
  TextareaHTMLAttributes<HTMLTextAreaElement>;

/** Count a string by Unicode code points (an emoji counts once). */
function countCodePoints(value: string) {
  let n = 0;
  for (const _ of value) n += 1;
  return n;
}

/** Count the first `limit` code points as a string (surrogate-pair safe). */
function sliceCodePoints(value: string, limit: number) {
  if (countCodePoints(value) <= limit) return value;
  let out = "";
  let n = 0;
  for (const ch of value) {
    if (n >= limit) break;
    out += ch;
    n += 1;
  }
  return out;
}

export interface InputProps extends Omit<InputHTMLAttrs, "size" | "onChange" | "onInput"> {
  /** Visual style. Default "filled". */
  appearance?: InputAppearance;
  /** Element rendered before the input text (e.g. a search icon). */
  contentBefore?: ReactNode;
  /** Element rendered after the input text (e.g. a unit suffix "GB"). */
  contentAfter?: ReactNode;
  /** Alias for contentBefore. */
  prepend?: ReactNode;
  /** Alias for contentAfter. */
  append?: ReactNode;
  /** Size preset. */
  size?: InputSize;
  /** Show a clear (×) button when the input has a value. Default false. */
  clearable?: boolean;
  /** When type="password", show a visibility toggle button. Default true. */
  showPasswordToggle?: boolean;
  /** Validation status. Changes border + halo color. */
  status?: InputStatus;
  /** Small helper text below the input. Colored by status. */
  tip?: ReactNode;
  /** Show a "n / maxLength" counter. Requires maxLength. */
  showCount?: boolean;
  /**
   * How characters are counted against maxLength (both the native limit and
   * the counter). Default "codePoints", which counts an emoji or any other
   * astral character as one (UTF-16 `.length` would count it as two).
   *   - "codePoints": by Unicode code point (grapheme-unaware but emoji-safe)
   *   - "codeUnits" : plain string `.length` (surrogate pairs count as two)
   *   - (value: string) => number: custom counter, e.g. Intl.Segmenter for
   *     full grapheme clusters (skin tones, ZWJ families)
   */
  countBy?: "codePoints" | "codeUnits" | ((value: string) => number);
  /**
   * Where to render the character counter when `showCount` is on.
   * - "below" (default): below the input, right-aligned in the tip row.
   * - "bottom-right": overlaid inside the input's bottom-right corner.
   *   Best suited for `multiline` inputs; for single-line inputs the
   *   counter sits at the right edge and may overlap `contentAfter`.
   */
  countPlacement?: "below" | "bottom-right";
  /** Render a <textarea> instead of <input>. Default false. */
  multiline?: boolean;
  /** (multiline) Auto-grow to fit content, with height animation. Default false. */
  autoSize?: boolean;
  /** (multiline) Minimum rows (when autoSize is on). Default 2. */
  minRows?: number;
  /** (multiline) Maximum rows before scrolling kicks in. */
  maxRows?: number;
  /** (multiline) Fixed rows when autoSize is off. Default 4. */
  rows?: number;
  /** Search mode: shows search icon, clearable, onSearch fires on Enter. */
  search?: boolean;
  /** (search) Fired on Enter key. The current value is passed. */
  onSearch?: (value: string) => void;
  /** Fired when the value changes. Receives the new string value. */
  onChange?: (value: string) => void;
  /** Fired on every input event. Receives the new string value. */
  onInput?: (value: string) => void;
}

const useStyles = makeStyles({
  // ── Outer wrapper (input + tip) ──────────────────────────────────────
  outer: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    minWidth: "0",
    gap: "4px",
  },

  // ── Root wrapper (the input box itself) ──────────────────────────────
  root: {
    display: "flex",
    alignItems: "center",
    position: "relative",
    width: "100%",
    height: "100%",
    minWidth: "0",
    borderRadius: breeze.radius.md,
    transitionProperty: "background-color, border-color, box-shadow, height",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
  },
  // multiline mode: block layout, height animates
  rootMultiline: {
    display: "block",
    alignItems: "unset",
    transitionDuration: breeze.duration.normal,
  },

  // ── Sizes (single-line only) ─────────────────────────────────────────
  // minHeight ensures the input doesn't collapse below the size preset,
  // while height:100% on root lets it stretch to fill a taller parent
  // (e.g. when alignSelf:stretch is used in a toolbar).
  small: { minHeight: "28px" },
  medium: { minHeight: "32px" },
  large: { minHeight: "40px" },

  // ── Filled (default) ────────────────────────────────────────────────
  // Focus treatment is applied via inline style (see focusStyle in the
  // component body) to bypass Griffel specificity issues with :hover.
  filled: {
    backgroundColor: breeze.color.surface2,
    border: "1px solid transparent",
    ":hover": { backgroundColor: breeze.color.cardHover },
  },
  // ── Outline ──────────────────────────────────────────────────────────
  outline: {
    backgroundColor: "transparent",
    border: `1px solid ${breeze.color.stroke}`,
    ":hover": { border: `1px solid ${breeze.color.strokeStrong}` },
  },
  // ── Underline ────────────────────────────────────────────────────────
  underline: {
    backgroundColor: "transparent",
    borderRadius: "0",
    border: "none",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    ":hover": { borderBottom: `1px solid ${breeze.color.strokeStrong}` },
  },
  // ── None (raw) ───────────────────────────────────────────────────────
  none: {
    backgroundColor: "transparent",
    borderRadius: "0",
    border: "none",
  },

  // ── Status overrides (focus treatment is inline; these are kept for
  //    any future non-focus use) ────────────────────────────────────────
  statusSuccess: {},
  statusWarning: {},
  statusError: {},

  // ── Content slots ───────────────────────────────────────────────────
  before: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: "0",
    paddingLeft: "8px",
    color: breeze.color.text3,
  },
  after: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: "0",
    paddingRight: "8px",
    color: breeze.color.text3,
  },

  // ── Disabled state ──────────────────────────────────────────────────
  // Applied on the root wrapper. Dims the whole input (border + bg + text
  // + slots) and blocks interaction. cursor:not-allowed on the wrapper;
  // the native input is already disabled so it won't receive focus.
  disabled: {
    opacity: 0.5,
    cursor: "not-allowed",
    pointerEvents: "none",
  },

  // ── The native input ────────────────────────────────────────────────
  input: {
    flex: "1",
    minWidth: "0",
    height: "100%",
    border: "none",
    backgroundColor: "transparent",
    outline: "none",
    color: breeze.color.text,
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    "::placeholder": { color: breeze.color.text3, userSelect: "none" },
  },
  inputSmall: { paddingInline: "8px", fontSize: breeze.text.xs },
  inputMedium: { paddingInline: "12px" },
  inputLarge: { paddingInline: "16px", fontSize: breeze.text.base },
  inputHasBefore: { paddingLeft: "6px" },
  inputHasAfter: { paddingRight: "6px" },

  // ── The native textarea (multiline mode) ─────────────────────────────
  textarea: {
    display: "block",
    width: "100%",
    minWidth: "0",
    height: "100%",
    border: "none",
    backgroundColor: "transparent",
    outline: "none",
    color: breeze.color.text,
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    lineHeight: "20px",
    resize: "none",
    overflowY: "auto",
    overflowX: "hidden",
    scrollbarWidth: "thin",
    scrollbarColor: `${breeze.color.stroke} transparent`,
    "::placeholder": { color: breeze.color.text3, userSelect: "none" },
    padding: "8px 12px",
    "::-webkit-scrollbar": { width: "6px", background: "transparent" },
    "::-webkit-scrollbar-thumb": {
      backgroundColor: breeze.color.stroke,
      borderRadius: "3px",
    },
    "::-webkit-scrollbar-track": { background: "transparent" },
    "::-webkit-scrollbar-button": { display: "none", height: "0", width: "0" },
  },

  // ── Inline action buttons (clear, password toggle) ──────────────────
  actionBtn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: "0",
    width: "24px",
    height: "24px",
    marginInline: "2px",
    padding: "0",
    border: "none",
    borderRadius: breeze.radius.sm,
    backgroundColor: "transparent",
    color: breeze.color.text3,
    cursor: "pointer",
    transitionProperty: "background-color, color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": {
      backgroundColor: breeze.color.cardHover,
      color: breeze.color.text,
    },
  },

  // ── Tip + count row ────────────────────────────────────────────────
  tipRow: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: "8px",
  },
  tip: {
    fontSize: breeze.text.xs,
    lineHeight: "16px",
    color: breeze.color.text3,
  },
  tipSuccess: { color: breeze.color.success },
  tipWarning: { color: breeze.color.warning },
  tipError: { color: breeze.color.danger },
  count: {
    fontSize: breeze.text.xs,
    lineHeight: "16px",
    color: breeze.color.text3,
    flexShrink: 0,
    fontVariantNumeric: "tabular-nums",
  },
  countOver: { color: breeze.color.danger },
  // Counter overlaid inside the input's bottom-right corner.
  countOverlay: {
    position: "absolute",
    right: "8px",
    bottom: "4px",
    fontSize: breeze.text.xs,
    lineHeight: "16px",
    color: breeze.color.text3,
    fontVariantNumeric: "tabular-nums",
    pointerEvents: "none",
    userSelect: "none",
    backgroundColor: breeze.color.surface,
    paddingLeft: "4px",
    paddingRight: "2px",
    borderRadius: breeze.radius.sm,
  },
});

// MD3 (Material Symbols) icon paths — copied from the official icon set.
const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ color: breeze.color.text3 }}>
    <path d="M9.5 3a6.5 6.5 0 1 0 4.249 11.434l4.658 4.658a1 1 0 0 0 1.414-1.414l-4.658-4.658A6.5 6.5 0 0 0 9.5 3zm0 2a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z" fill="currentColor"/>
  </svg>
);

const EyeOpenIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" fill="currentColor"/>
  </svg>
);

const EyeOffIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M12 6.5c2.76 0 5 2.24 5 5 0 .51-.1 1-.24 1.46l3.06 3.06c1.39-1.23 2.49-2.77 3.18-4.52C21.27 7.11 17 4 12 4c-1.27 0-2.49.2-3.64.57l2.17 2.17c.47-.14.96-.24 1.47-.24zM2.71 3.16a.996.996 0 0 0 0 1.41l2.06 2.06A11.316 11.316 0 0 0 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l2.92 2.92a.996.996 0 1 0 1.41-1.41L3.84 3.16a.996.996 0 0 0-1.13 0zM12 16.5c-2.76 0-5-2.24-5-5 0-.77.19-1.5.53-2.14l1.55 1.55A2.5 2.5 0 0 0 9.5 12c0 1.38 1.12 2.5 2.5 2.5.77 0 1.47-.35 1.95-.9l1.55 1.55c-.64.34-1.37.35-2.5.35z" fill="currentColor"/>
  </svg>
);

const ClearIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <path d="M18.3 5.71 12 12l6.3 6.29-1.42 1.42L10.59 13.4l-6.29 6.31-1.42-1.41 6.31-6.3L2.88 5.71l1.42-1.42 6.29 6.31 6.3-6.31z" fill="currentColor"/>
  </svg>
);

const Input = forwardRef<
  HTMLInputElement | HTMLTextAreaElement,
  InputProps
>(function Input(
  {
    appearance = "filled",
    contentBefore,
    contentAfter,
    prepend,
    append,
    size = "medium",
    clearable = false,
    showPasswordToggle = true,
    status = "default",
    tip,
    showCount = false,
    countPlacement = "below",
    multiline = false,
    autoSize = false,
    minRows = 2,
    maxRows,
    rows = 4,
    search = false,
    onSearch,
    className,
    style,
    type,
    value,
    defaultValue,
    onChange,
    onInput,
    onKeyDown,
    disabled,
    readOnly,
    maxLength,
    countBy = "codePoints",
    ...rest
  },
  ref,
) {
  const styles = useStyles();
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState(false);
  const innerRef = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null);
  // Track the value for uncontrolled inputs (defaultValue) so showCount can
  // read the current length. Controlled inputs pass `value` directly.
  const [innerValue, setInnerValue] = useState<string>(
    typeof defaultValue === "string" ? defaultValue : "",
  );

  // Wrap the (value: string) => void callbacks into native event handlers.
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const raw = e.currentTarget.value;
      // Custom counting: clamp to maxLength by the chosen unit, then push the
      // clamped string back into the DOM so a half-typed emoji never sticks.
      const next = countBy !== "codeUnits" && maxLength !== undefined
        ? sliceCodePoints(raw, maxLength)
        : raw;
      if (next !== raw) e.currentTarget.value = next;
      setInnerValue(next);
      onChange?.(next);
    },
    [onChange, countBy, maxLength],
  );
  const handleInput = useCallback(
    (e: React.FormEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      onInput?.((e.target as HTMLInputElement | HTMLTextAreaElement).value);
    },
    [onInput],
  );

  // Combine forwarded ref + inner ref (for textarea height measurement).
  const setRefs = useCallback(
    (el: HTMLInputElement | HTMLTextAreaElement | null) => {
      innerRef.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref)
        (ref as React.MutableRefObject<HTMLInputElement | HTMLTextAreaElement | null>).current = el;
    },
    [ref],
  );

  // ── Search mode: force clearable + search icon + Enter callback ─────
  const isSearch = search;
  const effectiveClearable = clearable || isSearch;
  const before = contentBefore ?? prepend ?? (isSearch ? <SearchIcon /> : undefined);

  // ── Password toggle ─────────────────────────────────────────────────
  const isPassword = type === "password";
  const effectiveType =
    isPassword && showPasswordToggle && showPassword ? "text" : type;

  // ── Auto-size height (multiline only) ───────────────────────────────
  const [height, setHeight] = useState<string | undefined>(undefined);
  const measure = useCallback(() => {
    const el = innerRef.current;
    if (!el || !autoSize || !multiline) return;
    el.style.height = "auto";
    let h = el.scrollHeight;
    if (maxRows) {
      const lineHeight = 20;
      const maxH = maxRows * lineHeight + 16;
      h = Math.min(h, maxH);
    }
    el.style.height = "";
    setHeight(`${h}px`);
  }, [autoSize, maxRows, multiline]);

  useLayoutEffect(() => {
    measure();
  }, [value, measure]);

  useEffect(() => {
    if (!autoSize || !multiline) return;
    measure();
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [autoSize, multiline, measure]);

  // ── Classes ─────────────────────────────────────────────────────────
  const sizeClass =
    multiline ? undefined
    : size === "small" ? styles.small
    : size === "large" ? styles.large
    : styles.medium;
  const inputSizeClass =
    multiline ? undefined
    : size === "small" ? styles.inputSmall
    : size === "large" ? styles.inputLarge
    : styles.inputMedium;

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

  const classes = [
    styles.root,
    multiline && styles.rootMultiline,
    sizeClass,
    variantClass,
    statusClass,
    disabled && styles.disabled,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  // ── Action buttons ───────────────────────────────────────────────────
  const hasValue = value !== undefined && value !== null && value !== "";
  const showClearBtn = effectiveClearable && hasValue && !disabled && !readOnly;
  const showPwdToggle = isPassword && showPasswordToggle && !disabled;

  const handleClear = () => {
    const el = innerRef.current;
    if (!el) return;
    const setter = Object.getOwnPropertyDescriptor(
      el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
      "value",
    )?.set;
    setter?.call(el, "");
    el.dispatchEvent(new Event("input", { bubbles: true }));
    if (isSearch) onSearch?.("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    (onKeyDown as typeof handleKeyDown)?.(e);
    if (isSearch && e.key === "Enter" && !e.isDefaultPrevented()) {
      onSearch?.(e.currentTarget.value);
    }
  };

  // ── Tip + count ─────────────────────────────────────────────────────
  // Use the controlled value when provided, otherwise fall back to the
  // uncontrolled innerValue so the counter updates as the user types.
  const currentValue = value ?? innerValue;
  const count = (v: string) =>
    countBy === "codeUnits" ? v.length
    : countBy === "codePoints" ? countCodePoints(v)
    : countBy(v);
  const valueLength = typeof currentValue === "string" ? count(currentValue) : 0;
  const showCountRow = showCount && maxLength !== undefined && countPlacement === "below";
  const showCountOverlay = showCount && maxLength !== undefined && countPlacement === "bottom-right";
  const showTipRow = !!tip || showCountRow;

  const tipClass =
    status === "success" ? styles.tipSuccess
    : status === "warning" ? styles.tipWarning
    : status === "error" ? styles.tipError
    : styles.tip;

  const countOver = maxLength !== undefined && valueLength > maxLength;
  const countClass = [
    styles.count,
    countOver && styles.countOver,
  ]
    .filter(Boolean)
    .join(" ");
  const countOverlayClass = [
    styles.countOverlay,
    countOver && styles.countOver,
  ]
    .filter(Boolean)
    .join(" ");

  const after = contentAfter ?? append;

  // ── Focus style (inline) ────────────────────────────────────────────
  // Griffel's && inside :focus-within doesn't reliably beat :hover across
  // all class orderings, so a focused input with a leading icon could lose
  // its brand border when the cursor hovered the icon slot. Inline styles
  // have the highest priority and bypass CSS specificity entirely, so we
  // compute the focus treatment here and apply it on the root wrapper
  // whenever the input is focused (and not disabled / readOnly).
  const focusStyle: React.CSSProperties = {};
  if (focused && !disabled && !readOnly) {
    const focusColor =
      status === "success" ? breeze.color.success
      : status === "warning" ? breeze.color.warning
      : status === "error" ? breeze.color.danger
      : breeze.color.brand;
    const focusSoft =
      status === "success" ? breeze.color.successSoft
      : status === "warning" ? breeze.color.warningSoft
      : status === "error" ? breeze.color.dangerSoft
      : breeze.color.brandSoft;
    if (appearance === "underline") {
      focusStyle.borderBottom = `1px solid ${focusColor}`;
      focusStyle.boxShadow = `0 1px 0 0 ${focusColor}`;
    } else if (appearance !== "none") {
      focusStyle.border = `1px solid ${focusColor}`;
      focusStyle.boxShadow = `0 0 0 2px ${focusSoft}`;
      if (appearance === "filled") {
        focusStyle.backgroundColor = breeze.color.surface;
      }
    }
  }

  // ── Render ──────────────────────────────────────────────────────────
  // Merge internal focus handlers with any caller-supplied ones so that
  // `...rest` (which may carry onFocus/onBlur from a parent like Form) does
  // not clobber the internal setFocused state that drives the focus ring.
  const {
    onFocus: restOnFocus,
    onBlur: restOnBlur,
    ...restWithoutFocus
  } = rest;

  const sharedInputProps = {
    ref: setRefs,
    onChange: handleChange,
    onInput: handleInput,
    onKeyDown: handleKeyDown,
    disabled,
    readOnly,
    // Always controlled from the component's view of the value so the
    // code-point clamp applies in uncontrolled mode too.
    value: currentValue,
    // A native maxLength counts UTF-16 units, which would cut emoji in half
    // and fire before a code-point limit; enforce the limit ourselves instead.
    maxLength: countBy === "codeUnits" ? maxLength : undefined,
    onFocus: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setFocused(true);
      (restOnFocus as ((e: unknown) => void) | undefined)?.(e);
    },
    onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setFocused(false);
      (restOnBlur as ((e: unknown) => void) | undefined)?.(e);
    },
    ...restWithoutFocus,
  };

  return (
    <div className={styles.outer}>
      <div className={classes} style={{ ...style, ...focusStyle, height }}>
        {before && <span className={styles.before}>{before}</span>}
        {multiline ? (
          <textarea
            {...(sharedInputProps as TextareaHTMLAttributes<HTMLTextAreaElement>)}
            className={styles.textarea}
            rows={autoSize ? minRows : rows}
          />
        ) : (
          <input
            {...(sharedInputProps as InputHTMLAttributes<HTMLInputElement>)}
            type={effectiveType}
            className={[
              styles.input,
              inputSizeClass,
              before && styles.inputHasBefore,
              (after || showClearBtn || showPwdToggle) && styles.inputHasAfter,
            ]
              .filter(Boolean)
              .join(" ")}
          />
        )}
        {showPwdToggle && (
          <button
            type="button"
            className={styles.actionBtn}
            tabIndex={-1}
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((v) => !v)}
          >
            {showPassword ? <EyeOpenIcon /> : <EyeOffIcon />}
          </button>
        )}
        {showClearBtn && (
          <button
            type="button"
            className={styles.actionBtn}
            tabIndex={-1}
            aria-label="Clear"
            onClick={handleClear}
          >
            <ClearIcon />
          </button>
        )}
        {after && <span className={styles.after}>{after}</span>}
        {showCountOverlay && (
          <span className={countOverlayClass}>
            {valueLength} / {maxLength}
          </span>
        )}
      </div>
      {showTipRow && (
        <div className={styles.tipRow}>
          {tip ? <span className={tipClass}>{tip}</span> : <span />}
          {showCountRow && (
            <span className={countClass}>
              {valueLength} / {maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  );
});

// Attach InputAI as Input.AI for the namespaced API (Input.AI).
//
// Object.assign produces a real intersection type
//   ForwardRefExoticComponent<InputProps> & { AI: typeof InputAI }
// so the generated .d.ts correctly exposes Input.AI. The previous
// `as unknown as { AI: typeof InputAI }` cast was a runtime-only side
// effect — the .AI property existed at runtime but was dropped from
// type declarations, leaving consumers without Input.AI typing.
import { InputAI } from "./InputAI";
const CompoundedInput = Object.assign(Input, { AI: InputAI });
export { CompoundedInput as Input };
