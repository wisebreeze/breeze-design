/**
 * BreezeOTPInput — one-time password / verification-code input.
 *
 * Renders a row of N independent cells (default 6), each showing a single
 * character. The user types into a hidden native <input> that owns focus and
 * the caret; the visible cells are a pure projection of its value. This keeps
 * mobile keyboards, paste, and IME working out of the box while giving full
 * control over the per-cell visual (border, focus ring, filled state, caret).
 *
 * Features:
 *   - Controlled (`value`) or uncontrolled (`defaultValue`).
 *   - `length` (default 6): number of cells.
 *   - `mask` (default false): render a dot instead of the typed char.
 *   - `type` ("numeric" | "alphanumeric" | "alpha"): input filter.
 *   - `size` ("small" | "medium" | "large"): cell size preset.
 *   - `status` ("default" | "success" | "warning" | "error"): border + halo.
 *   - `disabled`, `autoFocus`, `placeholder` (per-cell char).
 *   - Keyboard: ArrowLeft/Right move the caret, Backspace deletes + steps back,
 *     Delete clears the current cell, Home/End jump to start/end.
 *   - Paste: accepts a string up to `length` chars, filtered + uppercased as
 *     needed, fills from the start.
 *   - `onChange(value, info)`: fires on every change with `{ filled }` flag.
 *   - `onComplete(value)`: fires once when all cells are filled.
 *   - Forwards a ref to the hidden <input> (focus / select / value access).
 */

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ClipboardEvent as ReactClipboardEvent,
} from "react";
import { makeStyles, shorthands } from "@griffel/react";
import { breeze } from "./tokens";

// ── Types ─────────────────────────────────────────────────────────────

export type OTPSize = "small" | "medium" | "large";
export type OTPStatus = "default" | "success" | "warning" | "error";
export type OTPType = "numeric" | "alphanumeric" | "alpha";

export interface OTPChangeInfo {
  /** True when every cell is filled. */
  filled: boolean;
}

export interface OTPInputProps {
  /** Controlled value. */
  value?: string;
  /** Uncontrolled initial value. */
  defaultValue?: string;
  /** Number of cells. Default 6. */
  length?: number;
  /** Mask typed chars with a dot. Default false. */
  mask?: boolean;
  /** Input filter. Default "numeric". */
  type?: OTPType;
  /** Cell size preset. Default "medium". */
  size?: OTPSize;
  /** Validation status. Default "default". */
  status?: OTPStatus;
  /** Disable the input. */
  disabled?: boolean;
  /** Focus the input on mount. Default false. */
  autoFocus?: boolean;
  /** Per-cell placeholder char shown in empty cells. */
  placeholder?: string;
  /** Gap between cells in px. Default 8. */
  gap?: number;
  /** id for the hidden input. */
  id?: string;
  /** name for the hidden input (form submission). */
  name?: string;
  /** Accessible label for the hidden input. */
  label?: string;
  /** className for the root element. */
  className?: string;
  /** style for the root element. */
  style?: CSSProperties;
  /** Fires on every change. */
  onChange?: (value: string, info: OTPChangeInfo) => void;
  /** Fires once when all cells are filled. */
  onComplete?: (value: string) => void;
}

export interface OTPInputRef {
  focus: () => void;
  blur: () => void;
  select: () => void;
  clear: () => void;
}

// ── Constants ─────────────────────────────────────────────────────────

const CELL = 42;
const CELL_SM = 34;
const CELL_LG = 50;

const PATTERN: Record<OTPType, RegExp> = {
  numeric: /[0-9]/,
  alpha: /[a-zA-Z]/,
  alphanumeric: /[a-zA-Z0-9]/,
};

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    display: "inline-flex",
    position: "relative",
    alignItems: "center",
  },

  cell: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "var(--breeze-font-mono, var(--breeze-font))",
    fontWeight: breeze.weight.semibold,
    color: breeze.color.text,
    backgroundColor: breeze.color.surface,
    border: `1px solid ${breeze.color.stroke}`,
    borderRadius: breeze.radius.md,
    transitionProperty: "border-color, box-shadow, background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    userSelect: "none",
    cursor: "text",
  },

  // size variants
  sm: {
    width: `${CELL_SM}px`,
    height: `${CELL_SM}px`,
    fontSize: breeze.text.md,
  },
  md: {
    width: `${CELL}px`,
    height: `${CELL}px`,
    fontSize: breeze.text.lg,
  },
  lg: {
    width: `${CELL_LG}px`,
    height: `${CELL_LG}px`,
    fontSize: breeze.text.xl,
  },

  cellActive: {
    border: `1px solid ${breeze.color.brand}`,
    boxShadow: `0 0 0 3px ${breeze.color.brandSoft}`,
  },

  cellFilled: {
    border: `1px solid ${breeze.color.strokeStrong}`,
  },

  // status variants
  success: {
    border: `1px solid ${breeze.color.success}`,
  },
  warning: {
    border: `1px solid ${breeze.color.warning}`,
  },
  error: {
    border: `1px solid ${breeze.color.danger}`,
    boxShadow: `0 0 0 3px ${breeze.color.dangerSoft}`,
  },

  cellDisabled: {
    cursor: "not-allowed",
    opacity: "0.5",
    backgroundColor: breeze.color.surface2,
  },

  mask: {
    display: "block",
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    backgroundColor: breeze.color.text,
  },

  placeholder: {
    color: breeze.color.text3,
    fontWeight: breeze.weight.normal,
  },

  hiddenInput: {
    position: "absolute",
    top: "0",
    left: "0",
    width: "100%",
    height: "100%",
    opacity: "0",
    border: "none",
    background: "transparent",
    padding: "0",
    margin: "0",
    cursor: "text",
    ...shorthands.outline("none"),
    color: "transparent",
    caretColor: "transparent",
  },
});

