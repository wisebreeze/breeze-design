/**
 * BreezeFlex — flexible box layout container.
 *
 * A thin wrapper around CSS flexbox with typed props for direction,
 * justification, alignment, wrapping, and gap. Saves you from writing
 * inline `style={{ display: "flex", ... }}` everywhere.
 *
 * Props:
 *   - direction: row / column / row-reverse / column-reverse. Default row.
 *   - justify: flex-start / center / flex-end / space-between /
 *     space-around / space-evenly. Default flex-start.
 *   - align: stretch / flex-start / center / flex-end / baseline.
 *     Default stretch.
 *   - wrap: nowrap / wrap / wrap-reverse. Default nowrap.
 *   - gap: number (px) or a named token (xs/sm/md/lg/xl/xxl).
 *   - inline: render as inline-flex instead of flex.
 *
 * Usage:
 *   <Flex direction="column" gap={16}>
 *     <Header />
 *     <Main />
 *   </Flex>
 *
 *   <Flex justify="between" align="center" wrap>
 *     <Logo />
 *     <Nav />
 *     <User />
 *   </Flex>
 */

import { type CSSProperties, type ReactNode } from "react";
import { breeze } from "./tokens";

export type FlexDirection =
  | "row"
  | "column"
  | "row-reverse"
  | "column-reverse";

export type FlexJustify =
  | "start"
  | "center"
  | "end"
  | "between"
  | "around"
  | "evenly";

export type FlexAlign =
  | "stretch"
  | "start"
  | "center"
  | "end"
  | "baseline";

export type FlexWrap = "nowrap" | "wrap" | "wrap-reverse";

export type FlexGap = number | "xs" | "sm" | "md" | "lg" | "xl" | "xxl";

export interface FlexProps {
  children?: ReactNode;
  /** Main-axis direction. Default "row". */
  direction?: FlexDirection;
  /** Main-axis distribution. Default "start". */
  justify?: FlexJustify;
  /** Cross-axis alignment. Default "stretch". */
  align?: FlexAlign;
  /** Wrapping behaviour. Default "nowrap". */
  wrap?: FlexWrap;
  /** Gap between items. Number = px; named tokens use design space tokens. */
  gap?: FlexGap;
  /** Row gap (overrides `gap` for the row axis). */
  rowGap?: FlexGap;
  /** Column gap (overrides `gap` for the column axis). */
  columnGap?: FlexGap;
  /** Render as inline-flex instead of flex. Default false. */
  inline?: boolean;
  /** Flex shorthand on the container (rarely needed). */
  flex?: string;
  /** Flex-grow on the container. */
  grow?: number;
  /** Flex-shrink on the container. */
  shrink?: number;
  /** Flex-basis on the container. */
  basis?: string | number;
  className?: string;
  style?: CSSProperties;
}

const GAP_MAP: Record<Exclude<FlexGap, number>, string> = {
  xs: breeze.space.xs,
  sm: breeze.space.sm,
  md: breeze.space.md,
  lg: breeze.space.lg,
  xl: breeze.space.xl,
  xxl: breeze.space.xxl,
};

const JUSTIFY_MAP: Record<FlexJustify, string> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  between: "space-between",
  around: "space-around",
  evenly: "space-evenly",
};

const ALIGN_MAP: Record<FlexAlign, string> = {
  stretch: "stretch",
  start: "flex-start",
  center: "center",
  end: "flex-end",
  baseline: "baseline",
};

function resolveGap(gap: FlexGap | undefined): string | undefined {
  if (gap === undefined) return undefined;
  if (typeof gap === "number") return `${gap}px`;
  return GAP_MAP[gap];
}

export function Flex({
  children,
  direction = "row",
  justify = "start",
  align = "stretch",
  wrap = "nowrap",
  gap,
  rowGap,
  columnGap,
  inline = false,
  flex,
  grow,
  shrink,
  basis,
  className,
  style,
}: FlexProps) {
  const resolvedStyle: CSSProperties = {
    display: inline ? "inline-flex" : "flex",
    flexDirection: direction,
    justifyContent: JUSTIFY_MAP[justify],
    alignItems: ALIGN_MAP[align],
    flexWrap: wrap,
    ...style,
  };

  const g = resolveGap(gap);
  if (g !== undefined) resolvedStyle.gap = g;
  const rg = resolveGap(rowGap);
  if (rg !== undefined) resolvedStyle.rowGap = rg;
  const cg = resolveGap(columnGap);
  if (cg !== undefined) resolvedStyle.columnGap = cg;

  if (flex !== undefined) resolvedStyle.flex = flex;
  if (grow !== undefined) resolvedStyle.flexGrow = grow;
  if (shrink !== undefined) resolvedStyle.flexShrink = shrink;
  if (basis !== undefined) {
    resolvedStyle.flexBasis = typeof basis === "number" ? `${basis}px` : basis;
  }

  return (
    <div className={className} style={resolvedStyle}>
      {children}
    </div>
  );
}
