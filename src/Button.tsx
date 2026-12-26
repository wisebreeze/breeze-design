/**
 * BreezeButton — native button for the Breeze design system.
 *
 * Five variants (per the design spec):
 *   - primary : solid brand fill, white text
 *   - default : solid stroke border, transparent bg
 *   - dashed  : dashed stroke border, transparent bg
 *   - text    : no border, no fill — plain text
 *   - link    : brand-colored text, underline on hover
 *
 * Cross-cutting props:
 *   - danger  : swaps brand → danger red for primary/default/dashed,
 *               and text color → danger red for text/link
 *   - loading : shows an inline SVG spinner (replaces the leading icon),
 *               disables pointer events, keeps label visible
 *   - disabled: muted appearance, no pointer events
 *   - size    : sm | md | lg
 *   - icon    : ReactNode placed before (or after) the label
 *   - iconPosition : "start" | "end"
 *
 * Content:
 *   - children : text or any custom ReactNode
 *   - icon-only buttons: pass `icon` without children (auto square padding)
 *
 * Renders a native <button> — no Fluent UI dependency.
 */

import {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import { makeStyles } from "./style/react";
import { breeze } from "./tokens";
import { useBreezeWindowSize } from "./Provider";
import { Spinner } from "./Spinner";

export type ButtonVariant = "primary" | "default" | "dashed" | "text" | "link";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonIconPosition = "start" | "end";

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color"> {
  /** Visual style. */
  variant?: ButtonVariant;
  /** Size preset. */
  size?: ButtonSize;
  /** Danger state — uses red instead of brand. */
  danger?: boolean;
  /** Loading state — shows spinner, disables interaction. */
  loading?: boolean;
  /** Icon element placed alongside the label. */
  icon?: ReactNode;
  /** Icon placement relative to the label. */
  iconPosition?: ButtonIconPosition;
  children?: ReactNode;
}

