/**
 * BreezeSlider — range slider with brand fill, multiple thumbs, marks and
 * tooltips.
 *
 * Features:
 *   - Single value, or a multi-thumb range (`range` + `value: number[]`).
 *   - Horizontal or vertical (`orientation`); `reverse` flips the value
 *     direction without touching the value itself.
 *   - `addable` range sliders insert a new thumb when the empty track is
 *     clicked and released, up to `maxThumbs`.
 *   - Individual thumbs can be frozen with `disabledThumbs` (sorted index).
 *   - `tooltip` shows the value above (horizontal) or beside (vertical) the
 *     active thumb.
 *   - `marks` renders named ticks plus text labels under / right of track.
 *   - Automatic step dots when `step` splits the range into 2–20 intervals
 *     (suppressed when `marks` is set).
 *   - Keyboard on the focused track: arrows (±step), PageUp/Down (±step×10),
 *     Home/End. The operation targets the last hovered/dragged thumb.
 *
 * Usage:
 *   <Slider value={42} onChange={setVal} />
 *
 *   <Slider range value={[20, 80]} onChange={setRange} tooltip />
 *
 *   <Slider range addable value={prices} onChange={setPrices} maxThumbs={4} />
 *
 *   <Slider
 *     orientation="vertical"
 *     length={200}
 *     reverse
 *     value={v}
 *     onChange={setV}
 *     marks={{ 0: "0°", 50: "50°", 100: "100°" }}
 *   />
 */

import {
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    rowGap: "6px",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: "8px",
  },
  label: {
    fontSize: breeze.text.sm,
    color: breeze.color.text2,
    fontWeight: breeze.weight.medium,
    userSelect: "none",
  },
  value: {
    fontSize: breeze.text.sm,
    color: breeze.color.text,
    fontWeight: breeze.weight.semibold,
    fontVariantNumeric: "tabular-nums",
    userSelect: "none",
  },
  // Full hit area and the positioning context for track, thumbs, ticks and
  // tooltips. `touchAction: none` keeps vertical drags from scrolling.
  trackWrapper: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    touchAction: "none",
    outline: "none",
    "&:focus-visible": {
      outline: "none",
    },
  },
  trackWrapperDisabled: {
    cursor: "default",
    opacity: 0.4,
  },
  track: {
    position: "relative",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.surface2,
    overflow: "hidden",
  },
  fill: {
    position: "absolute",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.brand,
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
  },
  thumb: {
    position: "absolute",
    boxSizing: "border-box",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.elevated,
    border: `2px solid ${breeze.color.brand}`,
    cursor: "grab",
    transitionProperty: "width, height, border-color, box-shadow",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    "&:active": {
      cursor: "grabbing",
    },
  },
  thumbDragging: {
    cursor: "grabbing",
  },
  // A frozen thumb sits on top of the draggable ones: when values collide,
  // the "locked" ring must stay visible instead of being covered by a thumb
  // that was dragged onto it. Layer order is applied inline (z-index 3) so
  // it does not depend on Griffel's atomic class order.
  thumbDisabled: {
    cursor: "not-allowed",
    // Pointer events fall through to whatever sits underneath: when a
    // draggable thumb is parked on the same value, it stays grabbable even
    // though the locked ring is drawn above it.
    pointerEvents: "none",
    border: `2px solid ${breeze.color.strokeStrong}`,
    backgroundColor: breeze.color.surface2,
    opacity: 0.7,
  },
  // Automatic step dots / lines, drawn on top of the fill.
  tickDot: {
    position: "absolute",
    width: "4px",
    height: "4px",
    borderRadius: breeze.radius.full,
    opacity: 0.9,
    transform: "translate(-50%, -50%)",
    pointerEvents: "none",
  },
  tickLineH: {
    position: "absolute",
    top: "0",
    height: "100%",
    width: "2px",
    opacity: 0.8,
    transform: "translateX(-50%)",
    pointerEvents: "none",
  },
  tickLineV: {
    position: "absolute",
    left: "0",
    width: "100%",
    height: "2px",
    opacity: 0.8,
    transform: "translateY(-50%)",
    pointerEvents: "none",
  },
  // Named marks: a rule on the track plus a text label outside it.
  markLineH: {
    position: "absolute",
    top: "0",
    height: "100%",
    width: "2px",
    backgroundColor: breeze.color.text3,
    opacity: 0.55,
    transform: "translateX(-50%)",
    pointerEvents: "none",
  },
  markLineV: {
    position: "absolute",
    left: "0",
    width: "100%",
    height: "2px",
    backgroundColor: breeze.color.text3,
    opacity: 0.55,
    transform: "translateY(-50%)",
    pointerEvents: "none",
  },
  markLabelH: {
    position: "absolute",
    top: "calc(100% + 6px)",
    transform: "translateX(-50%)",
    fontSize: breeze.text.xs,
    color: breeze.color.text3,
    whiteSpace: "nowrap",
    pointerEvents: "none",
  },
  markLabelV: {
    position: "absolute",
    left: "calc(100% + 8px)",
    transform: "translateY(-50%)",
    fontSize: breeze.text.xs,
    color: breeze.color.text3,
    whiteSpace: "nowrap",
    pointerEvents: "none",
  },
  tooltip: {
    position: "absolute",
    zIndex: 5,
    padding: "2px 6px",
    borderRadius: breeze.radius.sm,
    backgroundColor: breeze.color.text,
    color: breeze.color.surface,
    fontSize: breeze.text.xs,
    fontWeight: breeze.weight.medium,
    fontVariantNumeric: "tabular-nums",
    whiteSpace: "nowrap",
    pointerEvents: "none",
  },
  tooltipH: {
    transform: "translate(-50%, -100%)",
  },
  tooltipV: {
    transform: "translate(0, -50%)",
  },
});

