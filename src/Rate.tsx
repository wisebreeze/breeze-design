/**
 * BreezeRate — star rating component with half-star support.
 *
 * A row of clickable icons (default: stars) that the user can hover and
 * click to set a rating value. Supports:
 *
 *   - Half-star selection (allowHalf) — each icon is split into a left
 *     and right half; hovering/clicking the left half selects index+0.5
 *   - Custom character (icon, text, or render function per index)
 *   - Tooltips per star
 *   - allowClear — clicking the current value resets to 0
 *   - disabled / readOnly
 *   - Sizes (small / medium / large)
 *   - count — number of icons (default 5)
 *   - onChange / onHoverChange callbacks
 *
 * The component is self-contained — it draws its own icons using Breeze
 * design tokens, with a two-layer technique for half-star rendering: a
 * gray "unselected" layer on the bottom and a brand "selected" layer on
 * top, clipped to the fill percentage via overflow:hidden + width.
 *
 * Usage:
 *   <Rate defaultValue={3} allowHalf onChange={(v) => console.log(v)} />
 *   <Rate character="A" count={10} />
 *   <Rate character={({ index }) => customIcons[index + 1]} />
 */

import {
  forwardRef,
  useCallback,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { StarFilled } from "./icons";
import { Tooltip, type TooltipPlacement } from "./Tooltip";

// ── Types ─────────────────────────────────────────────────────────────

export type RateSize = "small" | "medium" | "large";

export interface RateCharacterInfo {
  /** 1-based index of the current star (1..count). */
  index: number;
}

export type RateCharacter =
  | ReactNode
  | ((info: RateCharacterInfo) => ReactNode);

export type RateTooltipItem =
  | string
  | { title: ReactNode; placement?: TooltipPlacement };

export interface RateProps {
  /** Current value (controlled). */
  value?: number;
  /** Initial value (uncontrolled). Default 0. */
  defaultValue?: number;
  /** Number of icons. Default 5. */
  count?: number;
  /** Allow half-star selection. Default false. */
  allowHalf?: boolean;
  /** Allow clearing the rating by clicking the current value again. Default true. */
  allowClear?: boolean;
  /** Disable interaction. */
  disabled?: boolean;
  /** Read-only — shows the value but prevents interaction. */
  readOnly?: boolean;
  /** Size preset. Default "medium". */
  size?: RateSize;
  /** Custom character: a ReactNode (same for all stars) or a function
   *  receiving `{ index }` (1-based) and returning per-star content. */
  character?: RateCharacter;
  /** Per-star tooltips. Index 0 = star 1, index 1 = star 2, etc. */
  tooltips?: RateTooltipItem[];
  /** Fired when the value changes. */
  onChange?: (value: number) => void;
  /** Fired when the hover value changes (mouse moving over stars). */
  onHoverChange?: (value: number) => void;
  /** Custom style for the root element. */
  style?: CSSProperties;
  /** Custom class for the root element. */
  className?: string;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
    cursor: "pointer",
    userSelect: "none",
    // Prevent the browser from treating the component as a text selection.
    WebkitUserSelect: "none",
  },
  rootDisabled: {
    cursor: "not-allowed",
    opacity: 0.5,
  },
  rootReadOnly: {
    cursor: "default",
  },

  // Each star is a relative container with two layers:
  //   - bottom: unselected (gray) character
  //   - top:    selected (brand) character, clipped by width
  star: {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    transitionProperty: "transform",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": {
      transform: "scale(1.1)",
    },
  },
  starDisabled: {
    ":hover": {
      transform: "none",
    },
  },

  // Bottom layer (unselected / gray)
  starBottom: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: breeze.color.strokeStrong,
  },

  // Top layer (selected / brand) — clipped via overflow + width
  starTop: {
    position: "absolute",
    top: "0",
    left: "0",
    height: "100%",
    overflow: "hidden",
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-start",
    color: breeze.color.warning,
    pointerEvents: "none",
  },
  // Full-size, centered clone of the bottom character. The outer top layer
  // clips it from the left, so the highlighted glyph aligns exactly with the
  // gray one underneath instead of sitting beside it (double image).
  starTopChar: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    height: "100%",
  },

  // Half-star hit areas (only active when allowHalf)
  halfLeft: {
    position: "absolute",
    top: "0",
    left: "0",
    width: "50%",
    height: "100%",
    cursor: "pointer",
    zIndex: 2,
  },
  halfRight: {
    position: "absolute",
    top: "0",
    right: "0",
    width: "50%",
    height: "100%",
    cursor: "pointer",
    zIndex: 2,
  },

  // Text label next to stars (optional, rendered by caller)
  text: {
    marginLeft: "8px",
    fontSize: breeze.text.sm,
    color: breeze.color.text2,
  },
});

