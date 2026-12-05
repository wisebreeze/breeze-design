/**
 * BreezeGrid — CSS grid layout container.
 *
 * A thin wrapper around CSS grid with typed props for columns, rows, gaps,
 * and alignment. Supports both explicit track counts (number) and custom
 * track templates (string).
 *
 * Props:
 *   - columns: number of equal columns, or a custom grid-template-columns
 *     string (e.g. "1fr 2fr 1fr" or "repeat(3, 1fr)"). Default 1.
 *   - rows: number of equal rows, or a custom grid-template-rows string.
 *   - gap: number (px) or named token — applies to both row and column gap.
 *   - rowGap / columnGap: override individual axes.
 *   - justifyItems / alignItems: grid-item alignment within cells.
 *   - justifyContent / alignItems: grid-track alignment within container.
 *   - autoFlow: row / column / dense / row-dense / column-dense.
 *   - areas: grid-template-areas string array.
 *
 * Usage:
 *   <Grid columns={3} gap={16}>
 *     <Card />
 *     <Card />
 *     <Card />
 *   </Grid>
 *
 *   <Grid columns="1fr 2fr" rows="auto 1fr" gap={{ row: 8, col: 12 }}>
 *     <Header />
 *     <Sidebar />
 *     <Main />
 *   </Grid>
 */

import { type CSSProperties, type ReactNode } from "react";
import { breeze } from "./tokens";

export type GridGap = number | "xs" | "sm" | "md" | "lg" | "xl" | "xxl";

export type GridItemAlign =
  | "start"
  | "center"
  | "end"
  | "stretch"
  | "baseline";

export type GridTrackAlign =
  | "start"
  | "center"
  | "end"
  | "stretch"
  | "space-around"
  | "space-between"
  | "space-evenly";

export type GridAutoFlow =
  | "row"
  | "column"
  | "dense"
  | "row-dense"
  | "column-dense";

export interface GridProps {
  children?: ReactNode;
  /**
   * Column tracks. A number renders N equal columns (1fr each); a string
   * is used verbatim as grid-template-columns. Default 1.
   */
  columns?: number | string;
  /**
   * Row tracks. A number renders N equal rows (1fr each); a string is
   * used verbatim as grid-template-rows.
   */
  rows?: number | string;
  /** Gap between all tracks. Number = px; named tokens use design tokens. */
  gap?: GridGap;
  /** Row gap (overrides `gap` for rows). */
  rowGap?: GridGap;
  /** Column gap (overrides `gap` for columns). */
  columnGap?: GridGap;
  /** Inline alignment of items within their grid area. */
  justifyItems?: GridItemAlign;
  /** Block alignment of items within their grid area. */
  alignItems?: GridItemAlign;
  /** Inline alignment of the grid tracks within the container. */
  justifyContent?: GridTrackAlign;
  /** Block alignment of the grid tracks within the container. */
  alignContent?: GridTrackAlign;
  /** Auto-placement flow. Default "row". */
  autoFlow?: GridAutoFlow;
  /** grid-template-areas, each string is one row. */
  areas?: string[];
  /** Auto-column track size (e.g. "200px", "1fr", "minmax(100px, 1fr)"). */
  autoColumns?: string;
  /** Auto-row track size. */
  autoRows?: string;
  className?: string;
  style?: CSSProperties;
}

const GAP_MAP: Record<Exclude<GridGap, number>, string> = {
  xs: breeze.space.xs,
  sm: breeze.space.sm,
  md: breeze.space.md,
  lg: breeze.space.lg,
  xl: breeze.space.xl,
  xxl: breeze.space.xxl,
};

const ITEM_ALIGN_MAP: Record<GridItemAlign, string> = {
  start: "start",
  center: "center",
  end: "end",
  stretch: "stretch",
  baseline: "baseline",
};

const TRACK_ALIGN_MAP: Record<GridTrackAlign, string> = {
  start: "start",
  center: "center",
  end: "end",
  stretch: "stretch",
  "space-around": "space-around",
  "space-between": "space-between",
  "space-evenly": "space-evenly",
};

const AUTO_FLOW_MAP: Record<GridAutoFlow, string> = {
  row: "row",
  column: "column",
  dense: "dense",
  "row-dense": "row dense",
  "column-dense": "column dense",
};

function resolveGap(gap: GridGap | undefined): string | undefined {
  if (gap === undefined) return undefined;
  if (typeof gap === "number") return `${gap}px`;
  return GAP_MAP[gap];
}

function resolveTracks(tracks: number | string | undefined): string | undefined {
  if (tracks === undefined) return undefined;
  if (typeof tracks === "number") return `repeat(${tracks}, 1fr)`;
  return tracks;
}

export function Grid({
  children,
  columns = 1,
  rows,
  gap,
  rowGap,
  columnGap,
  justifyItems,
  alignItems,
  justifyContent,
  alignContent,
  autoFlow = "row",
  areas,
  autoColumns,
  autoRows,
  className,
  style,
}: GridProps) {
  const resolvedStyle: CSSProperties = {
    display: "grid",
    gridTemplateColumns: resolveTracks(columns),
    ...style,
  };

  const tmplRows = resolveTracks(rows);
  if (tmplRows !== undefined) resolvedStyle.gridTemplateRows = tmplRows;

  const g = resolveGap(gap);
  if (g !== undefined) resolvedStyle.gap = g;
  const rg = resolveGap(rowGap);
  if (rg !== undefined) resolvedStyle.rowGap = rg;
  const cg = resolveGap(columnGap);
  if (cg !== undefined) resolvedStyle.columnGap = cg;

  if (justifyItems) resolvedStyle.justifyItems = ITEM_ALIGN_MAP[justifyItems];
  if (alignItems) resolvedStyle.alignItems = ITEM_ALIGN_MAP[alignItems];
  if (justifyContent) resolvedStyle.justifyContent = TRACK_ALIGN_MAP[justifyContent];
  if (alignContent) resolvedStyle.alignContent = TRACK_ALIGN_MAP[alignContent];
  resolvedStyle.gridAutoFlow = AUTO_FLOW_MAP[autoFlow];

  if (areas && areas.length > 0) {
    resolvedStyle.gridTemplateAreas = areas.map((a) => `"${a}"`).join(" ");
  }
  if (autoColumns) resolvedStyle.gridAutoColumns = autoColumns;
  if (autoRows) resolvedStyle.gridAutoRows = autoRows;

  return (
    <div className={className} style={resolvedStyle}>
      {children}
    </div>
  );
}