// Track thickness + thumb diameter per variant × size, in px.
//
// "default" — thick pill track with a small thumb that sits inside it.
// "thin"    — slim rail with a proportionally larger thumb that protrudes.
const SIZE_METRICS = {
  default: {
    sm: { track: 16, thumb: 10 },
    md: { track: 20, thumb: 12 },
    lg: { track: 24, thumb: 14 },
  },
  thin: {
    sm: { track: 2, thumb: 10 },
    md: { track: 2, thumb: 14 },
    lg: { track: 3, thumb: 18 },
  },
} as const;

export type SliderSize = "sm" | "md" | "lg";
export type SliderVariant = "default" | "thin";
export type SliderOrientation = "horizontal" | "vertical";

// ── Props ─────────────────────────────────────────────────────────────

interface SliderBaseProps {
  /** Minimum value. Defaults to 0. */
  min?: number;
  /** Maximum value. Defaults to 100. */
  max?: number;
  /** Step increment. Defaults to 1. */
  step?: number;
  /** Optional label shown above the track. */
  label?: string;
  /** Shows the current value(s) on the right side of the header. */
  showValue?: boolean;
  /** Custom formatter for the header value and the tooltip. */
  formatValue?: (value: number) => string;
  /** Visual size. */
  size?: SliderSize;
  /** "default" (chunky track) or "thin" (slim rail). */
  variant?: SliderVariant;
  /** Track direction. Defaults to "horizontal". */
  orientation?: SliderOrientation;
  /** Flips the value direction (right-to-left, or top-to-bottom). */
  reverse?: boolean;
  /** Track length. Numbers are px; defaults to 100% / 160px when vertical. */
  length?: number | string;
  /** Shows a value bubble while a thumb is hovered or dragged. */
  tooltip?: boolean;
  /** Named tick marks with labels, keyed by value. */
  marks?: Record<number, ReactNode>;
  /** Disables the whole slider. */
  disabled?: boolean;
  className?: string;
}

export interface SingleSliderProps extends SliderBaseProps {
  /** Current value. */
  value: number;
  /** Called with the new value (already snapped to step). */
  onChange: (value: number) => void;
  range?: false;
}

export interface RangeSliderProps extends SliderBaseProps {
  /** Current values. Rendered and reported in ascending order. */
  value: number[];
  /** Called with the full sorted value list. */
  onChange: (values: number[]) => void;
  range: true;
  /** Indices (in sorted order) of thumbs that cannot be moved. */
  disabledThumbs?: number[];
  /** Clicking empty track creates a new thumb on pointer release. */
  addable?: boolean;
  /** Upper bound on thumbs when `addable` is on. Defaults to 5. */
  maxThumbs?: number;
}

export type SliderProps = SingleSliderProps | RangeSliderProps;

// ── Component ─────────────────────────────────────────────────────────