const useStyles = makeStyles({
  root: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    columnGap: "6px",
    borderRadius: breeze.radius.md,
    // Use the border shorthand — Griffel's makeStyles doesn't support
    // borderStyle / borderWidth / borderColor as individual properties.
    border: `1px solid transparent`,
    fontFamily: breeze.font.family,
    fontWeight: breeze.weight.medium,
    lineHeight: "1",
    whiteSpace: "nowrap",
    userSelect: "none",
    cursor: "pointer",
    transitionProperty: "background-color, color, border-color, border-radius, transform, opacity",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":active": { transform: "scale(0.98)" },
    ":focus-visible": {
      outline: `2px solid ${breeze.color.brand}`,
      outlineOffset: "2px",
    },
  },

  // ── Sizes ──────────────────────────────────────────────
  sm: {
    height: "28px",
    paddingInline: "12px",
    fontSize: breeze.text.xs,
  },
  md: {
    height: "32px",
    paddingInline: "16px",
    fontSize: breeze.text.sm,
  },
  lg: {
    height: "40px",
    paddingInline: "20px",
    fontSize: breeze.text.base,
  },
  // Icon-only buttons get square padding (no label to space). They keep
  // the same height as their labeled siblings so adjacent buttons in a
  // row align; aspectRatio:1 makes the width match the height (square).
  iconOnlySm: { height: "28px", aspectRatio: "1", paddingInline: "0" },
  iconOnlyMd: { height: "32px", aspectRatio: "1", paddingInline: "0" },
  iconOnlyLg: { height: "40px", aspectRatio: "1", paddingInline: "0" },

  // ── Primary ────────────────────────────────────────────
  primary: {
    backgroundColor: breeze.color.brand,
    color: breeze.color.textOnBrand,
    ":hover": { backgroundColor: breeze.color.brandHover },
    ":active": { backgroundColor: breeze.color.brandPressed },
  },
  primaryDanger: {
    backgroundColor: breeze.color.danger,
    color: breeze.color.textOnBrand,
    ":hover": { backgroundColor: breeze.color.dangerHover },
    ":active": { backgroundColor: breeze.color.dangerPressed },
  },

  // ── Default (solid border) ─────────────────────────────
  default: {
    backgroundColor: "transparent",
    color: breeze.color.text,
    // `&&` lifts specificity above root's `border: 1px solid transparent`
    // so the visible border always wins.
    "&&": {
      border: `1px solid ${breeze.color.stroke}`,
    },
    ":hover": {
      "&&": {
        border: `1px solid ${breeze.color.brand}`,
      },
      color: breeze.color.brand,
    },
    ":active": {
      "&&": {
        border: `1px solid ${breeze.color.brandPressed}`,
      },
      color: breeze.color.brandPressed,
    },
  },
  defaultDanger: {
    backgroundColor: "transparent",
    color: breeze.color.danger,
    "&&": {
      border: `1px solid ${breeze.color.danger}`,
    },
    ":hover": {
      backgroundColor: breeze.color.dangerSoft,
    },
    ":active": {
      "&&": {
        border: `1px solid ${breeze.color.dangerPressed}`,
      },
      color: breeze.color.dangerPressed,
    },
  },

  // ── Dashed ─────────────────────────────────────────────
  // The dashed outline is always painted, including at rest. Use the strong
  // outline role so the resting border reads clearly on both surfaces instead
  // of fading into the background.
  dashed: {
    backgroundColor: "transparent",
    color: breeze.color.text,
    "&&": {
      border: `1px dashed ${breeze.color.strokeStrong}`,
    },
    ":hover": {
      "&&": {
        border: `1px dashed ${breeze.color.brand}`,
      },
      color: breeze.color.brand,
    },
    ":active": {
      "&&": {
        border: `1px dashed ${breeze.color.brandPressed}`,
      },
      color: breeze.color.brandPressed,
    },
  },
  dashedDanger: {
    backgroundColor: "transparent",
    color: breeze.color.danger,
    "&&": {
      border: `1px dashed ${breeze.color.danger}`,
    },
    ":hover": { backgroundColor: breeze.color.dangerSoft },
    ":active": {
      "&&": {
        border: `1px dashed ${breeze.color.dangerPressed}`,
      },
      color: breeze.color.dangerPressed,
    },
  },

  // ── Text ────────────────────────────────────────────────
  text: {
    backgroundColor: "transparent",
    color: breeze.color.text,
    border: "1px solid transparent",
    ":hover": {
      backgroundColor: breeze.color.cardHover,
      color: breeze.color.brand,
    },
    ":active": {
      backgroundColor: breeze.color.surface2,
      color: breeze.color.brandPressed,
    },
  },
  textDanger: {
    backgroundColor: "transparent",
    color: breeze.color.danger,
    border: "1px solid transparent",
    ":hover": {
      backgroundColor: breeze.color.dangerSoft,
    },
    ":active": {
      color: breeze.color.dangerPressed,
    },
  },

  // ── Link ────────────────────────────────────────────────
  link: {
    backgroundColor: "transparent",
    color: breeze.color.brand,
    border: "1px solid transparent",
    height: "auto",
    paddingInline: "0",
    ":hover": {
      color: breeze.color.brandHover,
      textDecoration: "underline",
    },
    ":active": {
      color: breeze.color.brandPressed,
    },
  },
  linkDanger: {
    backgroundColor: "transparent",
    color: breeze.color.danger,
    border: "1px solid transparent",
    height: "auto",
    paddingInline: "0",
    ":hover": {
      color: breeze.color.dangerHover,
      textDecoration: "underline",
    },
    ":active": {
      color: breeze.color.dangerPressed,
    },
  },

  // ── States ──────────────────────────────────────────────
  disabled: {
    cursor: "not-allowed",
    opacity: "0.45",
    ":active": { transform: "none" },
  },
  loading: {
    cursor: "default",
    ":active": { transform: "none" },
  },

  // ── Content layout ─────────────────────────────────────
  content: {
    display: "inline-flex",
    alignItems: "center",
    columnGap: "6px",
  },
});

