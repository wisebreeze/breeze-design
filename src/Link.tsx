/**
 * BreezeLink — inline hyperlink.
 *
 * A native <a> styled as a Breeze link: brand-colored text, underline on
 * hover. Three tones:
 *   - default : brand color, underline on hover
 *   - subtle  : text-2 color, brand on hover + underline on hover
 *   - strong  : brand color, always underlined (for primary CTAs in text)
 *
 * Keyboard-accessible by default (native <a>), supports focus ring,
 * disabled state (muted, no pointer events), and forwards all native
 * <a> attributes (href, target, rel, download, etc.).
 *
 * Usage:
 *   <Link href="https://example.com">Example</Link>
 *   <Link href={url} target="_blank" rel="noreferrer">Open in new tab</Link>
 *   <Link tone="subtle" href="/docs">Documentation</Link>
 *   <Link disabled>Coming soon</Link>
 */

import {
  forwardRef,
  type AnchorHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from "react";
import { makeStyles } from "@fluentui/react-components";
import { breeze } from "./tokens";

export type LinkTone = "default" | "subtle" | "strong";

export interface LinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "color"> {
  /** Visual tone. Default "default". */
  tone?: LinkTone;
  /** Disabled state — muted, no pointer events, no underline. */
  disabled?: boolean;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

const useStyles = makeStyles({
  root: {
    fontFamily: breeze.font.family,
    fontSize: "inherit",
    fontWeight: breeze.weight.normal,
    lineHeight: "inherit",
    display: "inline",
    textDecoration: "none",
    cursor: "pointer",
    // Use the same focus ring color as the rest of Breeze (brand).
    outline: "none",
    transitionProperty: "color, text-decoration-color, opacity",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    // Native <a> doesn't inherit font properties by default in all UAs;
    // force inherit so it matches surrounding Text.
    color: "inherit",
  },
  // default: brand color, underline appears on hover.
  default: {
    // `&&` lifts specificity above root's `color: inherit` so the brand
    // color always wins.
    "&&": {
      color: breeze.color.brand,
    },
    textDecoration: "none",
    "&:hover": {
      textDecoration: "underline",
      textDecorationColor: breeze.color.brand,
      color: breeze.color.brandHover,
    },
    "&:active": {
      color: breeze.color.brandPressed,
    },
    "&:focus-visible": {
      // 2px brand outline, offset so it doesn't clip descenders.
      outline: `2px solid ${breeze.color.brand}`,
      outlineOffset: "2px",
      borderRadius: "2px",
    },
  },
  // subtle: muted text-2 at rest, brand + underline on hover.
  subtle: {
    "&&": {
      color: breeze.color.text2,
    },
    textDecoration: "none",
    "&:hover": {
      color: breeze.color.brand,
      textDecoration: "underline",
      textDecorationColor: breeze.color.brand,
    },
    "&:active": {
      color: breeze.color.brandPressed,
    },
    "&:focus-visible": {
      outline: `2px solid ${breeze.color.brand}`,
      outlineOffset: "2px",
      borderRadius: "2px",
    },
  },
  // strong: brand color, always underlined — for primary CTAs in text.
  strong: {
    "&&": {
      color: breeze.color.brand,
    },
    textDecoration: "underline",
    textDecorationColor: breeze.color.brand,
    "&:hover": {
      color: breeze.color.brandHover,
      textDecorationColor: breeze.color.brandHover,
    },
    "&:active": {
      color: breeze.color.brandPressed,
      textDecorationColor: breeze.color.brandPressed,
    },
    "&:focus-visible": {
      outline: `2px solid ${breeze.color.brand}`,
      outlineOffset: "2px",
      borderRadius: "2px",
    },
  },
  disabled: {
    "&&": {
      color: breeze.color.text3,
    },
    cursor: "not-allowed",
    pointerEvents: "none",
    textDecoration: "none",
    opacity: 0.7,
  },
});

/**
 * BreezeLink — inline hyperlink.
 *
 * Renders a native <a>. Forwards all anchor attributes (href, target,
 * rel, download, etc.). When `disabled`, renders a non-interactive <a>
 * (aria-disabled, no href, pointer-events: none).
 */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  {
    tone = "default",
    disabled = false,
    children,
    className,
    style,
    ...rest
  },
  ref,
) {
  const styles = useStyles();

  const classes = [
    styles.root,
    disabled ? styles.disabled : styles[tone],
    className ?? "",
  ].filter(Boolean).join(" ");

  // When disabled, strip href so the anchor is non-navigable, and mark
  // aria-disabled. Keep the <a> tag (not a <span>) so it still receives
  // focus via tab if needed — but pointer-events:none prevents clicks.
  if (disabled) {
    const { href, target, rel, download, ...disabledRest } = rest;
    void href; void target; void rel; void download;
    return (
      <a
        ref={ref}
        className={classes}
        aria-disabled="true"
        tabIndex={0}
        style={style}
        {...disabledRest}
      >
        {children}
      </a>
    );
  }

  return (
    <a
      ref={ref}
      className={classes}
      style={style}
      {...rest}
    >
      {children}
    </a>
  );
});
