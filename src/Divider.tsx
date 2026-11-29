/**
 * BreezeDivider — horizontal or vertical separator line.
 *
 * A native <div> styled as a 1px stroke line. Supports:
 *   - orientation: "horizontal" (default) | "vertical"
 *   - label: optional text/ReactNode centered on the line (horizontal
 *     only). The line is split into two segments around the label with
 *     spacing on both sides.
 *   - spacing: controls the vertical margin (horizontal) or horizontal
 *     margin (vertical) — i.e. how much breathing room the divider has
 *     from surrounding content. xs/sm/md/lg/xl/none.
 *   - variant: "solid" (default) | "dashed" | "dotted"
 *
 * Horizontal without label: a full-width 1px line.
 * Horizontal with label: a flex row — line | label | line — where the
 *   lines flex:1 and the label has horizontal padding. This is the
 *   classic "OR" / section divider pattern.
 * Vertical: a 1px-wide, full-height line. Height comes from the parent's
 *   flex row — set the parent to display:flex; align-items:center and
 *   the divider will stretch (align-self: stretch by default). Use
 *   `spacing` to add horizontal margins so it doesn't kiss its neighbors.
 *
 * Usage:
 *   <Divider />
 *   <Divider label="或" />
 *   <Divider label={<Text variant="caption">高级选项</Text>} spacing="lg" />
 *   <Divider orientation="vertical" spacing="md" />
 *   <Divider variant="dashed" />
 */

import { type ReactNode } from "react";
import { makeStyles } from "@fluentui/react-components";
import { breeze } from "./tokens";

export type DividerOrientation = "horizontal" | "vertical";
export type DividerVariant = "solid" | "dashed" | "dotted";
export type DividerSpacing = "none" | "xs" | "sm" | "md" | "lg" | "xl";

export interface DividerProps {
  /** Line direction. Default "horizontal". */
  orientation?: DividerOrientation;
  /** Line style. Default "solid". */
  variant?: DividerVariant;
  /**
   * Breathing room around the divider.
   *   - horizontal: vertical margin (top + bottom)
   *   - vertical: horizontal margin (left + right)
   * Default "md".
   */
  spacing?: DividerSpacing;
  /**
   * Optional label centered on the line. Horizontal only — ignored
   * for vertical dividers. Can be a string or any ReactNode (e.g.
   * <Text variant="caption">).
   */
  label?: ReactNode;
  /** Label alignment when a label is present. Default "center". */
  align?: "start" | "center" | "end";
  className?: string;
}

const useStyles = makeStyles({
  // ── Horizontal ──────────────────────────────────────────────
  hRoot: {
    display: "flex",
    alignItems: "center",
    width: "100%",
    border: "none",
  },
  hLine: {
    flex: 1,
    borderTopWidth: "1px",
    borderTopStyle: "solid",
    borderTopColor: breeze.color.stroke,
  },
  hLineDashed: { borderTopStyle: "dashed" },
  hLineDotted: { borderTopStyle: "dotted" },
  label: {
    flexShrink: 0,
    padding: `0 ${breeze.space.md}`,
    color: breeze.color.text2,
    fontSize: breeze.text.sm,
    fontWeight: breeze.weight.normal,
    lineHeight: "20px",
    whiteSpace: "nowrap",
  },
  // ── Vertical ────────────────────────────────────────────────
  vRoot: {
    alignSelf: "stretch",
    width: "0",
    borderLeftWidth: "1px",
    borderLeftStyle: "solid",
    borderLeftColor: breeze.color.stroke,
  },
  vRootDashed: { borderLeftStyle: "dashed" },
  vRootDotted: { borderLeftStyle: "dotted" },
  // ── Spacing ─────────────────────────────────────────────────
  // Horizontal: vertical margin. Vertical: horizontal margin.
  spNoneH: { marginBlock: "0" },
  spXsH: { marginBlock: breeze.space.xs },
  spSmH: { marginBlock: breeze.space.sm },
  spMdH: { marginBlock: breeze.space.md },
  spLgH: { marginBlock: breeze.space.lg },
  spXlH: { marginBlock: breeze.space.xl },
  spNoneV: { marginInline: "0" },
  spXsV: { marginInline: breeze.space.xs },
  spSmV: { marginInline: breeze.space.sm },
  spMdV: { marginInline: breeze.space.md },
  spLgV: { marginInline: breeze.space.lg },
  spXlV: { marginInline: breeze.space.xl },
});

const SPACING_H: Record<DividerSpacing, "spNoneH" | "spXsH" | "spSmH" | "spMdH" | "spLgH" | "spXlH"> = {
  none: "spNoneH",
  xs: "spXsH",
  sm: "spSmH",
  md: "spMdH",
  lg: "spLgH",
  xl: "spXlH",
};

const SPACING_V: Record<DividerSpacing, "spNoneV" | "spXsV" | "spSmV" | "spMdV" | "spLgV" | "spXlV"> = {
  none: "spNoneV",
  xs: "spXsV",
  sm: "spSmV",
  md: "spMdV",
  lg: "spLgV",
  xl: "spXlV",
};

export function Divider({
  orientation = "horizontal",
  variant = "solid",
  spacing = "md",
  label,
  align = "center",
  className,
}: DividerProps) {
  const styles = useStyles();

  if (orientation === "vertical") {
    const vClasses = [
      styles.vRoot,
      variant === "dashed" ? styles.vRootDashed : "",
      variant === "dotted" ? styles.vRootDotted : "",
      styles[SPACING_V[spacing]],
      className ?? "",
    ].filter(Boolean).join(" ");
    return <div className={vClasses} role="separator" aria-orientation="vertical" />;
  }

  // Horizontal
  const rootClasses = [
    styles.hRoot,
    styles[SPACING_H[spacing]],
    className ?? "",
  ].filter(Boolean).join(" ");

  const lineClass = [
    styles.hLine,
    variant === "dashed" ? styles.hLineDashed : "",
    variant === "dotted" ? styles.hLineDotted : "",
  ].filter(Boolean).join(" ");

  // No label: a single line spanning full width.
  if (!label) {
    return (
      <div className={rootClasses} role="separator" aria-orientation="horizontal">
        <div className={lineClass} style={{ width: "100%" }} />
      </div>
    );
  }

  // With label: line | label | line, with align controlling which
  // segments flex. center → both flex:1; start → only right flexes;
  // end → only left flexes.
  const leftFlex = align === "end" ? "0 0 auto" : "1 1 0";
  const rightFlex = align === "start" ? "0 0 auto" : "1 1 0";

  return (
    <div className={rootClasses} role="separator" aria-orientation="horizontal">
      <div className={lineClass} style={{ flex: leftFlex }} />
      <div className={styles.label}>{label}</div>
      <div className={lineClass} style={{ flex: rightFlex }} />
    </div>
  );
}