function variantClass(
  styles: ReturnType<typeof useStyles>,
  variant: ButtonVariant,
  danger: boolean,
) {
  switch (variant) {
    case "primary":
      return danger ? styles.primaryDanger : styles.primary;
    case "default":
      return danger ? styles.defaultDanger : styles.default;
    case "dashed":
      return danger ? styles.dashedDanger : styles.dashed;
    case "text":
      return danger ? styles.textDanger : styles.text;
    case "link":
      return danger ? styles.linkDanger : styles.link;
  }
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "default",
      size = "md",
      danger = false,
      loading = false,
      disabled = false,
      icon,
      iconPosition = "start",
      className,
      children,
      type = "button",
      ...rest
    },
    ref,
  ) {
    const styles = useStyles();
    const hasChildren = children !== undefined && children !== null && children !== "";
    const isIconOnly = !!icon && !hasChildren;

    // Responsive shape: desktop (large) uses a small corner radius for a
    // crisp rectangular look; small/medium windows use a full capsule.
    const { size: windowSize } = useBreezeWindowSize();
    const radius =
      windowSize === "large" ? breeze.radius.sm : breeze.radius.full;

    // Icon-only buttons use square padding so the icon stays centered.
    const sizeClass = isIconOnly
      ? size === "sm" ? styles.iconOnlySm
        : size === "lg" ? styles.iconOnlyLg
        : styles.iconOnlyMd
      : size === "sm" ? styles.sm
        : size === "lg" ? styles.lg
        : styles.md;

    const showSpinner = loading;
    const showIcon = icon && !showSpinner;
    const iconAtEnd = iconPosition === "end";

    const { style: restStyle, ...otherRest } = rest;

    const classes = [
      styles.root,
      sizeClass,
      variantClass(styles, variant, danger),
      disabled && styles.disabled,
      loading && styles.loading,
      className,
    ].filter(Boolean).join(" ");

    return (
      <button
        ref={ref}
        type={type}
        className={classes}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        style={{ borderRadius: radius, ...restStyle }}
        {...otherRest}
      >
        {showSpinner && <Spinner size="tiny" />}
        {showIcon && !iconAtEnd && icon}
        {hasChildren && <span className={styles.content}>{children}</span>}
        {showIcon && iconAtEnd && icon}
      </button>
    );
  },
);

// ── ButtonGroup ──────────────────────────────────────────────────────

/**
 * BreezeButtonGroup — lay out multiple Buttons in a connected row.
 *
 * Adjacent buttons share their borders (the inner border between two
 * buttons collapses to 1px) and only the group's outer corners round off.
 * Pass `vertical` to stack them instead.
 *
 *   - size: applies to every button in the group.
 *   - variant: applies to every button (each button can still override).
 *   - vertical: stack vertically; corners round on top/bottom.
 *
 * Usage:
 *   <ButtonGroup>
 *     <Button>One</Button>
 *     <Button>Two</Button>
 *     <Button>Three</Button>
 *   </ButtonGroup>
 *
 *   <ButtonGroup variant="primary" size="sm">
 *     <Button>Save</Button>
 *     <Button>Cancel</Button>
 *   </ButtonGroup>
 */

export interface ButtonGroupProps {
  children: ReactNode;
  /** Size preset applied to every button. */
  size?: ButtonSize;
  /** Default variant for buttons that don't set their own. */
  variant?: ButtonVariant;
  /** Stack vertically instead of horizontally. */
  vertical?: boolean;
  className?: string;
  style?: CSSProperties;
}

