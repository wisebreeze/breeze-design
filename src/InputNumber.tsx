/**
 * BreezeInputNumber — numeric input with step controls, built on Breeze Input.
 *
 * A controlled numeric field that wraps the Breeze Input (single-line) and
 * adds step buttons. By default the chevrons stack on the right; `dial` puts
 * a minus button on the left and a plus button on the right instead. The
 * component owns the numeric parsing / clamping / formatting logic; the
 * underlying Input only ever sees the formatted display string.
 *
 * Features:
 *   - Controlled (`value`) or uncontrolled (`defaultValue`).
 *   - `min` / `max` / `step` / `precision` bounds.
 *   - `keyboard` (default true): ArrowUp / ArrowDown step the value; the
 *     step amount respects the Shift modifier (×10) like native number inputs.
 *   - `changeOnWheel`: scroll to step the value.
 *   - `controls={false}` hides the step buttons; `controls={{ upIcon, downIcon }}`
 *     customises them.
 *   - `dial`: replace the stacked right-side chevrons with left − / right +.
 *   - `formatter` / `parser`: transform between the numeric value and the
 *     display string (e.g. currency, thousands separators, units).
 *   - `onStep(value, info)`: fired on every step (button, keyboard, wheel).
 *   - All Breeze Input props pass through (appearance, size, status,
 *     placeholder, prefix, suffix, contentBefore/After, etc.).
 *
 * The display value is held in a local string state so the user can type
 * intermediate (possibly invalid) text — e.g. "-" or "1." — without the
 * component fighting them. The value is committed (parsed + clamped) on blur
 * or Enter, and `onChange` fires only with a valid number (or null when empty).
 */

import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { Input, type InputProps } from "./Input";
import { AddRegular, MinusRegular, ChevronUpRegular, ChevronDownRegular } from "./icons";
import { breeze } from "./tokens";

// ── Types ─────────────────────────────────────────────────────────────

/** Custom step-button icons. */
export interface InputNumberControls {
  upIcon?: ReactNode;
  downIcon?: ReactNode;
}

export interface InputNumberProps
  extends Omit<
    InputProps,
    | "onChange"
    | "onInput"
    | "value"
    | "defaultValue"
    | "multiline"
    | "search"
    | "onSearch"
    | "type"
    | "inputMode"
  > {
  /** Current numeric value (controlled). */
  value?: number | null;
  /** Initial numeric value (uncontrolled). */
  defaultValue?: number | null;
  /** Minimum allowed value. */
  min?: number;
  /** Maximum allowed value. */
  max?: number;
  /** Step size for buttons / keyboard / wheel. Default 1. */
  step?: number;
  /** Number of decimal digits to enforce. If omitted, inferred from step. */
  precision?: number;
  /** Show the up/down step buttons. Default true. Pass an object to customise icons. */
  controls?: boolean | InputNumberControls;
  /** Use a dial layout: minus left of the value, plus right. Default false (stacked chevrons on the right). */
  dial?: boolean;
  /** Enable ArrowUp/ArrowDown to step the value. Default true. */
  keyboard?: boolean;
  /** Scroll wheel steps the value. Default false. */
  changeOnWheel?: boolean;
  /** Fired with the new numeric value (or null when cleared). */
  onChange?: (value: number | null) => void;
  /** Fired on every step (button click, keyboard, wheel). */
  onStep?: (value: number | null, info: { offset: number; typed: "up" | "down" | "keyboard" | "wheel" }) => void;
  /** Transform the numeric value into a display string. */
  formatter?: (value: number | null) => string;
  /** Parse the display string back into a number (or NaN if invalid). */
  parser?: (displayValue: string) => number;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  stepGroup: {
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    justifyContent: "center",
    alignSelf: "stretch",
    marginInlineEnd: "2px",
  },
  stepBtn: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "16px",
    height: "50%",
    minHeight: "10px",
    padding: 0,
    border: "none",
    backgroundColor: "transparent",
    color: breeze.color.text3,
    cursor: "pointer",
    transitionProperty: "color, background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": { color: breeze.color.text },
    ":active": { color: breeze.color.brand },
  },
  dialBtn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: "20px",
    height: "20px",
    padding: 0,
    border: "none",
    borderRadius: breeze.radius.sm,
    backgroundColor: "transparent",
    color: breeze.color.text3,
    cursor: "pointer",
    transitionProperty: "color, background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": { color: breeze.color.brand, backgroundColor: breeze.color.brandSoft },
    ":active": { color: breeze.color.brand, backgroundColor: breeze.color.brandSoft },
  },
  stepBtnDisabled: {
    cursor: "not-allowed",
    opacity: 0.4,
    pointerEvents: "none",
  },
});

