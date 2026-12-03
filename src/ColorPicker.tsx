/**
 * BreezeColorPicker — dropdown color picker with HEX/HSB/RGB input,
 * optional alpha, preset swatches, disabled colors, and gradient mode.
 *
 * Built on the same portal + anchored-panel pattern as DatePicker. The
 * trigger shows a rounded swatch of the current color (or gradient) and
 * its text value; the panel exposes:
 *
 *   - SV plane (drag to set saturation/value)
 *   - hue bar (0–360°)
 *   - alpha bar (0–1), hidden when showAlpha=false
 *   - format switch (HEX / HSB / RGB) with live-editable inputs
 *   - preset swatch grid; entries in `disabledColors` are blocked
 *   - gradient mode: a gradient bar with draggable stops + angle slider;
 *     the active stop is edited through the same SV/hue/alpha controls
 *
 * Value model is BreezeColorValue (solid | gradient). For a solid-only
 * picker pass showGradient={false}.
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { forwardRef } from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { useAnchoredPanel } from "./useAnchoredPanel";
import { ChevronDownRegular, DismissRegular } from "./icons";
import {
  type BreezeColor,
  type BreezeColorFormat,
  type BreezeColorValue,
  type BreezeGradientStop,
  hsvToRgb,
  rgbToHex,
  hexToColor,
  colorToCss,
  colorToHex,
  colorToRgbString,
  colorToHsbString,
  valueToCss,
  gradientToCss,
  clamp,
  checkerboardCss,
  sampleGradient,
} from "./colorMath";
import { Input } from "./Input";
import { Select, type SelectOption } from "./Select";
import { Segmented } from "./Segmented";

// Re-export the value types so consumers can import everything from the
// barrel without reaching into colorMath.
export type { BreezeColor, BreezeColorFormat, BreezeColorValue, BreezeGradientStop };

// ── Types ─────────────────────────────────────────────────────────────

export type ColorPickerSize = "small" | "medium" | "large";
export type ColorPickerAppearance = "filled" | "outline" | "underline" | "none";

export interface ColorPickerProps {
  /** Controlled value (solid or gradient). */
  value?: BreezeColorValue;
  /** Initial value for uncontrolled usage. */
  defaultValue?: BreezeColorValue;
  /** Fired with the new value on every change (drag, input, preset click). */
  onChange?: (v: BreezeColorValue) => void;
  /** Show the alpha bar and alpha inputs. Default true. */
  showAlpha?: boolean;
  /** Active input format. Default "hex". */
  format?: BreezeColorFormat;
  /** Fired when the user switches format. */
  onFormatChange?: (f: BreezeColorFormat) => void;
  /** Preset hex swatches shown at the bottom of the panel. */
  presets?: string[];
  /** Hex colors that cannot be selected; rendered with a strike and
   *  rejected on click / input. */
  disabledColors?: string[];
  /** Enable the Solid/Gradient mode toggle. Default true. */
  showGradient?: boolean;
  /** Disable the whole control. */
  disabled?: boolean;
  /** Read-only (opens but no changes). */
  readOnly?: boolean;
  /** Show a clear (×) button. */
  allowClear?: boolean;
  /** Visual size. */
  size?: ColorPickerSize;
  /** Visual appearance. */
  appearance?: ColorPickerAppearance;
  /** Placeholder when no color. */
  placeholder?: string;
  /** Fired when the dropdown opens/closes. */
  onOpenChange?: (open: boolean) => void;
  /** Custom suffix icon. */
  suffixIcon?: React.ReactNode;
  style?: CSSProperties;
  className?: string;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    position: "relative",
    display: "inline-flex",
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
  none: { backgroundColor: "transparent", border: "none" },
  disabled: { cursor: "not-allowed", opacity: 0.5, pointerEvents: "none" },

  selection: {
    flex: "1", minWidth: "0", display: "flex", alignItems: "center",
    gap: "8px", paddingInline: "8px", minHeight: "100%",
  },
  selectionSmall: { paddingInline: "6px" },
  selectionLarge: { paddingInline: "12px" },

  swatch: {
    width: "20px",
    height: "20px",
    borderRadius: breeze.radius.sm,
    flexShrink: 0,
    border: `1px solid ${breeze.color.stroke}`,
    backgroundImage: checkerboardCss(),
    backgroundClip: "padding-box",
  },
  swatchSmall: { width: "16px", height: "16px" },
  swatchLarge: { width: "24px", height: "24px" },

  label: {
    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
    color: breeze.color.text, fontSize: breeze.text.sm, lineHeight: "20px",
    flex: "1", minWidth: "0",
  },
  labelLarge: { fontSize: breeze.text.base },
  placeholder: { color: breeze.color.text3, userSelect: "none" },

  actions: {
    display: "flex", alignItems: "center", gap: "2px",
    flexShrink: 0, paddingRight: "8px", color: breeze.color.text3,
  },
  actionsLarge: { paddingRight: "12px" },
  actionBtn: {
    display: "flex", alignItems: "center", justifyContent: "center",
    width: "16px", height: "16px", border: "none",
    backgroundColor: "transparent", color: breeze.color.text3,
    cursor: "pointer", padding: 0, flexShrink: 0,
    ":hover": { color: breeze.color.text },
  },
  chevron: {
    transitionProperty: "transform", transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
  },
  chevronOpen: { transform: "rotate(180deg)" },

  // ── Panel ───────────────────────────────────────────────────────────
  panel: {
    position: "fixed",
    backgroundColor: breeze.color.elevated,
    borderRadius: breeze.radius.md,
    boxShadow: breeze.shadow.lg,
    padding: "12px",
    zIndex: 1000002,
    boxSizing: "border-box",
    width: "240px",
    animationName: {
      from: { opacity: "0", transform: "scale(0.96)" },
      to: { opacity: "1", transform: "scale(1)" },
    },
    animationDuration: breeze.duration.fast,
    animationTimingFunction: breeze.ease.out,
  },
  panelClosing: {
    "&&": {
      animationName: {
        from: { opacity: "1", transform: "scale(1)" },
        to: { opacity: "0", transform: "scale(0.96)" },
      },
      animationFillMode: "forwards",
    },
  },

  modeRow: {
    display: "flex",
    marginBottom: "10px",
  },

  // SV plane
  svPlane: {
    position: "relative",
    width: "100%",
    height: "140px",
    borderRadius: breeze.radius.sm,
    cursor: "crosshair",
    userSelect: "none",
    touchAction: "none",
  },
  svThumb: {
    position: "absolute",
    width: "12px",
    height: "12px",
    borderRadius: "50%",
    border: "2px solid #fff",
    boxShadow: "0 0 0 1px rgba(0,0,0,0.3), 0 1px 2px rgba(0,0,0,0.3)",
    transform: "translate(-50%, -50%)",
    pointerEvents: "none",
  },

  // Sliders
  slider: {
    position: "relative",
    height: "12px",
    borderRadius: breeze.radius.full,
    marginTop: "10px",
    cursor: "pointer",
    userSelect: "none",
    touchAction: "none",
  },
  hueBar: {
    background: "linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)",
  },
  alphaBar: {
    backgroundImage: checkerboardCss(),
    backgroundSize: "8px 8px",
  },
  alphaOverlay: {
    position: "absolute",
    inset: 0,
    borderRadius: breeze.radius.full,
  },
  sliderThumb: {
    position: "absolute",
    top: "50%",
    width: "14px",
    height: "14px",
    borderRadius: "50%",
    border: "2px solid #fff",
    boxShadow: "0 0 0 1px rgba(0,0,0,0.3), 0 1px 2px rgba(0,0,0,0.3)",
    transform: "translate(-50%, -50%)",
    pointerEvents: "none",
  },

  // Format row
  formatRow: {
    display: "flex",
    gap: "6px",
    marginTop: "12px",
    alignItems: "center",
  },

  // Presets
  presetLabel: {
    fontSize: breeze.text.xs,
    color: breeze.color.text3,
    margin: "12px 0 6px",
  },
  presetGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(8, 1fr)",
    gap: "4px",
  },
  presetCell: {
    aspectRatio: "1",
    borderRadius: breeze.radius.sm,
    border: `1px solid ${breeze.color.stroke}`,
    cursor: "pointer",
    padding: 0,
    backgroundImage: checkerboardCss(),
    backgroundClip: "padding-box",
    ":hover": { transform: "scale(1.12)", zIndex: 1 },
  },
  presetDisabled: {
    cursor: "not-allowed",
    opacity: 0.4,
    ":hover": { transform: "none" },
    position: "relative" as const,
  },

  // Gradient
  gradientBar: {
    position: "relative",
    height: "16px",
    borderRadius: breeze.radius.sm,
    border: `1px solid ${breeze.color.stroke}`,
    backgroundImage: checkerboardCss(),
    backgroundSize: "8px 8px",
    cursor: "copy",
    userSelect: "none",
    touchAction: "none",
    marginTop: "10px",
  },
  gradientOverlay: {
    position: "absolute",
    inset: 0,
    borderRadius: breeze.radius.sm,
  },
  stopHandle: {
    position: "absolute",
    top: "-3px",
    width: "10px",
    height: "22px",
    borderRadius: "3px",
    border: "2px solid #fff",
    boxShadow: "0 0 0 1px rgba(0,0,0,0.4)",
    transform: "translateX(-50%)",
    cursor: "grab",
    outline: "none",
    ":focus": {
      boxShadow: "0 0 0 2px " + breeze.color.brand,
    },
  },
  stopActive: {
    boxShadow: "0 0 0 2px " + breeze.color.brand,
  },

  angleRow: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginTop: "10px",
  },
  angleLabel: {
    fontSize: breeze.text.xs,
    color: breeze.color.text3,
    flexShrink: 0,
  },

  previewRow: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginTop: "12px",
  },
  previewSwatch: {
    width: "32px",
    height: "32px",
    borderRadius: breeze.radius.sm,
    border: `1px solid ${breeze.color.stroke}`,
    backgroundImage: checkerboardCss(),
    backgroundClip: "padding-box",
    flexShrink: 0,
  },
  previewText: {
    fontSize: breeze.text.xs,
    color: breeze.color.text2,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    flex: "1",
    minWidth: "0",
  },
});