const groupStyles = makeStyles({
  group: {
    display: "inline-flex",
  },
  groupVertical: {
    flexDirection: "column",
    alignItems: "stretch",
  },
  // Negative margins make siblings overlap the hovered button's right border.
  // Raise the hovered item so its own border paints above the neighbours.
  groupItemHorizontal: {
    position: "relative",
    ":hover": { zIndex: "1" },
  },
  // Keep the normal hover / pressed darkening, but clip the background to the
  // padding box and paint the 1px border in the base brand colour. Otherwise
  // the border area also gets the dark hover fill and reads as an outer ring.
  groupItemPrimaryEdge: {
    "&&": {
      backgroundClip: "padding-box",
      border: "1px solid var(--breeze-group-base-bg)",
    },
  },
  groupItemVertical: {
    position: "relative",
    ":hover": { zIndex: "1" },
  },
  // Borderless variants (primary/text/link) have a transparent border, so
  // draw the inner divider with inset shadows. Only the *inner* edge gets a
  // shadow — first/last items keep their outer edge clean. Bordered buttons
  // use their own hover border; adding a shadow there doubled the edge to 2px.
  groupItemBorderlessFirstHorizontal: {
    ":hover": {
      boxShadow: `inset -1px 0 0 0 var(--breeze-group-divider, transparent)`,
    },
  },
  groupItemBorderlessLastHorizontal: {
    ":hover": {
      boxShadow: `inset 1px 0 0 0 var(--breeze-group-divider, transparent)`,
    },
  },
  groupItemBorderlessMiddleHorizontal: {
    ":hover": {
      boxShadow: `inset 1px 0 0 0 var(--breeze-group-divider, transparent), inset -1px 0 0 0 var(--breeze-group-divider, transparent)`,
    },
  },
  groupItemBorderlessFirstVertical: {
    ":hover": {
      boxShadow: `inset 0 -1px 0 0 var(--breeze-group-divider, transparent)`,
    },
  },
  groupItemBorderlessLastVertical: {
    ":hover": {
      boxShadow: `inset 0 1px 0 0 var(--breeze-group-divider, transparent)`,
    },
  },
  groupItemBorderlessMiddleVertical: {
    ":hover": {
      boxShadow: `inset 0 1px 0 0 var(--breeze-group-divider, transparent), inset 0 -1px 0 0 var(--breeze-group-divider, transparent)`,
    },
  },
});

export function ButtonGroup({
  children,
  size,
  variant,
  vertical = false,
  className,
  style,
}: ButtonGroupProps) {
  const styles = groupStyles();
  const arr = Children.toArray(children).filter(isValidElement);
  const R = "6px";

  return (
    <div
      className={[styles.group, vertical && styles.groupVertical, className]
        .filter(Boolean)
        .join(" ")}
      style={style}
    >
      {arr.map((child, i) => {
        const isFirst = i === 0;
        const isLast = i === arr.length - 1;
        const borderRadius = vertical
          ? `${isFirst ? R : "0"} ${isFirst ? R : "0"} ${isLast ? R : "0"} ${isLast ? R : "0"}`
          : `${isFirst ? R : "0"} ${isLast ? R : "0"} ${isLast ? R : "0"} ${isFirst ? R : "0"}`;
        const margin = vertical
          ? `${isFirst ? "0" : "-1px"} 0 0 0`
          : `0 ${isLast ? "0" : "-1px"} 0 0`;
        const effectiveVariant = (child as ReactElement<ButtonProps>).props.variant ?? variant ?? "default";
        const borderless = arr.length > 1 && (
          effectiveVariant === "primary" || effectiveVariant === "text" || effectiveVariant === "link"
        );
        const primaryGroupItem = effectiveVariant === "primary";
        const childProps = (child as ReactElement<ButtonProps>).props;

        return cloneElement(child as ReactElement<ButtonProps>, {
          size: size ?? (child as ReactElement<ButtonProps>).props.size,
          variant: effectiveVariant,
          style: {
            borderRadius,
            margin,
            // CSS variable consumed by the borderless hover rules below —
            // the divider only lights up on the hovered button.
            ["--breeze-group-divider" as string]: breeze.color.brand,
            ["--breeze-group-base-bg" as string]: primaryGroupItem
              ? (childProps.danger ? breeze.color.danger : breeze.color.brand)
              : undefined,
            ...childProps.style,
          },
          className: [
            childProps.className,
            vertical ? styles.groupItemVertical : styles.groupItemHorizontal,
            primaryGroupItem && styles.groupItemPrimaryEdge,
            borderless
              ? (vertical
                ? (isFirst ? styles.groupItemBorderlessFirstVertical
                  : isLast ? styles.groupItemBorderlessLastVertical
                  : styles.groupItemBorderlessMiddleVertical)
                : (isFirst ? styles.groupItemBorderlessFirstHorizontal
                  : isLast ? styles.groupItemBorderlessLastHorizontal
                  : styles.groupItemBorderlessMiddleHorizontal))
              : "",
          ].filter(Boolean).join(" "),
        });
      })}
    </div>
  );
}