// ── Helpers ───────────────────────────────────────────────────────────

/** Infer decimal precision from a step value (e.g. 0.01 → 2). */
function precisionFromStep(step: number): number {
  const s = String(step);
  const dot = s.indexOf(".");
  if (dot < 0) return 0;
  return s.length - dot - 1;
}

/** Clamp n into [min, max]; returns null if n is NaN. */
function clamp(n: number, min?: number, max?: number): number | null {
  if (Number.isNaN(n)) return null;
  let r = n;
  if (typeof min === "number" && !Number.isNaN(min)) r = Math.max(min, r);
  if (typeof max === "number" && !Number.isNaN(max)) r = Math.min(max, r);
  return r;
}

/** Round n to `digits` decimal places (avoids float drift like 0.1+0.2). */
function toPrecision(n: number, digits: number): number {
  if (digits <= 0) return Math.round(n);
  const f = Math.pow(10, digits);
  return Math.round(n * f) / f;
}

// ── Component ─────────────────────────────────────────────────────────

export const InputNumber = forwardRef<HTMLInputElement, InputNumberProps>(
  function InputNumber(
    {
      value: valueProp,
      defaultValue = null,
      min,
      max,
      step = 1,
      precision,
      controls = true,
      dial = false,
      keyboard = true,
      changeOnWheel = false,
      onChange,
      onStep,
      formatter,
      parser,
      disabled,
      readOnly,
      onKeyDown,
      onBlur,
      onFocus,
      contentBefore,
      prepend,
      contentAfter,
      append,
      ...inputProps
    },
    ref,
  ) {
    const styles = useStyles();
    const innerRef = useRef<HTMLInputElement | null>(null);

    // Combine forwarded ref + inner ref.
    const setRefs = useCallback(
      (el: HTMLInputElement | null) => {
        innerRef.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref)
          (ref as React.MutableRefObject<HTMLInputElement | null>).current = el;
      },
      [ref],
    );

    const isControlled = valueProp !== undefined;
    const digits = precision ?? precisionFromStep(step);

    // ── Internal numeric value (for uncontrolled mode) ────────────────
    const [internalValue, setInternalValue] = useState<number | null>(defaultValue);
    const rawValue = isControlled ? valueProp : internalValue;

    // ── Display string state ──────────────────────────────────────────
    // The user can type intermediate invalid text ("-", "1.", "") so we keep
    // a local display string that is only re-synced from the numeric value
    // when the value changes externally (controlled) or after commit.
    const formatValue = useCallback(
      (n: number | null): string => {
        if (n === null || Number.isNaN(n)) return "";
        const rounded = toPrecision(n, digits);
        if (formatter) return formatter(rounded);
        return String(rounded);
      },
      [digits, formatter],
    );

    const parseValue = useCallback(
      (s: string): number => {
        if (parser) return parser(s);
        const trimmed = s.trim();
        if (trimmed === "" || trimmed === "-" || trimmed === "." || trimmed === "-.") return NaN;
        return Number(trimmed);
      },
      [parser],
    );

    const [display, setDisplay] = useState<string>(() => formatValue(rawValue));

    // Sync display when the external value changes (controlled mode) or on
    // first mount. We do NOT resync on every render — only when the numeric
    // value actually differs from what the display currently represents,
    // so the user's in-progress typing is preserved.
    const lastCommittedRef = useRef<number | null>(rawValue);
    useEffect(() => {
      if (isControlled && valueProp !== lastCommittedRef.current) {
        lastCommittedRef.current = valueProp;
        setDisplay(formatValue(valueProp));
      }
    }, [valueProp, isControlled, formatValue]);

    // ── Commit: parse display → clamp → propagate ─────────────────────
    const commit = useCallback(
      (currentDisplay: string): number | null => {
        const parsed = parseValue(currentDisplay);
        let next: number | null;
        if (Number.isNaN(parsed)) {
          // Empty or invalid → treat as null (clear).
          next = currentDisplay.trim() === "" ? null : clamp(rawValue ?? 0, min, max);
        } else {
          next = clamp(parsed, min, max);
          if (next !== null) next = toPrecision(next, digits);
        }
        const formatted = formatValue(next);
        setDisplay(formatted);
        lastCommittedRef.current = next;
        if (!isControlled) setInternalValue(next);
        if (onChange && next !== rawValue) onChange(next);
        return next;
      },
      [parseValue, clamp, min, max, digits, formatValue, isControlled, onChange, rawValue],
    );

    // ── Step logic ────────────────────────────────────────────────────
    const stepValue = useCallback(
      (offset: number, typed: "up" | "down" | "keyboard" | "wheel"): number | null => {
        const base = rawValue ?? 0;
        // Start from the current numeric value if the display is dirty and
        // parses cleanly; otherwise fall back to the committed value.
        let current = base;
        const parsedDisplay = parseValue(display);
        if (!Number.isNaN(parsedDisplay)) current = parsedDisplay;

        let next = current + offset;
        next = toPrecision(next, digits);
        next = clamp(next, min, max) ?? next;
        if (next === rawValue) return rawValue; // no change (e.g. at boundary)

        const formatted = formatValue(next);
        setDisplay(formatted);
        lastCommittedRef.current = next;
        if (!isControlled) setInternalValue(next);
        if (onChange) onChange(next);
        if (onStep) onStep(next, { offset, typed });
        return next;
      },
      [rawValue, parseValue, display, digits, clamp, min, max, formatValue, isControlled, onChange, onStep],
    );

    // ── Event handlers ────────────────────────────────────────────────
    const handleChange = useCallback(
      (v: string) => {
        // Allow free typing; do not commit here.
        setDisplay(v);
      },
      [],
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (keyboard && !disabled && !readOnly) {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            const factor = e.shiftKey ? 10 : 1;
            stepValue(step * factor, "keyboard");
            return;
          }
          if (e.key === "ArrowDown") {
            e.preventDefault();
            const factor = e.shiftKey ? 10 : 1;
            stepValue(-step * factor, "keyboard");
            return;
          }
          if (e.key === "Enter") {
            commit(display);
            return;
          }
        }
        onKeyDown?.(e as unknown as React.KeyboardEvent<HTMLInputElement>);
      },
      [keyboard, disabled, readOnly, step, stepValue, commit, display, onKeyDown],
    );

    const handleBlur = useCallback(
      (e: React.FocusEvent<HTMLInputElement>) => {
        commit(display);
        onBlur?.(e as unknown as React.FocusEvent<HTMLInputElement>);
      },
      [commit, display, onBlur],
    );

    const handleFocus = useCallback(
      (e: React.FocusEvent<HTMLInputElement>) => {
        onFocus?.(e as unknown as React.FocusEvent<HTMLInputElement>);
      },
      [onFocus],
    );

    const handleWheel = useCallback(
      (e: React.WheelEvent<HTMLInputElement>) => {
        if (!changeOnWheel || disabled || readOnly) return;
        e.preventDefault();
        const dir = e.deltaY < 0 ? 1 : -1;
        stepValue(step * dir, "wheel");
      },
      [changeOnWheel, disabled, readOnly, step, stepValue],
    );

    // ── Step buttons ──────────────────────────────────────────────────
    const showControls = controls !== false;
    const controlsObj = typeof controls === "object" ? controls : {};
    const upDisabled = disabled || readOnly || (typeof max === "number" && rawValue !== null && rawValue >= max);
    const downDisabled = disabled || readOnly || (typeof min === "number" && rawValue !== null && rawValue <= min);
    const callerBefore = contentBefore ?? prepend;
    const callerAfter = contentAfter ?? append;

    // Default: stacked chevrons on the right, exactly like a native number
    // field. `dial` opts into minus-left / plus-right around the value.
    let before: ReactNode = callerBefore;
    let after: ReactNode = callerAfter;

    if (showControls && dial) {
      const downBtn = (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Decrease value"
          className={`${styles.dialBtn}${downDisabled ? ` ${styles.stepBtnDisabled}` : ""}`}
          disabled={downDisabled}
          onMouseDown={(e) => {
            // Prevent the input from blurring when the button is pressed.
            e.preventDefault();
            if (!downDisabled) stepValue(-step, "down");
          }}
        >
          {controlsObj.downIcon ?? <MinusRegular fontSize={12} />}
        </button>
      );
      const upBtn = (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Increase value"
          className={`${styles.dialBtn}${upDisabled ? ` ${styles.stepBtnDisabled}` : ""}`}
          disabled={upDisabled}
          onMouseDown={(e) => {
            e.preventDefault();
            if (!upDisabled) stepValue(step, "up");
          }}
        >
          {controlsObj.upIcon ?? <AddRegular fontSize={12} />}
        </button>
      );
      before = callerBefore ? <>{downBtn}{callerBefore}</> : downBtn;
      after = callerAfter ? <>{callerAfter}{upBtn}</> : upBtn;
    } else if (showControls) {
      const stepGroup = (
        <div className={styles.stepGroup}>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Increase value"
            className={`${styles.stepBtn}${upDisabled ? ` ${styles.stepBtnDisabled}` : ""}`}
            disabled={upDisabled}
            onMouseDown={(e) => {
              e.preventDefault();
              if (!upDisabled) stepValue(step, "up");
            }}
          >
            {controlsObj.upIcon ?? <ChevronUpRegular fontSize={10} />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Decrease value"
            className={`${styles.stepBtn}${downDisabled ? ` ${styles.stepBtnDisabled}` : ""}`}
            disabled={downDisabled}
            onMouseDown={(e) => {
              e.preventDefault();
              if (!downDisabled) stepValue(-step, "down");
            }}
          >
            {controlsObj.downIcon ?? <ChevronDownRegular fontSize={10} />}
          </button>
        </div>
      );
      after = callerAfter ? <>{stepGroup}{callerAfter}</> : stepGroup;
    }

    // ── inputMode for mobile numeric keyboards ───────────────────────
    const inputMode = digits > 0 ? "decimal" : "numeric";

    return (
      <Input
        {...inputProps}
        ref={setRefs}
        type="text"
        inputMode={inputMode}
        autoComplete="off"
        value={display}
        onChange={handleChange}
        onKeyDown={handleKeyDown as unknown as NonNullable<React.ComponentProps<typeof Input>["onKeyDown"]>}
        onBlur={handleBlur as unknown as NonNullable<React.ComponentProps<typeof Input>["onBlur"]>}
        onFocus={handleFocus as unknown as NonNullable<React.ComponentProps<typeof Input>["onFocus"]>}
        onWheel={handleWheel as unknown as NonNullable<React.ComponentProps<typeof Input>["onWheel"]>}
        disabled={disabled}
        readOnly={readOnly}
        contentBefore={before}
        contentAfter={after}
      />
    );
  },
);
