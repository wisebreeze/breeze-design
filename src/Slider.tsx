/**
 * BreezeSlider — range slider with brand-filled track and draggable thumb.
 *
 * Design:
 *   - Thin pill track (surface2) with a brand-colored fill portion from
 *     the left edge to the thumb position.
 *   - Circular thumb (elevated white with soft shadow) that scales up on
 *     hover and drag for a tactile feel.
 *   - Full keyboard support: ArrowLeft/Right (±step), ArrowUp/Down
 *     (±step), Home (min), End (max), PageUp/Down (±step×10).
 *   - Mouse + touch drag via pointer events (works inside Fluent Dialogs
 *     because the thumb is a real DOM element, not a portal).
 *   - ARIA slider role with valuemin/valuemax/valuenow/aria-disabled.
 *
 * Usage:
 *   <Slider
 *     min={0}
 *     max={100}
 *     step={1}
 *     value={42}
 *     onChange={setVal}
 *   />
 *
 *   <Slider
 *     min={0}
 *     max={100}
 *     step={5}
 *     value={brightness}
 *     onChange={setBrightness}
 *     showValue
 *     formatValue={(v) => `${v}%`}
 *   />
 *
 *   <Slider
 *     min={0}
 *     max={duration}
 *     step={0.1}
 *     value={position}
 *     onChange={seek}
 *     variant="thin"
 *     size="sm"
 *   />
 */

import {
  useCallback,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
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
  // The track wrapper is the full-width hit area. It establishes the
  // positioning context for the track bar and the thumb.
  trackWrapper: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    height: "28px",
    cursor: "pointer",
    touchAction: "none",
    // Suppress the browser's default focus outline on the track wrapper.
    // Focus is indicated by the thumb's white border instead.
    outline: "none",
    "&:focus-visible": {
      outline: "none",
    },
  },
  trackWrapperDisabled: {
    cursor: "default",
    opacity: 0.4,
  },
  // The visible track bar: a thin pill. The fill overlay sits on top of
  // the left portion, clipped by width.
  track: {
    position: "relative",
    width: "100%",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.surface2,
    overflow: "hidden",
  },
  fill: {
    position: "absolute",
    insetBlock: 0,
    insetInlineStart: 0,
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.brand,
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
  },
  // The thumb is positioned absolutely relative to the track wrapper,
  // centered on the value position via translateX(-50%).
  thumb: {
    position: "absolute",
    top: "50%",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.elevated,
    border: `2px solid ${breeze.color.brand}`,
    transform: "translate(-50%, -50%)",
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
  // Step tick marks rendered on the track when `step` produces a reasonable
  // number of intervals (2–20). Rendered ABOVE the fill so ticks stay visible
  // on both the unfilled and filled portions.
  //
  // Two shapes by variant:
  //  - tickDot  (default/thick variant): a small centered circle, like beads
  //    on a string. Reads as a discrete step point without cutting the track.
  //  - tickLine (thin variant): a full-height vertical line — on a 2-3px rail
  //    this is the only shape legible at that height.
  // Color is set inline per-tick: passed ticks (on the brand fill) use white,
  // upcoming ticks (on the surface2 track) use text3 — both contrast against
  // their background.
  tickDot: {
    position: "absolute",
    top: "50%",
    width: "4px",
    height: "4px",
    borderRadius: breeze.radius.full,
    opacity: 0.9,
    transform: "translate(-50%, -50%)",
    pointerEvents: "none",
  },
  tickLine: {
    position: "absolute",
    top: "0",
    height: "100%",
    width: "2px",
    opacity: 0.8,
    transform: "translateX(-50%)",
    pointerEvents: "none",
  },
});