// ── Component ─────────────────────────────────────────────────────────

export const OTPInput = forwardRef<OTPInputRef, OTPInputProps>(function OTPInput(
  {
    value,
    defaultValue = "",
    length = 6,
    mask = false,
    type = "numeric",
    size = "medium",
    status = "default",
    disabled = false,
    autoFocus = false,
    placeholder,
    gap = 8,
    id,
    name,
    label,
    className,
    style,
    onChange,
    onComplete,
  },
  ref,
) {
  const styles = useStyles();
  const inputRef = useRef<HTMLInputElement>(null);

  // Track real focus state of the hidden input so the active-cell highlight
  // only shows while the input is actually focused (clicked / tabbed into),
  // not permanently.
  const [focused, setFocused] = useState(false);
  // Caret position inside the hidden input, tracked so the active-cell ring
  // follows ArrowLeft/ArrowRight instead of always hugging the fill edge.
  const [caret, setCaret] = useState(0);

  // Controlled / uncontrolled value handling.
  const isControlled = value !== undefined;
  const [internal, setInternal] = useState(defaultValue);
  const current = isControlled ? value! : internal;

  // Track whether onComplete has already fired for the current filled value,
  // so it only fires once per complete entry (not on every keystroke after).
  const completedRef = useRef(false);

  // Clamp current to length.
  const safe = current.slice(0, length);

  // Filter + normalize a raw string according to `type`.
  const sanitize = useCallback(
    (raw: string): string => {
      const pattern = PATTERN[type];
      let out = "";
      for (const ch of raw) {
        if (pattern.test(ch)) {
          out += type === "numeric" ? ch : ch.toUpperCase();
          if (out.length >= length) break;
        }
      }
      return out;
    },
    [type, length],
  );

  const commit = useCallback(
    (next: string) => {
      const filled = next.length === length;
      if (!isControlled) setInternal(next);
      onChange?.(next, { filled });
      if (filled && !completedRef.current) {
        completedRef.current = true;
        onComplete?.(next);
      } else if (!filled) {
        completedRef.current = false;
      }
    },
    [isControlled, length, onChange, onComplete],
  );

  // Reset the completion latch when length / value identity changes so a
  // re-fill after a clear fires onComplete again.
  useEffect(() => {
    if (safe.length < length) completedRef.current = false;
  }, [safe.length, length]);

  // Auto-focus on mount.
  useEffect(() => {
    if (autoFocus && !disabled) inputRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Previous filled length, so a caret that was at the fill edge can follow it
  // forward; a caret the user moved with the arrows stays where it is.
  const prevFilledRef = useRef(safe.length);
  useEffect(() => {
    const prev = prevFilledRef.current;
    prevFilledRef.current = safe.length;
    const el = inputRef.current;
    if (!el || document.activeElement !== el) {
      setCaret(Math.min(safe.length, length));
      return;
    }
    const atOldEdge = (el.selectionStart ?? 0) >= prev;
    if (!atOldEdge) {
      // Caret is inside the filled region: leave it, just mirror it.
      setCaret(el.selectionStart ?? 0);
      return;
    }
    const pos = Math.min(safe.length, length);
    el.setSelectionRange(pos, pos);
    setCaret(pos);
  }, [safe, length]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      // React's input value already reflects the typed char(s); sanitize and
      // recommit. We always take the full new value (not just the diff) so
      // that autofill / IME composition that inserts multiple chars works.
      const next = sanitize(e.target.value);
      commit(next);
      // If controlled, force the DOM input back to the controlled value
      // (React won't do it because the user "typed" something).
      if (isControlled) e.target.value = current;
    },
    [sanitize, commit, isControlled, current],
  );

  // Move the caret to `target` and reflect it in the active cell. Focus is
  // moved to the hidden input first so arrows also work when the caret was
  // lost (e.g. after clicking a non-cell part of the control).
  const moveCaret = useCallback((target: number) => {
    const el = inputRef.current;
    if (!el) return;
    if (document.activeElement !== el) el.focus();
    const p = Math.max(0, Math.min(el.value.length, target));
    el.setSelectionRange(p, p);
    setCaret(p);
  }, []);

  const handleKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLInputElement>) => {
      const el = e.currentTarget;
      const pos = el.selectionStart ?? el.value.length;

      if (e.key === "Backspace") {
        // If the caret is at the end (typical), Backspace deletes the last
        // char. If it's in the middle, delete the char before the caret and
        // step the caret back.
        if (pos === 0) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        const v = el.value;
        const next = v.slice(0, Math.max(0, pos - 1)) + v.slice(pos);
        commit(sanitize(next));
        // Move caret back one after the DOM updates.
        requestAnimationFrame(() => {
          const np = Math.max(0, pos - 1);
          el.setSelectionRange(np, np);
          setCaret(np);
        });
        return;
      }

      if (e.key === "Delete") {
        e.preventDefault();
        const v = el.value;
        const next = v.slice(0, pos) + v.slice(pos + 1);
        commit(sanitize(next));
        requestAnimationFrame(() => {
          el.setSelectionRange(pos, pos);
          setCaret(pos);
        });
        return;
      }

      // Printable character: overwrite the cell under the caret and move on.
      // Handled here (rather than letting the native input rebuild the whole
      // string) so a caret placed on an earlier cell edits that cell only and
      // steps forward, instead of the edit jumping to the end.
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const ch = type === "numeric" ? e.key : e.key.toUpperCase();
        if (PATTERN[type].test(ch)) {
          e.preventDefault();
          const chars = safe.split("");
          chars[pos] = ch;
          commit(sanitize(chars.join("")));
          moveCaret(Math.min(pos + 1, el.value.length));
          return;
        }
      }

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        moveCaret(pos - 1);
        return;
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        moveCaret(pos + 1);
        return;
      }

      if (e.key === "Home") {
        e.preventDefault();
        moveCaret(0);
        return;
      }

      if (e.key === "End") {
        e.preventDefault();
        moveCaret(el.value.length);
        return;
      }
    },
    [commit, sanitize, moveCaret, safe, type],
  );

  // Keep the tracked caret in sync with user-driven selection changes
  // (mouse drag inside the hidden input, IME, etc.).
  const handleSelect = useCallback((e: React.SyntheticEvent<HTMLInputElement>) => {
    setCaret(e.currentTarget.selectionStart ?? 0);
  }, []);

  const handlePaste = useCallback(
    (e: ReactClipboardEvent<HTMLInputElement>) => {
      e.preventDefault();
      const text = e.clipboardData.getData("text");
      const next = sanitize(text);
      commit(next);
      // Place caret at the end of the pasted region.
      requestAnimationFrame(() => {
        const el = inputRef.current;
        if (!el) return;
        const np = Math.min(next.length, length);
        el.setSelectionRange(np, np);
      });
    },
    [sanitize, commit, length],
  );

  // Clicking a cell focuses the input and moves the caret to that cell.
  const handleCellClick = useCallback(
    (i: number) => {
      if (disabled) return;
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      // Place caret at cell i, but never beyond the filled length.
      const pos = Math.min(i, el.value.length);
      el.setSelectionRange(pos, pos);
      setCaret(pos);
    },
    [disabled],
  );

  // Expose imperative API.
  useImperativeHandle(
    ref,
    () => ({
      focus: () => inputRef.current?.focus(),
      blur: () => inputRef.current?.blur(),
      select: () => {
        const el = inputRef.current;
        if (el) el.setSelectionRange(0, el.value.length);
      },
      clear: () => commit(""),
    }),
    [commit],
  );

  const sizeClass = size === "small" ? styles.sm : size === "large" ? styles.lg : styles.md;
  const statusClass =
    status === "success"
      ? styles.success
      : status === "warning"
        ? styles.warning
        : status === "error"
          ? styles.error
          : "";

  const cells = useMemo(() => Array.from({ length }, (_, i) => i), [length]);

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      style={{ ...style, gap: `${gap}px` }}
    >
      {cells.map((i) => {
        const ch = safe[i] ?? "";
        // The ring sits on the caret cell. A caret beyond the filled chars
        // lands on the next empty cell; clamped so the last cell stands in
        // once the input is full.
        const caretIndex = Math.min(caret, length - 1);
        const isActive = focused && !disabled && i === caretIndex;
        const filled = ch !== "";
        const classes = [
          styles.cell,
          sizeClass,
          isActive ? styles.cellActive : "",
          filled && status === "default" ? styles.cellFilled : "",
          statusClass,
          disabled ? styles.cellDisabled : "",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <div
            key={i}
            className={classes}
            onClick={() => handleCellClick(i)}
            aria-hidden="true"
          >
            {filled ? (
              mask ? (
                <span className={styles.mask} />
              ) : (
                ch
              )
            ) : placeholder ? (
              <span className={styles.placeholder}>{placeholder}</span>
            ) : null}
          </div>
        );
      })}
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="text"
        inputMode={type === "numeric" ? "numeric" : "text"}
        autoComplete="one-time-code"
        value={current}
        disabled={disabled}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onSelect={handleSelect}
        onKeyUp={handleSelect}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={styles.hiddenInput}
        aria-label={label}
        maxLength={length}
        style={{ width: `${length * (size === "small" ? CELL_SM : size === "large" ? CELL_LG : CELL) + (length - 1) * gap}px` }}
      />
    </div>
  );
});