// ── Drag helper ──────────────────────────────────────────────────────

/** Attach pointermove/up to window for the duration of a drag. Returns
 *  onMove(x, y) where x/y are 0–1 ratios within the element's rect. */
function useDrag(
  onMove: (x: number, y: number) => void,
  onDone?: () => void,
) {
  const ref = useRef<HTMLElement | null>(null);
  const moveRef = useRef(onMove);
  const doneRef = useRef(onDone);
  moveRef.current = onMove;
  doneRef.current = onDone;

  const handle = useCallback((clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = clamp((clientX - r.left) / r.width, 0, 1);
    const y = clamp((clientY - r.top) / r.height, 0, 1);
    moveRef.current(x, y);
  }, []);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    handle(e.clientX, e.clientY);
    const move = (ev: PointerEvent) => handle(ev.clientX, ev.clientY);
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      doneRef.current?.();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }, [handle]);

  return { ref, onPointerDown };
}

// ── SV plane ─────────────────────────────────────────────────────────

function SVPlane({ color, onChange, disabled }: {
  color: BreezeColor;
  onChange: (c: BreezeColor) => void;
  disabled?: boolean;
}) {
  const styles = useStyles();
  const { ref, onPointerDown } = useDrag((x, y) => {
    onChange({ ...color, s: x, v: 1 - y });
  });
  const hueRgb = hsvToRgb(color.h, 1, 1);
  const hueCss = `rgb(${hueRgb.r}, ${hueRgb.g}, ${hueRgb.b})`;
  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      className={styles.svPlane}
      onPointerDown={disabled ? undefined : onPointerDown}
      style={{
        backgroundColor: hueCss,
        backgroundImage: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)`,
      }}
    >
      <div
        className={styles.svThumb}
        style={{ left: `${color.s * 100}%`, top: `${(1 - color.v) * 100}%` }}
      />
    </div>
  );
}

// ── Hue slider ───────────────────────────────────────────────────────

function HueSlider({ hue, onChange, disabled }: {
  hue: number;
  onChange: (h: number) => void;
  disabled?: boolean;
}) {
  const styles = useStyles();
  const { ref, onPointerDown } = useDrag((x) => onChange(x * 360));
  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      className={[styles.slider, styles.hueBar].join(" ")}
      onPointerDown={disabled ? undefined : onPointerDown}
    >
      <div className={styles.sliderThumb} style={{ left: `${(hue / 360) * 100}%` }} />
    </div>
  );
}

// ── Alpha slider ─────────────────────────────────────────────────────

function AlphaSlider({ color, onChange, disabled }: {
  color: BreezeColor;
  onChange: (a: number) => void;
  disabled?: boolean;
}) {
  const styles = useStyles();
  const { ref, onPointerDown } = useDrag((x) => onChange(x));
  const rgb = hsvToRgb(color.h, color.s, color.v);
  const left = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0)`;
  const right = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 1)`;
  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      className={[styles.slider, styles.alphaBar].join(" ")}
      onPointerDown={disabled ? undefined : onPointerDown}
    >
      <div className={styles.alphaOverlay} style={{ background: `linear-gradient(to right, ${left}, ${right})` }} />
      <div className={styles.sliderThumb} style={{ left: `${color.a * 100}%` }} />
    </div>
  );
}

// ── Gradient bar ─────────────────────────────────────────────────────

function GradientBar({ value, activeIdx, onSelect, onAdd, onMoveStop, onDelete, disabled }: {
  value: { stops: BreezeGradientStop[]; angle: number };
  activeIdx: number;
  onSelect: (i: number) => void;
  onAdd: (position: number) => number;
  onMoveStop: (i: number, position: number) => void;
  onDelete: (i: number) => void;
  disabled?: boolean;
}) {
  const styles = useStyles();
  const css = gradientToCss(value);

  // Track the index of the stop created by the current drag so that
  // subsequent pointermove events move that stop instead of spawning
  // new ones on every move. onAdd returns the new stop's actual index
  // (after sorting), which may differ from the append position.
  const dragNewIdx = useRef<number | null>(null);

  const { ref, onPointerDown } = useDrag((x) => {
    if (dragNewIdx.current !== null) {
      // Already created a stop on pointerdown — move it.
      onMoveStop(dragNewIdx.current, x * 100);
    } else {
      // First move after pointerdown: create the stop and remember its
      // actual index (onAdd sorts and returns the post-sort index).
      dragNewIdx.current = onAdd(x * 100);
    }
  });

  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      className={styles.gradientBar}
      onPointerDown={disabled ? undefined : (e) => {
        // Click on empty area adds a stop; stop handles stop propagation.
        if ((e.target as HTMLElement).dataset.stop !== undefined) return;
        dragNewIdx.current = null;
        onPointerDown(e);
        // Select the newly created stop once the drag ends.
        const up = () => {
          if (dragNewIdx.current !== null) {
            onSelect(dragNewIdx.current);
          }
          dragNewIdx.current = null;
          window.removeEventListener("pointerup", up);
        };
        window.addEventListener("pointerup", up);
      }}
    >
      <div className={styles.gradientOverlay} style={{ background: css }} />
      {value.stops.map((s, i) => (
        <div
          key={i}
          data-stop={i}
          tabIndex={disabled ? -1 : 0}
          role="slider"
          aria-label={`Gradient stop ${i + 1}`}
          aria-valuenow={Math.round(s.position)}
          aria-valuemin={0}
          aria-valuemax={100}
          className={[styles.stopHandle, i === activeIdx ? styles.stopActive : undefined].filter(Boolean).join(" ")}
          style={{ left: `${s.position}%`, backgroundColor: colorToCss(s.color) }}
          onKeyDown={disabled ? undefined : (e) => {
            if (e.key === "Delete" || e.key === "Backspace") {
              if (value.stops.length <= 2) return;
              e.preventDefault();
              onDelete(i);
            }
          }}
          onPointerDown={disabled ? undefined : (e) => {
            e.stopPropagation();
            e.preventDefault();
            onSelect(i);
            // Focus the handle so keyboard Delete works immediately
            // after a click (pointerdown doesn't focus by default on
            // non-button elements in all browsers).
            (e.currentTarget as HTMLElement).focus();
            const el = ref.current;
            if (!el) return;
            const move = (ev: PointerEvent) => {
              const r = el.getBoundingClientRect();
              onMoveStop(i, clamp((ev.clientX - r.left) / r.width, 0, 1) * 100);
            };
            const up = () => {
              window.removeEventListener("pointermove", move);
              window.removeEventListener("pointerup", up);
            };
            window.addEventListener("pointermove", move);
            window.addEventListener("pointerup", up);
          }}
        />
      ))}
    </div>
  );
}

// ── Format inputs ────────────────────────────────────────────────────

const FORMAT_OPTIONS: SelectOption[] = [
  { value: "hex", label: "HEX" },
  { value: "rgb", label: "RGB" },
  { value: "hsb", label: "HSB" },
];

function FormatInputs({ color, format, showAlpha, onChange, onFormatChange, disabled }: {
  color: BreezeColor;
  format: BreezeColorFormat;
  showAlpha: boolean;
  onChange: (c: BreezeColor) => void;
  onFormatChange: (f: BreezeColorFormat) => void;
  disabled?: boolean;
}) {
  const styles = useStyles();
  const [text, setText] = useState("");

  // Sync local text when color/format changes externally.
  useEffect(() => {
    if (format === "hex") setText(colorToHex(color));
    else if (format === "rgb") setText(colorToRgbString(color));
    else setText(colorToHsbString(color));
  }, [color, format]);

  const commit = (raw: string) => {
    const v = raw.trim();
    if (format === "hex") {
      const c = hexToColor(v.replace(/^#/, ""), color.a);
      if (c) onChange(c);
    } else if (format === "rgb") {
      const m = v.match(/rgba?\(([^)]+)\)/i);
      if (m) {
        const parts = m[1].split(",").map((p) => parseFloat(p.trim()));
        if (parts.length >= 3) {
          const a = parts[3] ?? color.a;
          const c = hexToColor(rgbToHex(parts[0], parts[1], parts[2]), a);
          if (c) onChange(c);
        }
      }
    } else {
      const m = v.match(/hsba?\(([^)]+)\)/i);
      if (m) {
        const parts = m[1].split(",").map((p) => parseFloat(p.trim().replace("%", "")));
        if (parts.length >= 3) {
          onChange({
            h: parts[0],
            s: parts[1] / 100,
            v: parts[2] / 100,
            a: parts[3] ?? color.a,
          });
        }
      }
    }
  };

  return (
    <div className={styles.formatRow}>
      <Select
        size="small"
        style={{ width: "84px", flexShrink: 0 }}
        value={format}
        disabled={disabled}
        options={FORMAT_OPTIONS}
        onChange={(v) => onFormatChange(v as BreezeColorFormat)}
      />
      <Input
        size="small"
        appearance="filled"
        style={{ flex: 1, minWidth: 0 }}
        value={text}
        disabled={disabled}
        onInput={setText}
        onChange={commit}
      />
    </div>
  );
}

// ── Preset grid ──────────────────────────────────────────────────────

function PresetGrid({ presets, disabledColors, onPick, disabled }: {
  presets: string[];
  disabledColors: string[];
  onPick: (hex: string) => void;
  disabled?: boolean;
}) {
  const styles = useStyles();
  const disabledSet = useMemo(() => new Set(disabledColors.map((c) => c.toLowerCase())), [disabledColors]);
  return (
    <div className={styles.presetGrid}>
      {presets.map((hex) => {
        const isDisabled = disabledSet.has(hex.toLowerCase());
        return (
          <button
            key={hex}
            type="button"
            className={[styles.presetCell, isDisabled ? styles.presetDisabled : undefined].filter(Boolean).join(" ")}
            style={{ backgroundColor: hex }}
            title={isDisabled ? `${hex} (disabled)` : hex}
            disabled={disabled || isDisabled}
            onClick={() => !isDisabled && onPick(hex)}
          >
            {isDisabled && (
              <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#d33", fontSize: "14px", fontWeight: "bold", pointerEvents: "none" }}>×</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────

const DEFAULT_SOLID: BreezeColorValue = { type: "solid", color: { h: 210, s: 0.6, v: 0.9, a: 1 } };
const DEFAULT_PRESETS = [
  "#f5222d", "#fa8c16", "#fadb14", "#52c41a", "#13c2c2", "#1677ff", "#722ed1", "#eb2f96",
  "#000000", "#434343", "#777777", "#bfbfbf", "#e8e8e8", "#ffffff", "#f0f5ff", "#fff0f6",
];

const ColorPicker = forwardRef<HTMLDivElement, ColorPickerProps>(
  function ColorPicker(
    {
      value: valueProp, defaultValue, onChange, showAlpha = true, format: formatProp = "hex",
      onFormatChange, presets = DEFAULT_PRESETS, disabledColors = [], showGradient = true,
      disabled = false, readOnly = false, allowClear = false, size = "medium",
      appearance = "filled", placeholder = "Select color", onOpenChange, suffixIcon, style, className,
    },
    ref,
  ) {
    const styles = useStyles();
    const triggerRef = useRef<HTMLDivElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const closeAnimTimer = useRef<number | undefined>(undefined);
    const dismissTimeRef = useRef(0);

    const isControlled = valueProp !== undefined;
    const [internalValue, setInternalValue] = useState<BreezeColorValue>(
      () => (defaultValue ?? DEFAULT_SOLID) as BreezeColorValue,
    );
    const rawValue = isControlled ? (valueProp as BreezeColorValue) : internalValue;

    // Cleared state: when allowClear is on and the user clicks clear, we
    // mark the picker as cleared. The trigger shows the placeholder and a
    // transparent swatch; the panel still works — picking a color exits
    // the cleared state and commits a fresh opaque color.
    const [cleared, setCleared] = useState(false);

    const [format, setFormat] = useState<BreezeColorFormat>(formatProp);
    useEffect(() => { if (formatProp) setFormat(formatProp); }, [formatProp]);

    // When the controlled value changes externally, exit the cleared state
    // so the trigger shows the new color instead of the placeholder.
    useEffect(() => {
      if (isControlled) setCleared(false);
    }, [valueProp, isControlled]);

    const [open, setOpen] = useState(false);
    const [closing, setClosing] = useState(false);
    const [activeStop, setActiveStop] = useState(0);
    const { placement, placeInitial } = useAnchoredPanel(triggerRef, panelRef, open);

    // ── Commit ────────────────────────────────────────────────────────
    const commit = useCallback((v: BreezeColorValue) => {
      if (disabled || readOnly) return;
      if (!isControlled) setInternalValue(v);
      setCleared(false);
      onChange?.(v);
    }, [disabled, readOnly, isControlled, onChange]);

    // ── Open / close ──────────────────────────────────────────────────
    const openPanel = useCallback(() => {
      if (disabled || readOnly) return;
      placeInitial();
      setClosing(false);
      setOpen(true);
      onOpenChange?.(true);
    }, [disabled, readOnly, onOpenChange, placeInitial]);

    const closePanel = useCallback(() => {
      if (!open) return;
      setClosing(true);
      if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current);
      closeAnimTimer.current = window.setTimeout(() => {
        setOpen(false);
        setClosing(false);
        closeAnimTimer.current = undefined;
      }, 150);
      onOpenChange?.(false);
    }, [open, onOpenChange]);

    const handleDismiss = useCallback(() => {
      dismissTimeRef.current = Date.now();
      closePanel();
    }, [closePanel]);

    const handleTriggerClick = useCallback(() => {
      if (Date.now() - dismissTimeRef.current < 150) return;
      if (open) closePanel();
      else openPanel();
    }, [open, openPanel, closePanel]);

    useEffect(() => {
      if (!open) return;
      const onPointerDown = (e: PointerEvent) => {
        const target = e.target as Node | null;
        if (!target) return;
        if (panelRef.current?.contains(target)) return;
        if (triggerRef.current?.contains(target)) return;
        // Ignore clicks inside a nested portal (e.g. the Select dropdown
        // used by the format switcher). That menu is portalled to body, so
        // it's not a child of the panel — without this check, picking a
        // format option would close the whole color picker.
        if ((target as HTMLElement).closest?.("[data-breeze-menu]")) return;
        handleDismiss();
      };
      const timer = window.setTimeout(() => {
        document.addEventListener("pointerdown", onPointerDown, true);
      }, 0);
      return () => {
        window.clearTimeout(timer);
        document.removeEventListener("pointerdown", onPointerDown, true);
      };
    }, [open, handleDismiss]);

    useEffect(() => () => { if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current); }, []);

    // ── Active color (the one being edited) ───────────────────────────
    const activeColor: BreezeColor = useMemo(() => {
      if (rawValue.type === "solid") return rawValue.color;
      return rawValue.stops[activeStop]?.color ?? rawValue.stops[0].color;
    }, [rawValue, activeStop]);

    const setActiveColor = useCallback((c: BreezeColor) => {
      if (rawValue.type === "solid") {
        commit({ type: "solid", color: c });
      } else {
        const stops = rawValue.stops.map((s, i) => i === activeStop ? { ...s, color: c } : s);
        commit({ ...rawValue, stops });
      }
    }, [rawValue, activeStop, commit]);

    // ── Disabled color check ──────────────────────────────────────────
    const disabledSet = useMemo(() => new Set(disabledColors.map((c) => c.toLowerCase())), [disabledColors]);
    const isColorDisabled = useCallback((c: BreezeColor) => {
      return disabledSet.has(colorToHex(c).toLowerCase());
    }, [disabledSet]);

    // Wrap setActiveColor to reject disabled colors.
    const guardedSetActive = useCallback((c: BreezeColor) => {
      if (isColorDisabled(c)) return;
      setActiveColor(c);
    }, [isColorDisabled, setActiveColor]);

    // ── Display ───────────────────────────────────────────────────────
    const displayCss = cleared ? "transparent" : valueToCss(rawValue);
    const displayText = useMemo(() => {
      if (cleared) return "";
      if (rawValue.type === "solid") {
        if (format === "hex") return colorToHex(rawValue.color);
        if (format === "rgb") return colorToRgbString(rawValue.color);
        return colorToHsbString(rawValue.color);
      }
      // Gradient: show the full CSS linear-gradient(...) string so the
      // trigger text matches what the swatch actually renders.
      return gradientToCss(rawValue);
    }, [rawValue, format, cleared]);

    const hasValue = !cleared;

    // ── Clear ─────────────────────────────────────────────────────────
    const handleClear = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (disabled || readOnly) return;
      setCleared(true);
      if (!isControlled) setInternalValue({ type: "solid", color: { h: 0, s: 0, v: 1, a: 0 } });
      onChange?.({ type: "solid", color: { h: 0, s: 0, v: 1, a: 0 } });
    }, [disabled, readOnly, isControlled, onChange]);

    // ── Classes ───────────────────────────────────────────────────────
    const sizeClass = size === "small" ? styles.rootSmall : size === "large" ? styles.rootLarge : undefined;
    const variantClass = appearance === "outline" ? styles.outline : appearance === "underline" ? styles.underline : appearance === "none" ? styles.none : styles.filled;
    const rootClasses = [styles.root, sizeClass, variantClass, disabled && styles.disabled, className].filter(Boolean).join(" ");
    const swatchSizeClass = size === "small" ? styles.swatchSmall : size === "large" ? styles.swatchLarge : undefined;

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
          tabIndex={disabled ? -1 : 0}
          role="combobox"
          aria-expanded={open}
          aria-disabled={disabled}
        >
          <div className={[styles.selection, size === "small" ? styles.selectionSmall : size === "large" ? styles.selectionLarge : undefined].filter(Boolean).join(" ")}>
            <div className={[styles.swatch, swatchSizeClass].filter(Boolean).join(" ")} style={{ background: displayCss }} />
            <span className={[styles.label, size === "large" ? styles.labelLarge : undefined].filter(Boolean).join(" ")}>
              {hasValue ? displayText : placeholder}
            </span>
          </div>
          <div className={[styles.actions, size === "large" ? styles.actionsLarge : undefined].filter(Boolean).join(" ")}>
            {allowClear && hasValue && !disabled && !readOnly && (
              <button type="button" className={styles.actionBtn} tabIndex={-1} aria-label="Clear" onMouseDown={(e) => e.stopPropagation()} onClick={handleClear}>
                <DismissRegular fontSize={12} />
              </button>
            )}
            {suffixIcon ?? (
              <span className={[styles.chevron, open ? styles.chevronOpen : undefined].filter(Boolean).join(" ")}>
                <ChevronDownRegular fontSize={14} />
              </span>
            )}
          </div>
        </div>

        {open && placement && createPortal(
          <div
            ref={panelRef}
            className={[styles.panel, closing ? styles.panelClosing : undefined].filter(Boolean).join(" ")}
            style={{ top: placement.top, left: placement.left }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {/* Mode toggle */}
            {showGradient && (
              <div className={styles.modeRow}>
                <Segmented
                  size="sm"
                  variant="filled"
                  value={rawValue.type}
                  options={[
                    { value: "solid", label: "Solid" },
                    { value: "gradient", label: "Gradient" },
                  ]}
                  onChange={(v) => {
                    if (v === "solid" && rawValue.type === "gradient") {
                      commit({ type: "solid", color: rawValue.stops[0].color });
                    } else if (v === "gradient" && rawValue.type === "solid") {
                      commit({
                        type: "gradient",
                        angle: 90,
                        stops: [
                          { color: rawValue.color, position: 0 },
                          { color: { ...rawValue.color, a: 0 }, position: 100 },
                        ],
                      });
                      setActiveStop(0);
                    }
                  }}
                />
              </div>
            )}

            {/* Gradient bar (gradient mode only) */}
            {rawValue.type === "gradient" && (
              <>
                <GradientBar
                  value={rawValue}
                  activeIdx={activeStop}
                  onSelect={setActiveStop}
                  onAdd={(pos) => {
                    // Insert a stop at pos, sampling the gradient's color
                    // at that position so the new stop matches what the
                    // user sees under the cursor (not the active stop's
                    // color, which could be anywhere on the bar).
                    const sampled = sampleGradient(rawValue.stops, pos);
                    const stops = rawValue.stops.slice();
                    stops.push({ color: sampled, position: pos });
                    stops.sort((a, b) => a.position - b.position);
                    const idx = stops.findIndex((s) => s.position === pos);
                    commit({ ...rawValue, stops });
                    setActiveStop(idx);
                    // Return the new stop's actual index (after sorting)
                    // so GradientBar can track it for drag-move.
                    return idx;
                  }}
                  onMoveStop={(i, pos) => {
                    const stops = rawValue.stops.map((s, idx) => idx === i ? { ...s, position: pos } : s);
                    commit({ ...rawValue, stops });
                  }}
                  onDelete={(i) => {
                    // Remove the stop and clamp the active index.
                    const stops = rawValue.stops.filter((_, idx) => idx !== i);
                    commit({ ...rawValue, stops });
                    setActiveStop((prev) => Math.max(0, Math.min(prev, stops.length - 1)));
                  }}
                />
                <div className={styles.angleRow}>
                  <span className={styles.angleLabel}>Angle</span>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={rawValue.angle}
                    onChange={(e) => commit({ ...rawValue, angle: Number(e.target.value) })}
                    style={{ flex: 1 }}
                  />
                  <span className={styles.angleLabel} style={{ minWidth: "32px", textAlign: "right" }}>{rawValue.angle}°</span>
                </div>
              </>
            )}

            {/* SV plane + hue + alpha (edit active color) */}
            <SVPlane color={activeColor} onChange={guardedSetActive} disabled={disabled || readOnly} />
            <HueSlider hue={activeColor.h} onChange={(h) => guardedSetActive({ ...activeColor, h })} disabled={disabled || readOnly} />
            {showAlpha && (
              <AlphaSlider color={activeColor} onChange={(a) => guardedSetActive({ ...activeColor, a })} disabled={disabled || readOnly} />
            )}

            {/* Format inputs + switch */}
            <FormatInputs
              color={activeColor}
              format={format}
              showAlpha={showAlpha}
              onChange={guardedSetActive}
              onFormatChange={(f) => { setFormat(f); onFormatChange?.(f); }}
              disabled={disabled || readOnly}
            />

            {/* Preview */}
            <div className={styles.previewRow}>
              <div className={styles.previewSwatch} style={{ background: displayCss }} />
              <span className={styles.previewText}>{displayText}</span>
            </div>

            {/* Presets */}
            {presets.length > 0 && (
              <>
                <div className={styles.presetLabel}>Presets</div>
                <PresetGrid
                  presets={presets}
                  disabledColors={disabledColors}
                  onPick={(hex) => {
                    const c = hexToColor(hex, showAlpha ? activeColor.a : 1);
                    if (c && !isColorDisabled(c)) guardedSetActive(c);
                  }}
                  disabled={disabled || readOnly}
                />
              </>
            )}
          </div>,
          document.body,
        )}
      </>
    );
  },
);

export { ColorPicker };
