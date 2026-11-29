/**
 * BreezeText — typography primitives.
 *
 * Native Breeze component. Replaces Fluent UI's Title2 / Body1 / Caption1
 * with a single component whose `variant` picks the token-driven size +
 * weight. Keeps the migration simple: swap the import, change the prop.
 *
 * The `keyboard` variant renders a WinUI 3 / macOS-style key cap: a small
 * rounded mono-font chip with a solid 2px bottom edge that reads as the
 * key's side/thickness — the protruding 3D feel of a physical key. Use it
 * for shortcut hints (e.g. <Text variant="keyboard" as="kbd">Ctrl</Text>).
 *
 * The `code` variant renders a flat brand-tinted chip for inline identifiers.
 *
 * Formatting marks (`mark`, `strikethrough`, `underline`, `bold`, `italic`)
 * are boolean props that layer on top of any variant. They are applied as
 * inline styles so they always win over the variant's makeStyles rules and
 * so `strikethrough` + `underline` can combine into one `text-decoration`.
 *
 * `shimmer` animates a soft gradient sweep across the text — the "AI is
 * thinking" pulse. The sweep is a brand-tinted linear-gradient masked by
 * the text glyphs (background-clip: text), so only the letters shimmer,
 * not a background block. Respects prefers-reduced-motion (animation
 * disabled, gradient stays as a static tint).
 */

import { type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@fluentui/react-components";
import { breeze } from "./tokens";

const useStyles = makeStyles({
  display: { fontSize: breeze.text.xxxl, fontWeight: breeze.weight.bold, lineHeight: "36px", color: breeze.color.text },
  title: { fontSize: breeze.text.xxl, fontWeight: breeze.weight.bold, lineHeight: "32px", color: breeze.color.text },
  heading: { fontSize: breeze.text.xl, fontWeight: breeze.weight.semibold, lineHeight: "28px", color: breeze.color.text },
  subheading: { fontSize: breeze.text.lg, fontWeight: breeze.weight.semibold, lineHeight: "24px", color: breeze.color.text },
  body: { fontSize: breeze.text.base, fontWeight: breeze.weight.normal, lineHeight: "22px", color: breeze.color.text },
  body2: { fontSize: breeze.text.sm, fontWeight: breeze.weight.normal, lineHeight: "20px", color: breeze.color.text2 },
  caption: { fontSize: breeze.text.xs, fontWeight: breeze.weight.normal, lineHeight: "16px", color: breeze.color.text3 },
  // Key cap: mono font on a tonal chip. The 2px solid bottom edge
  // (strokeStrong) is the key's side — what makes it look raised. A soft
  // drop shadow grounds the cap on the surface below. inline-block so the
  // padding + box-shadow render correctly mid-sentence.
  keyboard: {
    fontFamily: breeze.font.mono,
    fontSize: breeze.text.xs,
    fontWeight: breeze.weight.medium,
    lineHeight: "20px",
    color: breeze.color.text,
    display: "inline-block",
    verticalAlign: "baseline",
    padding: "1px 6px",
    margin: "0 1px",
    borderRadius: breeze.radius.sm,
    background: breeze.color.surface2,
    border: `1px solid ${breeze.color.stroke}`,
    boxShadow: `0 2px 0 ${breeze.color.strokeStrong}, ${breeze.shadow.sm}`,
  },
  // Inline code: neutral mono chip — same surface/stroke/text palette as
  // the `keyboard` key cap, but flat (no 3D bottom edge, no shadow). Reads
  // as a token you reference, visually quieter than brand-tinted. Mono
  // font, slightly smaller than body.
  code: {
    fontFamily: breeze.font.mono,
    fontSize: breeze.text.sm,
    fontWeight: breeze.weight.normal,
    lineHeight: "20px",
    color: breeze.color.text,
    display: "inline-block",
    verticalAlign: "baseline",
    padding: "1px 6px",
    margin: "0 1px",
    borderRadius: breeze.radius.sm,
    background: breeze.color.surface2,
    border: `1px solid ${breeze.color.stroke}`,
  },
  // Shimmer: a brand-tinted linear gradient masked to the text glyphs
  // (background-clip: text, transparent fill). The gradient is 200% wide
  // and translated left→right by an infinite keyframe, so a brighter
  // band sweeps across the letters — the "AI is thinking" pulse. The
  // base color is text-2 (muted) so the sweep reads as a highlight
  // passing over dimmer text, not a flash. prefers-reduced-motion stops
  // the animation; the gradient remains as a static brand tint.
  shimmer: {
    backgroundClip: "text",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    color: "transparent",
    backgroundImage: `linear-gradient(90deg, ${breeze.color.text2} 0%, ${breeze.color.text2} 35%, ${breeze.color.brand} 50%, ${breeze.color.text2} 65%, ${breeze.color.text2} 100%)`,
    backgroundSize: "200% 100%",
    backgroundPosition: "100% 0",
    animationName: {
      "0%": { backgroundPosition: "100% 0" },
      "100%": { backgroundPosition: "-100% 0" },
    },
    animationDuration: "2s",
    animationTimingFunction: breeze.ease.standard,
    animationIterationCount: "infinite",
    "@media (prefers-reduced-motion: reduce)": {
      animation: "none",
    },
  },
});

export type TextVariant =
  | "display"
  | "title"
  | "heading"
  | "subheading"
  | "body"
  | "body2"
  | "caption"
  | "keyboard"
  | "code";

export interface TextProps {
  children: ReactNode;
  variant?: TextVariant;
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "span" | "kbd" | "code" | "mark";
  className?: string;
  style?: CSSProperties;
  /** Highlight with a marker-pen background (amber tint). */
  mark?: boolean;
  /** Strikethrough line through the text. */
  strikethrough?: boolean;
  /** Underline below the text. */
  underline?: boolean;
  /** Bold weight (overrides the variant's weight). */
  bold?: boolean;
  /** Italic style. */
  italic?: boolean;
  /**
   * Animate a soft brand-tinted gradient sweep across the text — the
   * "AI is thinking" pulse. Layers on top of any variant via a second
   * class (needs makeStyles for the keyframes). Respects
   * prefers-reduced-motion.
   */
  shimmer?: boolean;
}

export function Text({
  children,
  variant = "body",
  as: Tag = "span",
  className,
  style,
  mark,
  strikethrough,
  underline,
  bold,
  italic,
  shimmer,
}: TextProps) {
  const styles = useStyles();

  // Formatting marks are applied as inline styles so they always override
  // the variant's makeStyles rules (inline > class) and so strikethrough +
  // underline can combine into a single text-decoration string.
  const marks: CSSProperties = {};
  if (bold) marks.fontWeight = breeze.weight.bold;
  if (italic) marks.fontStyle = "italic";
  if (mark) {
    marks.background = breeze.color.warningSoft;
    marks.borderRadius = "2px";
    marks.padding = "0 2px";
    // Clone the box decoration on each line when the text wraps, so every
    // line gets its own highlight + padding instead of one big block.
    marks.boxDecorationBreak = "clone";
    marks.WebkitBoxDecorationBreak = "clone";
  }
  const decoration = [
    strikethrough ? "line-through" : "",
    underline ? "underline" : "",
  ].filter(Boolean).join(" ");
  if (decoration) marks.textDecoration = decoration;

  const classes = [
    styles[variant],
    shimmer ? styles.shimmer : "",
    className ?? "",
  ].filter(Boolean).join(" ");

  return (
    <Tag
      className={classes}
      style={{ ...marks, ...style }}
    >
      {children}
    </Tag>
  );
}
