/**
 * BreezeOTPInput — one-time password / verification-code input.
 *
 * Renders a row of N independent `<input>` cells, one per character. Each
 * cell owns its own focus, so moving between cells (typing, ArrowLeft/Right,
 * Backspace, clicking) is plain DOM focus instead of a hidden caret the
 * cells have to guess at. Paste, mobile one-time-code autofill and IME still
 * work because each cell is a real input.
 *
 * Features:
 *   - Controlled (`value`) or uncontrolled (`defaultValue`).
 *   - `length` (default 6): number of cells.
 *   - `mask` (default false): render a dot instead of the typed char.
 *   - `type` ("numeric" | "alphanumeric" | "alpha"): input filter.
 *   - `size` ("small" | "medium" | "large"): cell size preset.
 *   - `status` ("default" | "success" | "warning" | "error"): border + halo.
 *   - `disabled`, `autoFocus`, `placeholder` (per-cell char).
 *   - Keyboard: ArrowLeft/Right move focus, Backspace clears + steps back,
 *     Delete clears the current cell, Home/End jump to first/last cell.
 *   - Paste: accepts a string up to `length` chars, filtered + uppercased as
 *     needed, fills from the first cell and focuses the cell after it.
 *   - `onChange(value, info)`: fires on every change with `{ filled }` flag.
 *   - `onComplete(value)`: fires once when all cells are filled.
 *   - Forwards a ref to the first cell's <input> (focus / value access).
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
  type ChangeEvent as ReactChangeEvent,
  type ClipboardEvent as ReactClipboardEvent,
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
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
  /** Cell size. Default "medium". */
  size?: OTPSize;
  /** Validation state. */
  status?: OTPStatus;
  disabled?: boolean;
  autoFocus?: boolean;
  placeholder?: string;
  /** Gap between cells in px. Default 8. */
  gap?: number;
  id?: string;
  name?: string;
  /** Accessible label / group name. */
  label?: string;
  className?: string;
  style?: CSSProperties;
  onChange?: (value: string, info: OTPChangeInfo) => void;
  onComplete?: (value: string) => void;
}

export interface OTPInputRef {
  focus: () => void;
  blur: () => void;
  select: () => void;
  /** Clear every cell and focus the first one. */
  clear: () => void;
  /** The first cell's input element. */
  input: HTMLInputElement | null;
}

const CELL = 42;
const CELL_SM = 34;
const CELL_LG = 50;

const PATTERN: Record<OTPType, RegExp> = {
  numeric: /[0-9]/,
  alpha: /[a-zA-Z]/,
  alphanumeric: /[a-zA-Z0-9]/,
};

