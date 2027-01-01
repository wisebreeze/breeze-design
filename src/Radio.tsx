/**
 * BreezeRadio — single radio button with label.
 *
 * A native <input type="radio"> visually hidden, with a custom circular
 * indicator drawn via a <span>. The indicator shows a brand-filled dot
 * when checked. Clicking the label toggles the radio (native behavior
 * via the wrapped <label>).
 *
 * Radio groups: give each radio the same `name` prop — the browser
 * handles single-select within the group automatically. Use the
 * `RadioGroup` wrapper (or a plain <div role="radiogroup">) for layout.
 *
 * Sizes: sm | md (default) | lg.
 * Disabled: dims the radio + label, blocks interaction.
 *
 * Usage:
 *   <Radio name="theme" value="light" checked={t==="light"} onChange={...}>浅色</Radio>
 *   <Radio name="theme" value="dark" checked={t==="dark"} onChange={...}>深色</Radio>
 */

import { forwardRef, useState, type ReactNode } from "react";
import { makeStyles } from "./style/react";
import { breeze } from "./tokens";

export type ChoiceSize = "sm" | "md" | "lg";

const SIZE_METRICS = {
  sm: { box: 14, dot: 6, gap: 6, font: breeze.text.xs },
  md: { box: 16, dot: 8, gap: 8, font: breeze.text.sm },
  lg: { box: 18, dot: 9, gap: 8, font: breeze.text.base },
} as const;

const useStyles = makeStyles({
  root: {
    display: "inline-flex",
    alignItems: "center",
    cursor: "pointer",
    userSelect: "none",
    verticalAlign: "middle",
    // The native input is visually hidden but stays in the DOM for
    // form participation + accessibility. Clicking the label toggles it.
  },
  rootDisabled: {
    cursor: "not-allowed",
    opacity: 0.5,
  },
  input: {
    position: "absolute",
    width: "1px",
    height: "1px",
    margin: "-1px",
    padding: 0,
    border: 0,
    overflow: "hidden",
    clip: "rect(0 0 0 0)",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
  },
  // Radio circle: a ring (stroke border) that fills with a brand dot
  // when checked. The dot scales in from 0 for a tactile pop.
  circle: {
    position: "relative",
    flexShrink: 0,
    borderRadius: "50%",
    border: `2px solid ${breeze.color.strokeStrong}`,
    backgroundColor: "transparent",
    transitionProperty: "border-color, background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    ":hover": {
      border: `2px solid ${breeze.color.text3}`,
    },
  },
  circleChecked: {
    // `&&` doubles the class selector to raise specificity above the base
    // `circle:hover` rule. On hover the brand border deepens to brandHover
    // for a tactile response.
    "&&": {
      border: `2px solid ${breeze.color.brand}`,
    },
    ":hover": {
      "&&": {
        border: `2px solid ${breeze.color.brandHover}`,
      },
    },
  },
  circleFocus: {
    boxShadow: `0 0 0 3px ${breeze.color.brandSoft}`,
  },
  dot: {
    borderRadius: "50%",
    backgroundColor: breeze.color.brand,
    transform: "scale(0)",
    transitionProperty: "transform, background-color",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.out,
  },
  dotChecked: {
    // `&&` doubles the class selector: atomic rules are emitted in hash
    // order, not declaration order, so a single-class override can lose
    // to the base transform rule and leave the dot at scale(0).
    "&&": {
      transform: "scale(1)",
    },
  },
  label: {
    color: breeze.color.text,
    lineHeight: "1.4",
  },
});

export interface RadioProps {
  /** Group name — radios sharing a name form a single-select group. */
  name: string;
  /** The value this radio represents. */
  value: string;
  /** Whether this radio is currently selected. */
  checked?: boolean;
  /** Called when this radio becomes selected (native change event). */
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  /** Label content. */
  children?: ReactNode;
  /** Size preset. */
  size?: ChoiceSize;
  /** Disables interaction. */
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  {
    name,
    value,
    checked = false,
    onChange,
    children,
    size = "md",
    disabled = false,
    className,
    style,
  },
  ref,
) {
  const styles = useStyles();
  const m = SIZE_METRICS[size];
  const [hovered, setHovered] = useState(false);

  const rootClasses = [
    styles.root,
    disabled ? styles.rootDisabled : "",
    className ?? "",
  ].filter(Boolean).join(" ");

  const circleClasses = [
    styles.circle,
    checked ? styles.circleChecked : "",
  ].filter(Boolean).join(" ");

  // When a checked radio is hovered, the inner dot deepens to brandHover
  // in sync with the ring's brandHover border.
  const dotStyle: React.CSSProperties = {
    width: m.dot,
    height: m.dot,
    backgroundColor: checked && hovered ? breeze.color.brandHover : undefined,
  };

  return (
    <label
      className={rootClasses}
      style={style}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <input
        ref={ref}
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        readOnly={!onChange}
        className={styles.input}
      />
      <span
        className={circleClasses}
        style={{ width: m.box, height: m.box }}
        aria-hidden="true"
      >
        <span
          className={`${styles.dot} ${checked ? styles.dotChecked : ""}`}
          style={dotStyle}
        />
      </span>
      {children != null && (
        <span className={styles.label} style={{ marginLeft: m.gap, fontSize: m.font }}>
          {children}
        </span>
      )}
    </label>
  );
});