// Track height + thumb diameter per variant × size.
//
// "default" — thick pill track (12–20px) with a small thumb (60–70% of
//              track height) that sits INSIDE the track like a bead in a
//              capsule. The thumb never protrudes above or below the
//              track. Suitable for settings panels (volume, brightness).
// "thin"    — slim 2–3px rail with a proportionally larger thumb
//              (5–7× the track height) that protrudes above and below,
//              matching the Material-style "handle over a thin rail"
//              look (e.g. media seek bars).
const SIZE_METRICS = {
  default: {
    sm: { trackHeight: "16px", thumbSize: "10px" },
    md: { trackHeight: "20px", thumbSize: "12px" },
    lg: { trackHeight: "24px", thumbSize: "14px" },
  },
  thin: {
    sm: { trackHeight: "2px", thumbSize: "10px" },
    md: { trackHeight: "2px", thumbSize: "14px" },
    lg: { trackHeight: "3px", thumbSize: "18px" },
  },
} as const;

export type SliderSize = "sm" | "md" | "lg";
export type SliderVariant = "default" | "thin";

// ── Component ─────────────────────────────────────────────────────────

export interface SliderProps {
  /** Minimum value. */
  min: number;
  /** Maximum value. */
  max: number;
  /** Step increment. Defaults to 1. */
  step?: number;
  /** Current value. */
  value: number;
  /** Called with the new value (already snapped to step) on every change. */
  onChange: (value: number) => void;
  /** Optional label shown above the track. */
  label?: string;
  /** When true, shows the current value on the right side of the header. */
  showValue?: boolean;
  /** Custom formatter for the displayed value, e.g. `(v) => `${v}%``. */
  formatValue?: (value: number) => string;
  /** Visual size. */
  size?: SliderSize;
  /** Visual variant: "default" (chunky track) or "thin" (slim rail + larger thumb ratio). */
  variant?: SliderVariant;
  /** Disables interaction and dims the slider. */
  disabled?: boolean;
  className?: string;
}

