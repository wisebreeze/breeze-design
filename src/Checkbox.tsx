/**
 * BreezeCheckbox — single checkbox with label.
 *
 * A native <input type="checkbox"> visually hidden, with a custom
 * square indicator drawn via a <span>. The indicator shows a brand
 * fill + white check mark when checked; an indeterminate state shows
 * a brand fill + white dash.
 *
 * Three states: unchecked, checked, indeterminate. The indeterminate
 * state is visual only — it does not change the checked value; set
 * `indeterminate` prop separately (mirrors the native input's
 * indeterminate IDL attribute).
 *
 * Sizes: sm | md (default) | lg.
 * Disabled: dims the checkbox + label, blocks interaction.
 *
 * Usage:
 *   <Checkbox checked={agree} onChange={e => setAgree(e.target.checked)}>
 *     我已阅读并同意协议
 *   </Checkbox>
 *
 *   <Checkbox
 *     checked={someChecked}
 *     indeterminate={someChecked && !allChecked}
 *     onChange={toggleAll}
 *   >
 *     全选
 *   </Checkbox>
 */

import { forwardRef, type ReactNode } from "react";
import { makeStyles } from "./style/react";
import { breeze } from "./tokens";

export type ChoiceSize = "sm" | "md" | "lg";

const SIZE_METRICS = {
  sm: { box: 14, check: 9, gap: 6, font: breeze.text.xs },
  md: { box: 16, check: 11, gap: 8, font: breeze.text.sm },
  lg: { box: 18, check: 12, gap: 8, font: breeze.text.base },
} as const;

const useStyles = makeStyles({
  root: {
    display: "inline-flex",
    alignItems: "center",
    cursor: "pointer",
    userSelect: "none",
    verticalAlign: "middle",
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
  // Square box: 2px stroke border, small radius. Fills brand + shows
  // a white check mark when checked, or a white dash when indeterminate.
  box: {
    position: "relative",
    flexShrink: 0,
    borderRadius: breeze.radius.sm,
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
  boxChecked: {
    // `&&` doubles the class selector to raise specificity above the base
    // `box:hover` rule. On hover the brand border + fill deepen to
    // brandHover for a tactile response.
    "&&": {
      border: `2px solid ${breeze.color.brand}`,
      backgroundColor: breeze.color.brand,
    },
    ":hover": {
      "&&": {
        border: `2px solid ${breeze.color.brandHover}`,
        backgroundColor: breeze.color.brandHover,
      },
    },
  },
  boxFocus: {
    boxShadow: `0 0 0 3px ${breeze.color.brandSoft}`,
  },
  // Check mark: an SVG path. Stroke is white so it shows on the brand
  // fill. Scales in via a transform on the path's container.
  check: {
    color: breeze.color.textOnBrand,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transform: "scale(0)",
    transitionProperty: "transform",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.out,
  },
  checkOn: {
    // `&&` doubles the class selector: atomic rules are emitted in hash
    // order, not declaration order, so a single-class override can lose
    // to the base transform rule and leave the check scaled out.
    "&&": {
      transform: "scale(1)",
    },
  },
  label: {
    color: breeze.color.text,
    lineHeight: "1.4",
  },
});

export interface CheckboxProps {
  /** Whether the checkbox is checked. */
  checked?: boolean;
  /**
   * Indeterminate state — visual only, shows a dash instead of a check.
   * Does not change `checked`; set this separately (e.g. when some but
   * not all items in a group are selected).
   */
  indeterminate?: boolean;
  /** Called when the checkbox is toggled. */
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

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox(
    {
      checked = false,
      indeterminate = false,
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

    const rootClasses = [
      styles.root,
      disabled ? styles.rootDisabled : "",
      className ?? "",
    ].filter(Boolean).join(" ");

    const isActive = checked || indeterminate;
    const boxClasses = [
      styles.box,
      isActive ? styles.boxChecked : "",
    ].filter(Boolean).join(" ");

    return (
      <label className={rootClasses} style={style}>
        <input
          ref={ref}
          type="checkbox"
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          readOnly={!onChange}
          className={styles.input}
        />
        <span
          className={boxClasses}
          style={{ width: m.box, height: m.box }}
          aria-hidden="true"
        >
          <span
            className={`${styles.check} ${isActive ? styles.checkOn : ""}`}
            style={{ width: m.check, height: m.check }}
          >
            {indeterminate ? (
              // Dash for indeterminate
              <svg viewBox="0 0 10 10" width="100%" height="100%" fill="none">
                <path
                  d="M2 5h6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              // Check mark
              <svg viewBox="0 0 10 10" width="100%" height="100%" fill="none">
                <path
                  d="M2 5.5l2 2 4-4.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </span>
        </span>
        {children != null && (
          <span className={styles.label} style={{ marginLeft: m.gap, fontSize: m.font }}>
            {children}
          </span>
        )}
      </label>
    );
  },
);