// ── Size config ───────────────────────────────────────────────────────

const SIZE_PX: Record<RateSize, number> = {
  small: 16,
  medium: 20,
  large: 28,
};

// ── Component ─────────────────────────────────────────────────────────

export const Rate = forwardRef<HTMLDivElement, RateProps>(
  function Rate(
    {
      value: valueProp,
      defaultValue = 0,
      count = 5,
      allowHalf = false,
      allowClear = true,
      disabled = false,
      readOnly = false,
      size = "medium",
      character,
      tooltips,
      onChange,
      onHoverChange,
      style,
      className,
    },
    ref,
  ) {
    const styles = useStyles();
    const isControlled = valueProp !== undefined;
    const [internalValue, setInternalValue] = useState(defaultValue);
    const [hoverValue, setHoverValue] = useState<number | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);

    const currentValue = isControlled ? valueProp! : internalValue;
    const displayValue = hoverValue ?? currentValue;
    const isInteractive = !disabled && !readOnly;

    // ── Resolve character for a given index ──────────────────────────
    const getCharacter = useCallback(
      (index: number): ReactNode => {
        if (typeof character === "function") {
          return character({ index });
        }
        return character ?? <StarFilled />;
      },
      [character],
    );

    // ── Compute fill percentage for a star at position i (1-based) ───
    // Returns 0, 0.5, or 1 (or anything in between for fractional values).
    const getFill = useCallback(
      (starIndex: number): number => {
        const v = displayValue;
        if (v >= starIndex) return 1;
        if (allowHalf && v >= starIndex - 0.5) return 0.5;
        if (v > starIndex - 1) return v - (starIndex - 1);
        return 0;
      },
      [displayValue, allowHalf],
    );

    // ── Handle click on a star ───────────────────────────────────────
    const handleClick = useCallback(
      (starIndex: number, half: boolean) => {
        if (!isInteractive) return;
        const newValue = half ? starIndex - 0.5 : starIndex;

        // allowClear: if clicking the same value, reset to 0
        if (allowClear && currentValue === newValue) {
          if (!isControlled) setInternalValue(0);
          onChange?.(0);
          return;
        }

        if (!isControlled) setInternalValue(newValue);
        onChange?.(newValue);
      },
      [isInteractive, allowClear, currentValue, isControlled, onChange],
    );

    // ── Handle hover on a star ───────────────────────────────────────
    const handleMouseEnter = useCallback(
      (starIndex: number, half: boolean) => {
        if (!isInteractive) return;
        const v = half ? starIndex - 0.5 : starIndex;
        setHoverValue(v);
        onHoverChange?.(v);
      },
      [isInteractive, onHoverChange],
    );

    const handleMouseLeave = useCallback(() => {
      if (!isInteractive) return;
      setHoverValue(null);
      onHoverChange?.(currentValue);
    }, [isInteractive, currentValue, onHoverChange]);

    // ── Keyboard navigation ──────────────────────────────────────────
    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent) => {
        if (!isInteractive) return;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          e.preventDefault();
          const step = allowHalf ? 0.5 : 1;
          const next = Math.min(count, currentValue + step);
          if (!isControlled) setInternalValue(next);
          onChange?.(next);
          return;
        }
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          e.preventDefault();
          const step = allowHalf ? 0.5 : 1;
          const next = Math.max(0, currentValue - step);
          if (!isControlled) setInternalValue(next);
          onChange?.(next);
          return;
        }
      },
      [isInteractive, allowHalf, count, currentValue, isControlled, onChange],
    );

    // ── Render a single star ─────────────────────────────────────────
    const renderStar = (starIndex: number) => {
      const fill = getFill(starIndex);
      const iconSize = SIZE_PX[size];
      const char = getCharacter(starIndex);
      const tooltipItem = tooltips?.[starIndex - 1];

      // The star node (two layers)
      const starNode = (
        <div
          className={[
            styles.star,
            !isInteractive ? styles.starDisabled : undefined,
          ].filter(Boolean).join(" ")}
          style={{ width: `${iconSize}px`, height: `${iconSize}px` }}
        >
          {/* Bottom layer: gray unselected */}
          <span
            className={styles.starBottom}
            style={{ fontSize: `${iconSize}px`, lineHeight: 1 }}
          >
            {char}
          </span>
          {/* Top layer: brand selected, clipped by fill width */}
          {fill > 0 && (
            <span
              className={styles.starTop}
              style={{
                width: `${fill * 100}%`,
                fontSize: `${iconSize}px`,
                lineHeight: 1,
              }}
            >
              <span
                className={styles.starTopChar}
                style={{ width: `${iconSize}px` }}
              >
                {char}
              </span>
            </span>
          )}
          {/* Half-star hit areas */}
          {isInteractive && allowHalf && (
            <>
              <span
                className={styles.halfLeft}
                onMouseEnter={() => handleMouseEnter(starIndex, true)}
                onClick={(e) => {
                  e.stopPropagation();
                  handleClick(starIndex, true);
                }}
              />
              <span
                className={styles.halfRight}
                onMouseEnter={() => handleMouseEnter(starIndex, false)}
                onClick={(e) => {
                  e.stopPropagation();
                  handleClick(starIndex, false);
                }}
              />
            </>
          )}
          {/* Full-star hit area (when allowHalf is off, or for keyboard) */}
          {isInteractive && !allowHalf && (
            <span
              style={{
                position: "absolute",
                inset: "0",
                cursor: "pointer",
                zIndex: 2,
              }}
              onMouseEnter={() => handleMouseEnter(starIndex, false)}
              onClick={(e) => {
                e.stopPropagation();
                handleClick(starIndex, false);
              }}
            />
          )}
        </div>
      );

      // Wrap in tooltip if provided
      if (tooltipItem) {
        const tooltipProps =
          typeof tooltipItem === "string"
            ? { content: tooltipItem }
            : { content: tooltipItem.title, placement: tooltipItem.placement };
        return (
          <Tooltip key={starIndex} {...tooltipProps}>
            {starNode}
          </Tooltip>
        );
      }

      return <div key={starIndex}>{starNode}</div>;
    };

    const stars = useMemo(
      () => Array.from({ length: count }, (_, i) => renderStar(i + 1)),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [count, displayValue, allowHalf, isInteractive, character, tooltips, size],
    );

    const rootClasses = [
      styles.root,
      disabled ? styles.rootDisabled : undefined,
      readOnly ? styles.rootReadOnly : undefined,
      className,
    ].filter(Boolean).join(" ");

    return (
      <div
        ref={(el) => {
          containerRef.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref)
            (ref as React.MutableRefObject<HTMLDivElement | null>).current = el;
        }}
        className={rootClasses}
        style={style}
        role="slider"
        aria-valuenow={currentValue}
        aria-valuemin={0}
        aria-valuemax={count}
        aria-valuetext={`${currentValue} out of ${count}`}
        aria-disabled={disabled}
        aria-readonly={readOnly}
        tabIndex={isInteractive ? 0 : -1}
        onKeyDown={handleKeyDown}
        onMouseLeave={handleMouseLeave}
      >
        {stars}
      </div>
    );
  },
);
