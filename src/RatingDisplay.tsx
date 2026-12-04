/**
 * BreezeRatingDisplay — read-only star rating with a numeric value.
 *
 * Shows a row of stars reflecting a rating value (with half-star support),
 * plus an optional numeric value to the right. Unlike Rate, this component
 * is purely for display — no hover, no click, no interaction.
 *
 *   - value: the rating to display (0..count, supports halves).
 *   - count: number of stars. Default 5.
 *   - allowHalf: render half-stars. Default true.
 *   - showValue: show the numeric value to the right. Default true.
 *   - valueText: custom value text (e.g. "4.5 / 5" or "4.5 (128)"). Overrides
 *     the default "{value}" rendering when showValue is on.
 *   - size: "small" | "medium" (default) | "large".
 *   - character: custom star character (same as Rate).
 *
 * Usage:
 *   <RatingDisplay value={4.5} />
 *   <RatingDisplay value={3.2} count={10} showValue={false} />
 *   <RatingDisplay value={4.5} valueText="4.5 (128 reviews)" />
 */

import { type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { Rate, type RateCharacter, type RateSize } from "./Rate";

export interface RatingDisplayProps {
  /** The rating value to display (0..count, supports halves). */
  value: number;
  /** Number of stars. Default 5. */
  count?: number;
  /** Render half-stars. Default true. */
  allowHalf?: boolean;
  /** Show the numeric value to the right of the stars. Default true. */
  showValue?: boolean;
  /** Custom value text. Overrides the default "{value}" rendering. */
  valueText?: ReactNode;
  /** Size preset. Default "medium". */
  size?: RateSize;
  /** Custom star character (same as Rate). */
  character?: RateCharacter;
  /** Custom style for the root element. */
  style?: CSSProperties;
  /** Custom class for the root element. */
  className?: string;
}

const SIZE_FONT: Record<RateSize, string> = {
  small: breeze.text.xs,
  medium: breeze.text.sm,
  large: breeze.text.base,
};

const useStyles = makeStyles({
  root: {
    display: "inline-flex",
    alignItems: "center",
    columnGap: "6px",
    fontFamily: breeze.font.family,
    userSelect: "none",
  },
  value: {
    color: breeze.color.text2,
    fontWeight: breeze.weight.medium,
  },
});

export function RatingDisplay({
  value,
  count = 5,
  allowHalf = true,
  showValue = true,
  valueText,
  size = "medium",
  character,
  style,
  className,
}: RatingDisplayProps) {
  const styles = useStyles();
  return (
    <span className={[styles.root, className].filter(Boolean).join(" ")} style={style}>
      <Rate
        value={value}
        count={count}
        allowHalf={allowHalf}
        readOnly
        size={size}
        character={character}
      />
      {showValue && (
        <span className={styles.value} style={{ fontSize: SIZE_FONT[size] }}>
          {valueText ?? value}
        </span>
      )}
    </span>
  );
}
