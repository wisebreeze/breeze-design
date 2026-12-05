/**
 * BreezeFlex — flexible box layout with full flex property control.
 *
 * Unlike Space (which is a simplified gap-only flex), Flex exposes every
 * flex container and item property: direction, wrap, justify, align,
 * gap, and per-item grow / shrink / basis / order via the `FlexItem`
 * helper or direct props on children.
 *
 * Container props map directly to CSS flex properties:
 *   - direction → flexDirection
 *   - wrap → flexWrap
 *   - justify → justifyContent
 *   - align → alignItems
 *   - gap → gap (number = px, string = literal)
 *
 * Usage:
 *   <Flex direction="row" justify="between" align="center" gap={12}>
 *     <div>A</div>
 *     <Flex.Item grow={1}><div>B (fills remaining space)</div></Flex.Item>
 *     <div>C</div>
 *   </Flex>
 *
 *   <Flex direction="column" gap="md">
 *     <div>Top</div>
 *     <div>Bottom</div>
 *   </Flex>
 */

import { type CSSProperties, type ReactNode } from "react";
import { breeze } from "./tokens";

// ── Types ─────────────────────────────────────────────────────────────

export type FlexDirection = "row" | "row-reverse" | "column" | "column-reverse";
export type FlexWrap = "nowrap" | "wrap" | "wrap-reverse";
export type FlexJustify =
  | "start"
  | "end"
  | "center"
  | "between"
  | "around"
  | "evenly";
export type FlexAlign =
  | "start"
  | "end"
  | "center"
  | "stretch"
  | "baseline";

export interface FlexProps {
  children?: ReactNode;
  /** Main-axis direction. Default "row". */
  direction?: FlexDirection;
  /** Whether items wrap. Default "nowrap". */
  wrap?: FlexWrap | boolean;
  /** Main-axis distribution. Default "start". */
  justify?: FlexJustify;
  /** Cross-axis alignment. Default "stretch". */
  align?: FlexAlign;
  /**
   * Gap between items. Number = px; named sizes (xs/sm/md/lg/xl/xxl)
   * map to space tokens; string passed through literally. Default 0.
   */
  gap?: number | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | string;
  className?: string;
  style?: CSSProperties;
}

export interface FlexItemProps {
  children?: ReactNode;
  /** flex-grow. Default 0. */
  grow?: number;
  /** flex-shrink. Default 1. */
  shrink?: number;
  /** flex-basis. Number = px, string = literal. Default "auto". */
  basis?: number | string;
  /** Display order among siblings. Default 0. */
  order?: number;
  className?: string;
  style?: CSSProperties;
}

// ── Helpers ───────────────────────────────────────────────────────────

const SPACE_MAP: Record<string, string> = {
  xs: breeze.space.xs,
  sm: breeze.space.sm,
  md: breeze.space.md,
  lg: breeze.space.lg,
  xl: breeze.space.xl,
  xxl: breeze.space.xxl,
};

const JUSTIFY_MAP: Record<FlexJustify, string> = {
  start: "flex-start",
  end: "flex-end",
  center: "center",
  between: "space-between",
  around: "space-around",
  evenly: "space-evenly",
};

const ALIGN_MAP: Record<FlexAlign, string> = {
  start: "flex-start",
  end: "flex-end",
  center: "center",
  stretch: "stretch",
  baseline: "baseline",
};

function resolveGap(gap: FlexProps["gap"]): string | undefined {
  if (gap == null) return undefined;
  if (typeof gap === "number") return `${gap}px`;
  if (gap in SPACE_MAP) return SPACE_MAP[gap];
  return gap;
}

// ── FlexItem ──────────────────────────────────────────────────────────

export function FlexItem({
  children,
  grow = 0,
  shrink = 1,
  basis = "auto",
  order,
  className,
  style,
}: FlexItemProps) {
  const itemStyle: CSSProperties = {
    flexGrow: grow,
    flexShrink: shrink,
    flexBasis: typeof basis === "number" ? `${basis}px` : basis,
    ...style,
  };
  if (order != null) itemStyle.order = order;
  return (
    <div className={className} style={itemStyle}>
      {children}
    </div>
  );
}

// ── Flex ──────────────────────────────────────────────────────────────

export function Flex({
  children,
  direction = "row",
  wrap = "nowrap",
  justify = "start",
  align = "stretch",
  gap,
  className,
  style,
}: FlexProps) {
  const resolvedGap = resolveGap(gap);
  const wrapValue =
    typeof wrap === "boolean" ? (wrap ? "wrap" : "nowrap") : wrap;

  const flexStyle: CSSProperties = {
    display: "flex",
    flexDirection: direction,
    flexWrap: wrapValue,
    justifyContent: JUSTIFY_MAP[justify],
    alignItems: ALIGN_MAP[align],
    ...style,
  };
  if (resolvedGap) flexStyle.gap = resolvedGap;

  return (
    <div className={className} style={flexStyle}>
      {children}
    </div>
  );
}
