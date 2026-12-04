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
    border: "none",
    transitionProperty: "transform, outline-color, width, height",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    padding: "0",
    // Transparent outline reserves the offset space so the layout doesn't
    // shift when the selection outline appears.
    outline: `2px solid transparent`,
    outlineOffset: "1px",
    ":hover": {
      transform: "scale(1.12)",
    },
    ":focus-visible": {
      outlineColor: breeze.color.brandSoft,
    },
  },
  swatchSelected: {
    outlineColor: breeze.color.brand,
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
              isSelected && styles.swatchSelected,
              disabled && styles.swatchDisabled,
            ].filter(Boolean).join(" ")}
            style={{
              width: `${m.box}px`,
              height: `${m.box}px`,
              backgroundColor: c,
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