export function Slider(props: SliderProps) {
  const {
    min = 0,
    max = 100,
    step = 1,
    label,
    showValue = false,
    formatValue,
    size = "md",
    variant = "default",
    orientation = "horizontal",
    reverse = false,
    length,
    tooltip = false,
    marks,
    disabled = false,
    className,
  } = props;

  const styles = useStyles();
  const vertical = orientation === "vertical";
  const m = SIZE_METRICS[variant][size];
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);

  const rangeProps = props.range === true ? props : null;
  const isRange = rangeProps !== null;
  const rawValues = isRange ? (props.value as number[]) : [props.value as number];
  const values = isRange ? [...rawValues].sort((a, b) => a - b) : rawValues;
  const disabledThumbs = rangeProps?.disabledThumbs ?? [];
  const addable = rangeProps?.addable === true;
  const maxThumbs = rangeProps?.maxThumbs ?? 5;

  const isThumbDisabled = (index: number) =>
    disabled || disabledThumbs.includes(index);

  // ── Geometry ────────────────────────────────────────────────────
  // Thumbs are positioned with `effThumb` at all times; the thin variant
  // grows visually on hover/drag without shifting its center.
  const effThumb = variant === "default" ? m.thumb + 4 : m.thumb;
  const half = effThumb / 2;
  const visualThumb =
    variant === "default"
      ? m.thumb + 4
      : dragging !== null || hovered !== null
        ? m.thumb + 4
        : m.thumb;

  const clampValue = (v: number) => Math.min(max, Math.max(min, v));

  /** Value → 0..1 position along the visual axis (reverse applied). */
  const posOf = (v: number) => {
    const raw = max > min ? (clampValue(v) - min) / (max - min) : 0;
    return reverse ? 1 - raw : raw;
  };

  /** Distance from the start edge (left / bottom) for a position. */
  const insetStart = (pos: number) =>
    `calc(${half}px + ${pos} * (100% - ${effThumb}px))`;
  /** Distance from the end edge (right / top) for a position. */
  const insetEnd = (pos: number) =>
    `calc(${half}px + ${1 - pos} * (100% - ${effThumb}px))`;

  const positions = values.map(posOf);
  const activeIndex = dragging ?? hovered ?? 0;

  // ── Pointer ─────────────────────────────────────────────────────
  const ratioFromPointer = (clientX: number, clientY: number) => {
    const el = wrapperRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const travel = vertical ? rect.height - effThumb : rect.width - effThumb;
    if (travel <= 0) return 0;
    let ratio = vertical
      ? 1 - (clientY - rect.top - half) / travel
      : (clientX - rect.left - half) / travel;
    ratio = Math.min(1, Math.max(0, ratio));
    return reverse ? 1 - ratio : ratio;
  };

  const valueFromRatio = (ratio: number) =>
    snapToStep(min + ratio * (max - min), min, step);

  const emit = (next: number[]) => {
    if (props.range === true) props.onChange(next);
    else props.onChange(next[0]);
  };

  // Neighbour thumbs bound the drag so thumbs can never cross; the sorted
  // order (and therefore the index) stays stable.
  const setThumbValue = (index: number, value: number) => {
    const lower = isRange && index > 0 ? values[index - 1] : min;
    const upper = isRange && index < values.length - 1 ? values[index + 1] : max;
    const next = [...values];
    next[index] = Math.min(upper, Math.max(lower, value));
    emit(next);
  };

  const nearestIndex = (ratio: number) => {
    let best = 0;
    let bestDist = Infinity;
    positions.forEach((pos, i) => {
      const d = Math.abs(pos - ratio);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  };

  const insertAtValue = (value: number) => {
    const at = values.findIndex((v) => v >= value);
    return at === -1 ? values.length : at;
  };

  // Set on pointerdown over empty track, resolved on pointerup: a press and
  // release without movement inserts exactly one thumb.
  const pendingAdd = useRef<{ value: number; x: number; y: number; moved: boolean } | null>(
    null,
  );

  const beginDrag = (index: number) => {
    setDragging(index);
    wrapperRef.current?.focus();
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();

    const target = wrapperRef.current;
    if (!target) return;
    target.setPointerCapture(e.pointerId);

    const thumbEl = (e.target as HTMLElement).closest("[data-slider-thumb]");
    if (thumbEl) {
      const index = Number(thumbEl.getAttribute("data-slider-thumb"));
      if (isThumbDisabled(index)) return;
      beginDrag(index);
      return;
    }

    const ratio = ratioFromPointer(e.clientX, e.clientY);
    const value = valueFromRatio(ratio);

    if (addable && values.length < maxThumbs) {
      pendingAdd.current = { value, x: e.clientX, y: e.clientY, moved: false };
      beginDrag(nearestIndex(ratio));
      return;
    }

    const index = nearestIndex(ratio);
    if (isThumbDisabled(index)) return;
    beginDrag(index);
    setThumbValue(index, value);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || dragging === null) return;
    const pending = pendingAdd.current;

    if (pending) {
      const dist = Math.hypot(e.clientX - pending.x, e.clientY - pending.y);
      if (pending.moved || dist <= 4) return;
      // Dragged past the click threshold: insert now and hand the pointer to
      // the new thumb so the drag continues.
      pending.moved = true;
      const insertAt = insertAtValue(pending.value);
      if (isThumbDisabled(insertAt)) return;
      const next = [...values];
      next.splice(insertAt, 0, pending.value);
      emit(next);
      setDragging(insertAt);
      return;
    }

    setThumbValue(dragging, valueFromRatio(ratioFromPointer(e.clientX, e.clientY)));
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const target = wrapperRef.current;
    if (target?.hasPointerCapture(e.pointerId)) {
      target.releasePointerCapture(e.pointerId);
    }
    const pending = pendingAdd.current;
    if (pending && !pending.moved && !disabled) {
      const insertAt = insertAtValue(pending.value);
      if (!isThumbDisabled(insertAt)) {
        const next = [...values];
        next.splice(insertAt, 0, pending.value);
        emit(next);
      }
    }
    pendingAdd.current = null;
    setDragging(null);
  };

  // ── Keyboard ────────────────────────────────────────────────────
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const index = activeIndex;
    if (isThumbDisabled(index)) return;

    const bigStep = step * 10;
    let next = values[index];
    switch (e.key) {
      case "ArrowLeft":
      case "ArrowDown":
        next -= step;
        break;
      case "ArrowRight":
      case "ArrowUp":
        next += step;
        break;
      case "PageDown":
        next -= bigStep;
        break;
      case "PageUp":
        next += bigStep;
        break;
      case "Home":
        next = min;
        break;
      case "End":
        next = max;
        break;
      default:
        return;
    }
    e.preventDefault();
    setThumbValue(index, clampValue(snapToStep(next, min, step)));
  };

  // ── Ticks & marks ───────────────────────────────────────────────
  const markEntries = marks
    ? Object.entries(marks)
        .map(([k, node]) => ({ value: Number(k), node }))
        .filter((mark) => Number.isFinite(mark.value))
        .sort((a, b) => a.value - b.value)
    : [];

  const tickCount = step > 0 ? Math.round((max - min) / step) : 0;
  const showTicks = markEntries.length === 0 && tickCount >= 2 && tickCount <= 20;
  const tickValues = showTicks
    ? Array.from({ length: tickCount + 1 }, (_, i) => min + i * step)
    : [];

  // ── Layout ──────────────────────────────────────────────────────
  const lengthValue =
    typeof length === "number"
      ? `${length}px`
      : (length ?? (vertical ? "160px" : "100%"));

  const wrapperStyle: CSSProperties = vertical
    ? {
        width: `${Math.max(m.track, effThumb) + 8}px`,
        height: lengthValue,
        ...(markEntries.length ? { marginRight: "56px" } : {}),
      }
    : {
        width: lengthValue,
        height: "28px",
        ...(markEntries.length ? { marginBottom: "22px" } : {}),
      };

  const trackStyle: CSSProperties = vertical
    ? { width: `${m.track}px`, height: "100%" }
    : { width: "100%", height: `${m.track}px` };

  // The fill spans the lowest thumb to the highest one; a single slider
  // fills from the track start. Insets omit the half-thumb so the fill's
  // own rounded cap sits flush with the thumb edge.
  const fillStart = isRange ? positions[0] : 0;
  const fillEnd = positions[positions.length - 1];
  const fillInsetStart = (pos: number) =>
    `calc(${pos} * (100% - ${effThumb}px))`;
  const fillInsetEnd = (pos: number) =>
    `calc(${1 - pos} * (100% - ${effThumb}px))`;
  const fillStyle: CSSProperties = vertical
    ? {
        bottom: fillInsetStart(fillStart),
        top: fillInsetEnd(fillEnd),
        left: 0,
        right: 0,
      }
    : {
        left: fillInsetStart(fillStart),
        right: fillInsetEnd(fillEnd),
        top: 0,
        bottom: 0,
      };

  const formatOne = (v: number) => (formatValue ? formatValue(v) : String(v));
  const displayValue = isRange
    ? values.map(formatOne).join(" – ")
    : formatOne(values[0]);

  return (
    <div
      className={`${styles.root} ${className ?? ""}`}
      style={vertical ? { width: "fit-content" } : undefined}
    >
      {(label || showValue) && (
        <div className={styles.header}>
          {label ? <span className={styles.label}>{label}</span> : <span />}
          {showValue && <span className={styles.value}>{displayValue}</span>}
        </div>
      )}
      <div
        ref={wrapperRef}
        className={`${styles.trackWrapper} ${disabled ? styles.trackWrapperDisabled : ""}`}
        style={wrapperStyle}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => setHovered(null)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={handleKeyDown}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={values[0]}
        aria-valuetext={displayValue}
        aria-disabled={disabled}
        aria-orientation={orientation}
        aria-label={label}
      >
        <div className={styles.track} style={trackStyle}>
          <div className={styles.fill} style={fillStyle} />

          {tickValues.map((tickValue) => {
            const pos = posOf(tickValue);
            const passed = tickValue <= values[values.length - 1];
            const color = passed ? breeze.color.textOnBrand : breeze.color.text3;
            const isDot = variant === "default";
            return (
              <div
                key={`tick-${tickValue}`}
                className={
                  isDot ? styles.tickDot : vertical ? styles.tickLineV : styles.tickLineH
                }
                style={
                  vertical
                    ? {
                        top: insetEnd(pos),
                        left: isDot ? "50%" : 0,
                        backgroundColor: color,
                      }
                    : {
                        left: insetStart(pos),
                        top: isDot ? "50%" : 0,
                        backgroundColor: color,
                      }
                }
              />
            );
          })}

          {markEntries.map((mark) =>
            vertical ? (
              <div
                key={`line-${mark.value}`}
                className={styles.markLineV}
                style={{ top: insetEnd(posOf(mark.value)) }}
              />
            ) : (
              <div
                key={`line-${mark.value}`}
                className={styles.markLineH}
                style={{ left: insetStart(posOf(mark.value)) }}
              />
            ),
          )}
        </div>

        {markEntries.map((mark) =>
          vertical ? (
            <span
              key={`label-${mark.value}`}
              className={styles.markLabelV}
              style={{ top: insetEnd(posOf(mark.value)) }}
            >
              {mark.node}
            </span>
          ) : (
            <span
              key={`label-${mark.value}`}
              className={styles.markLabelH}
              style={{ left: insetStart(posOf(mark.value)) }}
            >
              {mark.node}
            </span>
          ),
        )}

        {values.map((value, index) => {
          const pos = positions[index];
          const thumbDisabled = isThumbDisabled(index);
          const positionStyle: CSSProperties = vertical
            ? { top: insetEnd(pos), left: "50%", transform: "translate(-50%, -50%)" }
            : { left: insetStart(pos), top: "50%", transform: "translate(-50%, -50%)" };

          return (
            <div
              key={index}
              data-slider-thumb={index}
              className={`${styles.thumb} ${
                dragging === index ? styles.thumbDragging : ""
              } ${thumbDisabled ? styles.thumbDisabled : ""}`}
              style={{
                ...positionStyle,
                width: `${visualThumb}px`,
                height: `${visualThumb}px`,
                // Inline so the locked ring always wins over a draggable
                // thumb resting on the same value.
                zIndex: thumbDisabled ? 3 : dragging === index ? 2 : 1,
                ...(focused && index === activeIndex && !thumbDisabled
                  ? { boxShadow: `0 0 0 4px ${breeze.color.brandSoft}` }
                  : {}),
              }}
              onMouseEnter={() => setHovered(index)}
              aria-hidden="true"
            />
          );
        })}

        {tooltip &&
          values.map((value, index) => {
            if (dragging !== index && hovered !== index) return null;
            const pos = positions[index];
            const positionStyle: CSSProperties = vertical
              ? { top: insetEnd(pos), right: `calc(50% + ${half + 10}px)` }
              : { left: insetStart(pos), top: `calc(50% - ${half + 10}px)` };
            return (
              <span
                key={`tooltip-${index}`}
                className={`${styles.tooltip} ${vertical ? styles.tooltipV : styles.tooltipH}`}
                style={positionStyle}
              >
                {formatOne(value)}
              </span>
            );
          })}
      </div>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────

/** Snap a raw value to the nearest step grid point, then clamp to [min,max]. */
function snapToStep(value: number, min: number, step: number): number {
  if (step <= 0) return value;
  const steps = Math.round((value - min) / step);
  let snapped = min + steps * step;
  // Guard against floating-point drift (e.g. 0.1+0.2 !== 0.3).
  const decimals = Math.max(countDecimals(step), countDecimals(min));
  if (decimals > 0) {
    const factor = Math.pow(10, decimals);
    snapped = Math.round(snapped * factor) / factor;
  }
  return snapped;
}

function countDecimals(n: number): number {
  if (Number.isInteger(n)) return 0;
  const s = String(n);
  const dot = s.indexOf(".");
  return dot < 0 ? 0 : s.length - dot - 1;
}
