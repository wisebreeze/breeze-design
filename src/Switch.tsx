/**
 * BreezeSwitch — on/off toggle with a sliding pill thumb.
 *
 * A native <input type="checkbox" role="switch"> is visually hidden and
 * wrapped in a <label>, so clicking the track or the label toggles it and
 * Space works from the keyboard without extra handling. The visible track
 * and thumb are plain spans.
 *
 * States:
 *   - off: track uses the neutral stroke, thumb sits at the left.
 *   - on:  track fills with the brand color, thumb slides to the right.
 *   - hover deepens the track (brandHover / text3) for a tactile response.
 *   - focus-visible draws a soft brand halo around the track.
 *   - disabled dims the whole control and blocks interaction.
 *
 * Sizes: sm | md (default) | lg.
 *
 * Usage:
 *   <Switch checked={on} onChange={setOn} />
 *
 *   <Switch checked={notify} onChange={setNotify} size="lg">
 *     Notifications
 *   </Switch>
 *
 *   <Switch checked={beta} onChange={setBeta} labelPlacement="start">
 *     Beta channel
 *   </Switch>
 */

import { forwardRef, useState, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

export type SwitchSize = "sm" | "md" | "lg";

// Track / thumb dimensions in px. Padding (2px) keeps the thumb inset from
// the track edge in both states.
const SIZE_METRICS = {
  sm: { trackWidth: 30, trackHeight: 16, thumb: 12, font: breeze.text.xs },
  md: { trackWidth: 38, trackHeight: 20, thumb: 16, font: breeze.text.sm },
  lg: { trackWidth: 46, trackHeight: 24, thumb: 20, font: breeze.text.base },
} as const;

const THUMB_INSET = 2;

const useStyles = makeStyles({
  root: {
    display: "inline-flex",
    alignItems: "center",
    columnGap: "8px",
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
  // The visible track. `flexShrink: 0` keeps it from collapsing when the
  // label text is long.
  track: {
    position: "relative",
    flexShrink: 0,
    boxSizing: "border-box",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.strokeStrong,
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": {
      backgroundColor: breeze.color.text3,
    },
  },
  // `&&` raises specificity above track:hover so the checked fill wins.
  trackChecked: {
    "&&": {
      backgroundColor: breeze.color.brand,
    },
    ":hover": {
      "&&": {
        backgroundColor: breeze.color.brandHover,
      },
    },
  },
  trackFocus: {
    boxShadow: `0 0 0 3px ${breeze.color.brandSoft}`,
  },
  // Thumb: elevated white disc with a soft shadow, translated along the
  // track. Position is driven by `transform` so the slide stays on the
  // compositor.
  thumb: {
    position: "absolute",
    top: "50%",
    left: `${THUMB_INSET}px`,
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.elevated,
    boxShadow: breeze.shadow.sm,
    transform: "translateY(-50%)",
    transitionProperty: "transform",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    pointerEvents: "none",
  },
  thumbOn: {
    "&&": {
      transform: "translateY(-50%) translateX(var(--breeze-switch-travel))",
    },
  },
  label: {
    color: breeze.color.text,
    lineHeight: "1.4",
  },
});

export interface SwitchProps {
  /** Whether the switch is on. Leave undefined for uncontrolled use. */
  checked?: boolean;
  /** Initial value for uncontrolled use. */
  defaultChecked?: boolean;
  /** Called with the next checked state. */
  onChange?: (checked: boolean) => void;
  /** Label content rendered beside the track. */
  children?: ReactNode;
  /** Where the label sits relative to the track. Defaults to "end". */
  labelPlacement?: "start" | "end";
  /** Size preset. */
  size?: SwitchSize;
  /** Disables interaction. */
  disabled?: boolean;
  /** Accessible name when there is no visible label. */
  "aria-label"?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  function Switch(
    {
      checked,
      defaultChecked = false,
      onChange,
      children,
      labelPlacement = "end",
      size = "md",
      disabled = false,
      className,
      style,
      "aria-label": ariaLabel,
    },
    ref,
  ) {
    const styles = useStyles();
    const m = SIZE_METRICS[size];
    const [focused, setFocused] = useState(false);
    const [innerChecked, setInnerChecked] = useState(defaultChecked);

    const isControlled = checked !== undefined;
    const on = isControlled ? checked : innerChecked;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = e.target.checked;
      if (!isControlled) setInnerChecked(next);
      onChange?.(next);
    };

    // Distance the thumb travels: track width minus both insets and the
    // thumb diameter.
    const travel = m.trackWidth - m.thumb - THUMB_INSET * 2;

    const rootClasses = [
      styles.root,
      disabled ? styles.rootDisabled : "",
      className ?? "",
    ]
        .filter(Boolean)
        .join(" ");

    const trackClasses = [
      styles.track,
      on ? styles.trackChecked : "",
      focused ? styles.trackFocus : "",
    ]
        .filter(Boolean)
        .join(" ");

    const labelNode =
      children != null ? (
        <span className={styles.label} style={{ fontSize: m.font }}>
          {children}
        </span>
      ) : null;

    return (
      <label
        className={rootClasses}
        style={{
          ...style,
          ["--breeze-switch-travel" as string]: `${travel}px`,
          flexDirection: labelPlacement === "start" ? "row-reverse" : "row",
        }}
      >
        <input
          ref={ref}
          type="checkbox"
          role="switch"
          className={styles.input}
          checked={on}
          onChange={handleChange}
          disabled={disabled}
          aria-label={ariaLabel}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        <span
          className={trackClasses}
          style={{
            width: `${m.trackWidth}px`,
            height: `${m.trackHeight}px`,
          }}
          aria-hidden="true"
        >
          <span
            className={`${styles.thumb} ${on ? styles.thumbOn : ""}`}
            style={{ width: `${m.thumb}px`, height: `${m.thumb}px` }}
          />
        </span>
        {labelNode}
      </label>
    );
  },
);
