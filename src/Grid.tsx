/**
 * BreezeGrid — CSS Grid layout with declarative columns / rows / areas.
 *
 * A thin wrapper around `display: grid` that maps friendly props to the
 * underlying CSS grid properties. Supports:
 *   - columns / rows: number (equal tracks), string (track list), or
 *     array of track sizes.
 *   - gap / rowGap / columnGap: number (px), named space token, or string.
 *   - areas: grid-template-areas (array of row strings).
 *   - justifyItems / alignItems / justify / align (content).
 *   - autoFlow: row / column / dense.
 *
 * Per-item placement is via the `GridItem` helper (column/row span,
 * start/end, area name).
 *
 * Usage:
 *   <Grid columns={3} gap={12}>
 *     <div>A</div>
 *     <div>B</div>
 *     <div>C</div>
 *   </Grid>
 *
 *   <Grid columns="1fr 2fr" rows="auto 1fr" gap="lg">
 *     <Grid.Item area="header"><Header/></Grid.Item>
 *     <Grid.Item area="sidebar"><Sidebar/></Grid.Item>
 *     <Grid.Item area="main"><Main/></Grid.Item>
 *   </Grid>
 */

import { type CSSProperties, type ReactNode } from "react";
import { breeze } from "./tokens";

// ── Types ─────────────────────────────────────────────────────────────

export type GridTrack = number | string;
export type GridTracks = GridTrack | GridTrack[];
export type GridGap = number | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | string;
export type GridAutoFlow = "row" | "column" | "row dense" | "column dense";
export type GridContentAlign =
  | "start"
  | "end"
  | "center"
  | "between"
  | "around"
  | "evenly"
  | "stretch";
export type GridItemAlign =
  | "start"
  | "end"
  | "center"
  | "stretch"
  | "baseline";

export interface GridProps {
  children?: ReactNode;
  /**
   * Grid columns. Number = that many equal tracks; string = literal
   * track list (e.g. "1fr 2fr 1fr"); array = mixed track sizes.
   */
  columns?: GridTracks;
  /** Grid rows. Same format as columns. */
  rows?: GridTracks;
  /** Shorthand for row + column gap. */
  gap?: GridGap;
  /** Row gap only. */
  rowGap?: GridGap;
  /** Column gap only. */
  columnGap?: GridGap;
  /** grid-template-areas — array of row strings. */
  areas?: string[];
  /** grid-auto-flow. Default undefined. */
  autoFlow?: GridAutoFlow;
  /** Distributes the grid tracks within the container (align-content). */
  align?: GridContentAlign;
  /** Distributes the grid tracks within the container (justify-content). */
  justify?: GridContentAlign;
  /** Aligns items within their cell (align-items). Default "stretch". */
  alignItems?: GridItemAlign;
  /** Justifies items within their cell (justify-items). Default "stretch". */
  justifyItems?: GridItemAlign;
  className?: string;
  style?: CSSProperties;
}

export interface GridItemProps {
  children?: ReactNode;
  /** Column start: number, line name, or "span N". */
  columnStart?: number | string;
  /** Column end: number, line name, or "span N". */
  columnEnd?: number | string;
  /** Row start. */
  rowStart?: number | string;
  /** Row end. */
  rowEnd?: number | string;
  /** Shorthand: column span count. */
  columnSpan?: number;
  /** Shorthand: row span count. */
  rowSpan?: number;
  /** Place by area name (grid-area). */
  area?: string;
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

function resolveGap(gap: GridGap | undefined): string | undefined {
  if (gap == null) return undefined;
  if (typeof gap === "number") return `${gap}px`;
  if (gap in SPACE_MAP) return SPACE_MAP[gap];
  return gap;
}

function resolveTracks(tracks: GridTracks | undefined): string | undefined {
  if (tracks == null) return undefined;
  if (typeof tracks === "number") return `repeat(${tracks}, minmax(0, 1fr))`;
  if (typeof tracks === "string") return tracks;
  // Array: map each entry; numbers become "Nfr", strings pass through.
  return tracks
    .map((t) => (typeof t === "number" ? `${t}fr` : t))
    .join(" ");
}

const CONTENT_ALIGN_MAP: Record<GridContentAlign, string> = {
  start: "start",
  end: "end",
  center: "center",
  between: "space-between",
  around: "space-around",
  evenly: "space-evenly",
  stretch: "stretch",
};

const ITEM_ALIGN_MAP: Record<GridItemAlign, string> = {
  start: "start",
  end: "end",
  center: "center",
  stretch: "stretch",
  baseline: "baseline",
};

// ── GridItem ──────────────────────────────────────────────────────────

export function GridItem({
  children,
  columnStart,
  columnEnd,
  rowStart,
  rowEnd,
  columnSpan,
  rowSpan,
  area,
  className,
  style,
}: GridItemProps) {
  const itemStyle: CSSProperties = { ...style };

  if (area) {
    itemStyle.gridArea = area;
  } else {
    if (columnStart != null) itemStyle.gridColumnStart = String(columnStart);
    if (columnEnd != null) itemStyle.gridColumnEnd = String(columnEnd);
    if (rowStart != null) itemStyle.gridRowStart = String(rowStart);
    if (rowEnd != null) itemStyle.gridRowEnd = String(rowEnd);
    if (columnSpan != null)
      itemStyle.gridColumn = `span ${columnSpan}`;
    if (rowSpan != null) itemStyle.gridRow = `span ${rowSpan}`;
  }

  return (
    <div className={className} style={itemStyle}>
      {children}
    </div>
  );
}

// ── Grid ──────────────────────────────────────────────────────────────

export function Grid({
  children,
  columns,
  rows,
  gap,
  rowGap,
  columnGap,
  areas,
  autoFlow,
  align,
  justify,
  alignItems = "stretch",
  justifyItems = "stretch",
  className,
  style,
}: GridProps) {
  const gridStyle: CSSProperties = {
    display: "grid",
    ...style,
  };

  const cols = resolveTracks(columns);
  if (cols) gridStyle.gridTemplateColumns = cols;

  const rws = resolveTracks(rows);
  if (rws) gridStyle.gridTemplateRows = rws;

  if (areas && areas.length) {
    gridStyle.gridTemplateAreas = areas
      .map((row) => `"${row}"`)
      .join(" ");
  }

  const g = resolveGap(gap);
  if (g) {
    gridStyle.gap = g;
  } else {
    const rg = resolveGap(rowGap);
    if (rg) gridStyle.rowGap = rg;
    const cg = resolveGap(columnGap);
    if (cg) gridStyle.columnGap = cg;
  }

  if (autoFlow) gridStyle.gridAutoFlow = autoFlow;
  if (align) gridStyle.alignContent = CONTENT_ALIGN_MAP[align];
  if (justify) gridStyle.justifyContent = CONTENT_ALIGN_MAP[justify];
  gridStyle.alignItems = ITEM_ALIGN_MAP[alignItems];
  gridStyle.justifyItems = ITEM_ALIGN_MAP[justifyItems];

  return (
    <div className={className} style={gridStyle}>
      {children}
    </div>
  );
}
