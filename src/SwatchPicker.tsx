/**
 * BreezeSwatchPicker — simple preset colour swatch picker.
 *
 * A row (or grid) of colour chips. Clicking one selects it. No colour wheel,
 * no hex input — just a fixed palette to pick from.
 *
 *   - colors: list of CSS colour strings (hex, rgb, named, etc.).
 *   - value / defaultValue / onChange: controlled / uncontrolled selected
 *     colour. Selection is by exact string match.
 *   - size: "small" | "medium" (default) | "large".
 *   - columns: layout as a grid with N columns instead of a single row.
 *     Omit for a flex row that wraps.
 *   - showLabel: show the selected colour's string below the swatches.
 *
 * Usage:
 *   <SwatchPicker
 *     colors={["#ff0000", "#00ff00", "#0000ff"]}
 *     defaultValue="#00ff00"
 *     onChange={(c) => console.log(c)}
 *   />
 */

import { useCallback, useState, type CSSProperties } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

export type SwatchSize = "small" | "medium" | "large";

export interface SwatchPickerProps {
  /** Preset colours as CSS strings (hex, rgb, named, etc.). */
  colors: string[];
  /** Controlled selected colour. */
  value?: string;
  /** Uncontrolled initial selected colour. */
  defaultValue?: string;
  /** Fired when the selection changes. */
  onChange?: (color: string) => void;
  /** Swatch size. Default "medium". */
  size?: SwatchSize;
  /** Lay out as a grid with this many columns. Omit for a wrapping flex row. */
  columns?: number;
  /** Show the selected colour's string below the swatches. Default false. */
  showLabel?: boolean;
  /** Disable interaction. */
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

const SIZE: Record<SwatchSize, { box: number; gap: number; font: string }> = {
  small: { box: 18, gap: 6, font: breeze.text.xs },
  medium: { box: 24, gap: 8, font: breeze.text.sm },
  large: { box: 32, gap: 10, font: breeze.text.base },
};

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    fontFamily: breeze.font.family,
  },
  swatch: {
    flexShrink: "0",
    borderRadius: breeze.radius.sm,
    cursor: "pointer",
    border: `2px solid transparent`,
    transitionProperty: "transform, border-color, box-shadow",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    padding: "0",
    ":hover": {
      transform: "scale(1.12)",
    },
    ":focus-visible": {
      outline: "none",
      boxShadow: `0 0 0 3px ${breeze.color.brandSoft}`,
    },
  },
  swatchDisabled: {
    cursor: "not-allowed",
    opacity: 0.4,
    ":hover": { transform: "none" },
  },
  label: {
    width: "100%",
    marginTop: "4px",
    color: breeze.color.text2,
  },
});

// Pick a selection border that contrasts with the swatch's background:
// dark colours get a white border, light colours get a black one. Parses
// hex / rgb / rgba; falls back to black for unparseable strings.
function isLightColor(css: string): boolean {
  let r = 0, g = 0, b = 0;
  const hex = css.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = h.split("").map((x) => x + x).join("");
    r = parseInt(h.slice(0, 2), 16);
    g = parseInt(h.slice(2, 4), 16);
    b = parseInt(h.slice(4, 6), 16);
  } else {
    const rgb = css.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (rgb) {
      r = +rgb[1]; g = +rgb[2]; b = +rgb[3];
    } else {
      return false; // named / unknown → treat as dark → white border
    }
  }
  // Relative luminance (sRGB) — the standard perceptual weight.
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

export function SwatchPicker({
  colors,
  value,
  defaultValue,
  onChange,
  size = "medium",
  columns,
  showLabel = false,
  disabled = false,
  className,
  style,
}: SwatchPickerProps) {
  const styles = useStyles();
  const [inner, setInner] = useState(defaultValue);
  const selected = value ?? inner;

  const handlePick = useCallback((c: string) => {
    if (disabled) return;
    if (value === undefined) setInner(c);
    onChange?.(c);
  }, [disabled, value, onChange]);

  const m = SIZE[size];
  const rootStyle: CSSProperties = {
    gap: `${m.gap}px`,
    ...(columns ? { display: "grid", gridTemplateColumns: `repeat(${columns}, 1fr)` } : {}),
    ...style,
  };

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")} style={rootStyle}>
      {colors.map((c) => {
        const isSelected = c === selected;
        return (
          <button
            key={c}
            type="button"
            aria-label={c}
            aria-pressed={isSelected}
            disabled={disabled}
            className={[
              styles.swatch,
              disabled && styles.swatchDisabled,
            ].filter(Boolean).join(" ")}
            style={{
              width: `${m.box}px`,
              height: `${m.box}px`,
              backgroundColor: c,
              // Contrast-aware selection border: white on dark colours,
              // black on light ones, so it's always visible.
              ...(isSelected ? { border: `2px solid ${isLightColor(c) ? "#000" : "#fff"}` } : {}),
            }}
            onClick={() => handlePick(c)}
          />
        );
      })}
      {showLabel && (
        <div className={styles.label} style={{ fontSize: m.font }}>
          {selected ?? "—"}
        </div>
      )}
    </div>
  );
}