export function Slider({
  min,
  max,
  step = 1,
  value,
  onChange,
  label,
  showValue = false,
  formatValue,
  size = "md",
  variant = "default",
  disabled = false,
  className,
}: SliderProps) {
  const styles = useStyles();
  const metrics = SIZE_METRICS[variant][size];
  const trackWrapperRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  // Clamp + snap the incoming value to the step grid.
  const clampedValue = Math.min(max, Math.max(min, value));
  const snappedValue = snapToStep(clampedValue, min, step);
  const pct = max > min ? (snappedValue - min) / (max - min) : 0;

  // ── Thumb sizing ──────────────────────────────────────────────
  // For the default (thick) variant, the thumb is ALWAYS the enlarged
  // size — no hover/drag size change. For the thin variant, the thumb
  // enlarges on hover/drag but positioning uses the base size.
  const baseThumbSize = parseFloat(metrics.thumbSize);
  const isDefault = variant === "default";
  const effectiveThumbSize = isDefault ? baseThumbSize + 4 : baseThumbSize;
  const visualThumbSize = isDefault
    ? baseThumbSize + 4
    : dragging || hovered
      ? baseThumbSize + 4
      : baseThumbSize;
  const halfEffective = effectiveThumbSize / 2;

  // ── Pointer drag ───────────────────────────────────────────────
  // Convert a client X coordinate to a value, snapped to step.
  // The thumb travel range is inset by half the thumb width on each
  // side so the thumb never overflows the track.
  const clientXToValue = useCallback(
    (clientX: number) => {
      const el = trackWrapperRef.current;
      if (!el) return snappedValue;
      const rect = el.getBoundingClientRect();
      const usableWidth = rect.width - effectiveThumbSize;
      if (usableWidth <= 0) return snappedValue;
      const ratio = Math.min(
        1,
        Math.max(0, (clientX - rect.left - halfEffective) / usableWidth),
      );
      const raw = min + ratio * (max - min);
      return snapToStep(raw, min, step);
    },
    [min, max, step, snappedValue, effectiveThumbSize, halfEffective],
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    // Only respond to primary pointer (left mouse / touch / pen).
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    // Focus the track so keyboard navigation (arrows, Home, End) works
    // immediately after a pointer drag. preventDefault above blocks the
    // browser's default focus-on-pointerdown, so we focus manually.
    (e.currentTarget as HTMLDivElement).focus();
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    setDragging(true);
    const v = clientXToValue(e.clientX);
    if (v !== snappedValue) onChange(v);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging || disabled) return;
    const v = clientXToValue(e.clientX);
    if (v !== snappedValue) onChange(v);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
    setDragging(false);
  };

  // ── Keyboard ───────────────────────────────────────────────────
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    let next = snappedValue;
    const bigStep = step * 10;
    switch (e.key) {
      case "ArrowLeft":
      case "ArrowDown":
        next = snappedValue - step;
        break;
      case "ArrowRight":
      case "ArrowUp":
        next = snappedValue + step;
        break;
      case "PageDown":
        next = snappedValue - bigStep;
        break;
      case "PageUp":
        next = snappedValue + bigStep;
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
    next = snapToStep(Math.min(max, Math.max(min, next)), min, step);
    if (next !== snappedValue) onChange(next);
  };

  // Thumb center position: inset by halfEffective on each side so the
  // full circle stays within the track at 0% and 100%.
  //   left = halfEffective + pct × (100% − effectiveThumbSize)
  const thumbInsetLeft = `calc(${halfEffective}px + ${pct} * (100% - ${effectiveThumbSize}px))`;

  // Fill extends to the thumb's RIGHT edge (center + halfEffective),
  // fully covering under the thumb. The thumb sits on top, hiding the
  // fill's rounded right cap.
  const fillWidth = `calc(${effectiveThumbSize}px + ${pct} * (100% - ${effectiveThumbSize}px))`;

  const trackStyle: CSSProperties = { height: metrics.trackHeight };
  const fillStyle: CSSProperties = { width: fillWidth };
  const thumbStyle: CSSProperties = {
    width: `${visualThumbSize}px`,
    height: `${visualThumbSize}px`,
    left: thumbInsetLeft,
    // When the slider has focus, show a semi-transparent outer ring
    // around the thumb (a focus halo) instead of recoloring the border.
    ...(focused ? { boxShadow: `0 0 0 4px ${breeze.color.brandSoft}` } : {}),
  };

  const displayValue = formatValue
    ? formatValue(snappedValue)
    : String(snappedValue);

  // ── Step tick marks ───────────────────────────────────────────
  // Render ticks only when `step` produces a reasonable number of
  // intervals (2–20). Too few (≤1) means no visible granularity; too
  // many (>20) clutters the track into a solid bar.
  const tickCount = step > 0 ? Math.round((max - min) / step) : 0;
  const showTicks = tickCount >= 2 && tickCount <= 20;
  // Ticks align with the thumb's travel range: the thumb center moves
  // from halfEffective to width - halfEffective, so each tick at index i
  // sits at that same proportional position.
  const tickPositions = showTicks
    ? Array.from({ length: tickCount + 1 }, (_, i) => i / tickCount)
    : [];

  return (
    <div className={`${styles.root} ${className ?? ""}`}>
      {(label || showValue) && (
        <div className={styles.header}>
          {label ? <span className={styles.label}>{label}</span> : <span />}
          {showValue && <span className={styles.value}>{displayValue}</span>}
        </div>
      )}
      <div
        ref={trackWrapperRef}
        className={`${styles.trackWrapper} ${
          disabled ? styles.trackWrapperDisabled : ""
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={handleKeyDown}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={snappedValue}
        aria-valuetext={displayValue}
        aria-disabled={disabled}
        aria-label={label}
      >
        <div className={styles.track} style={trackStyle}>
          <div
            className={styles.fill}
            style={fillStyle}
          />
          {tickPositions.map((pos, i) => (
            <div
              key={i}
              className={isDefault ? styles.tickDot : styles.tickLine}
              style={{
                left: `calc(${halfEffective}px + ${pos} * (100% - ${effectiveThumbSize}px))`,
                backgroundColor: pos <= pct ? breeze.color.textOnBrand : breeze.color.text3,
              }}
            />
          ))}
        </div>
        <div
          className={`${styles.thumb} ${dragging ? styles.thumbDragging : ""}`}
          style={thumbStyle}
        />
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