const normalize = (ch: string, type: OTPType) =>
  PATTERN[type].test(ch) ? (type === "numeric" ? ch : ch.toUpperCase()) : "";

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    display: "inline-flex",
    alignItems: "center",
    fontFamily: breeze.font.family,
  },
  cell: {
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    color: breeze.color.text,
    fontSize: breeze.text.md,
    backgroundColor: breeze.color.surface,
    borderRadius: breeze.radius.sm,
    border: `1px solid ${breeze.color.stroke}`,
    fontFamily: breeze.font.family,
    ...shorthands.padding("0"),
    ...shorthands.outline("none"),
    transitionProperty: "border-color, box-shadow",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    // Filled look is driven by the value, not :placeholder-shown, so a
    // masked cell keeps the solid border.
    "::placeholder": { color: breeze.color.text3, opacity: 1 },
    ":focus": {
      border: `1px solid ${breeze.color.brand}`,
      boxShadow: `0 0 0 3px ${breeze.color.brandSoft}`,
      outline: "none",
    },
  },
  sm: { width: `${CELL_SM}px`, height: `${CELL_SM}px`, fontSize: breeze.text.sm },
  md: { width: `${CELL}px`, height: `${CELL}px`, fontSize: breeze.text.lg },
  lg: { width: `${CELL_LG}px`, height: `${CELL_LG}px`, fontSize: breeze.text.xl },
  filled: { border: `1px solid ${breeze.color.strokeStrong}` },
  disabled: { opacity: 0.5, cursor: "not-allowed" },
  success: { border: `1px solid ${breeze.color.success}`, ":focus": { border: `1px solid ${breeze.color.success}`, boxShadow: `0 0 0 3px ${breeze.color.successSoft}` } },
  warning: { border: `1px solid ${breeze.color.warning}`, ":focus": { border: `1px solid ${breeze.color.warning}`, boxShadow: `0 0 0 3px ${breeze.color.warningSoft}` } },
  error: { border: `1px solid ${breeze.color.danger}`, ":focus": { border: `1px solid ${breeze.color.danger}`, boxShadow: `0 0 0 3px ${breeze.color.dangerSoft}` } },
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
  const cellRefs = useRef<(HTMLInputElement | null)[]>([]);

  const isControlled = value !== undefined;
  const [internal, setInternal] = useState(defaultValue);
  const current = (isControlled ? value! : internal).slice(0, length);

  // The completed latch resets as soon as the value drops below full length.
  const completedRef = useRef(false);

  // Per-cell characters; a gap in the middle is represented by "" so a typed
  // cell can be cleared without shifting the following characters.
  const chars = useMemo(
    () => Array.from({ length }, (_, i) => current[i] ?? ""),
    [current, length],
  );

  const commitChars = useCallback(
    (next: string[]) => {
      const out = next.join("").slice(0, length);
      if (!isControlled) setInternal(out);
      const filled = out.length === length;
      onChange?.(out, { filled });
      if (filled && !completedRef.current) {
        completedRef.current = true;
        onComplete?.(out);
      } else if (!filled) {
        completedRef.current = false;
      }
    },
    [isControlled, length, onChange, onComplete],
  );

  const focusCell = useCallback((i: number) => {
    const el = cellRefs.current[Math.max(0, Math.min(length - 1, i))];
    el?.focus();
    el?.select();
  }, [length]);

  useEffect(() => {
    if (autoFocus && !disabled) cellRefs.current[0]?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (i: number) => (e: ReactChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (!raw) {
      const next = [...chars];
      next[i] = "";
      commitChars(next);
      return;
    }
    // Typing one char (or IME committing several): spread them forward from
    // this cell, the way fast typing across cells behaves.
    const incoming = Array.from(raw).map((c) => normalize(c, type)).filter(Boolean);
    if (incoming.length === 0) return;
    const next = [...chars];
    let cursor = i;
    for (const ch of incoming) {
      if (cursor >= length) break;
      next[cursor] = ch;
      cursor += 1;
    }
    commitChars(next);
    focusCell(Math.min(cursor, length - 1));
  };

  const handleKeyDown = (i: number) => (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusCell(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focusCell(i + 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusCell(0);
    } else if (e.key === "End") {
      e.preventDefault();
      focusCell(length - 1);
    } else if (e.key === "Backspace") {
      if (chars[i]) {
        const next = [...chars];
        next[i] = "";
        commitChars(next);
      } else {
        focusCell(i - 1);
      }
    } else if (e.key === "Delete") {
      e.preventDefault();
      const next = [...chars];
      next[i] = "";
      commitChars(next);
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Replace this cell and step forward, overriding any :focus selection.
      const ch = normalize(e.key, type);
      if (ch) {
        e.preventDefault();
        const next = [...chars];
        next[i] = ch;
        commitChars(next);
        focusCell(i + 1);
      }
    }
  };

  const handlePaste = (i: number) => (e: ReactClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const incoming = Array.from(e.clipboardData.getData("text"))
      .map((c) => normalize(c, type))
      .filter(Boolean);
    if (incoming.length === 0) return;
    const next = [...chars];
    let cursor = i;
    for (const ch of incoming) {
      if (cursor >= length) break;
      next[cursor] = ch;
      cursor += 1;
    }
    commitChars(next);
    focusCell(Math.min(cursor, length - 1));
  };

  // Selecting a cell's content on focus means the next keystroke replaces it.
  const handleFocus = (e: ReactFocusEvent<HTMLInputElement>) => e.currentTarget.select();

  useImperativeHandle(
    ref,
    () => ({
      focus: () => cellRefs.current[0]?.focus(),
      blur: () => cellRefs.current.forEach((el) => el?.blur()),
      select: () => cellRefs.current[0]?.select(),
      clear: () => {
        commitChars(new Array(length).fill(""));
        cellRefs.current[0]?.focus();
      },
      input: cellRefs.current[0] ?? null,
    }),
    [commitChars, length],
  );

  const sizeClass = size === "small" ? styles.sm : size === "large" ? styles.lg : styles.md;
  const statusClass =
    status === "success" ? styles.success
    : status === "warning" ? styles.warning
    : status === "error" ? styles.error
    : undefined;

  return (
    <div
      role="group"
      aria-label={label}
      className={[styles.root, className].filter(Boolean).join(" ")}
      style={{ ...style, gap: `${gap}px` }}
    >
      {Array.from({ length }, (_, i) => {
        const ch = chars[i];
        const classes = [
          styles.cell,
          sizeClass,
          // Status wins over the filled border, so an error stays red.
          ch && !statusClass ? styles.filled : undefined,
          statusClass,
          disabled ? styles.disabled : undefined,
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <input
            key={i}
            ref={(el) => { cellRefs.current[i] = el; }}
            id={i === 0 ? id : undefined}
            name={i === 0 ? name : undefined}
            className={classes}
            type="text"
            inputMode={type === "numeric" ? "numeric" : "text"}
            autoComplete={i === 0 ? "one-time-code" : "off"}
            value={ch ? (mask ? "•" : ch) : ""}
            placeholder={placeholder}
            maxLength={1}
            disabled={disabled}
            aria-label={label ? `${label} ${i + 1}` : `Digit ${i + 1}`}
            onChange={handleChange(i)}
            onKeyDown={handleKeyDown(i)}
            onPaste={handlePaste(i)}
            onFocus={handleFocus}
          />
        );
      })}
    </div>
  );
});
