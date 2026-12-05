/**
 * BreezeTable — feature-rich data table.
 *
 * A self-contained table component covering the common data-display needs:
 *
 *   - size: "small" | "medium" (default) | "large" — cell padding + font
 *   - Column definitions with title / width / align / fixed / render.
 *     Columns may nest `children` for grouped (multi-level) headers;
 *     `fixed` on a group propagates to all descendants.
 *   - Row selection: single (radio) or multiple (checkbox), with a
 *     select-all header checkbox and selected-row highlighting
 *   - Cell merging via per-row `rowSpan` / `colSpan` maps on the data row
 *   - Per-column sorting (asc / desc / off) and filtering. The filter
 *     dropdown uses Breeze Input / Checkbox / Button, with an optional
 *     search box (`filterSearch`), Reset + OK buttons, and a close
 *     button. A fully custom dropdown can be provided via
 *     `column.filterDropdown`.
 *   - Tree-shaped data: `children` on a row renders an expand toggle;
 *     expanded rows indent under their parent
 *   - Sticky header and/or footer, and sticky left/right columns
 *   - Editable cells: a column with `editable` renders an Input on
 *     single-click; Enter / blur commits, Escape cancels
 *   - Nested tables: a row with `expandable` content renders a sub-row
 *     that can host another Table (or any node)
 *   - Row drag-and-drop reordering through the shared <DndProvider>
 *     context (cross-table / cross-list drags, ghost, auto-scroll). The
 *     handle is inert when no provider wraps the table.
 *   - Summary footer (`summary` render prop) pinned below the body
 *   - Virtual scrolling for large datasets (`virtual` + `height`)
 *   - Custom empty state, loading state, bordered / striped variants
 *
 * The component is controlled for selection / sort / filters / expanded
 * keys so the host owns the state; uncontrolled defaults are provided.
 */

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { Checkbox } from "./Checkbox";
import { Empty } from "./Empty";
import { Input } from "./Input";
import { Button } from "./Button";
import { useDndContext, type DndDropInfo } from "./DndProvider";
import { useAnchoredPanel } from "./useAnchoredPanel";
import {
  ChevronRightRegular,
  ChevronDownRegular,
  DismissRegular,
} from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export type TableColumnAlign = "left" | "center" | "right";
export type TableColumnFixed = "left" | "right" | undefined;
export type TableSortOrder = "asc" | "desc" | null;
export type TableSelectionMode = "checkbox" | "radio" | undefined;
export type TableSize = "small" | "medium" | "large";

export interface TableFilterOption {
  value: string;
  label: string;
}

export interface TableColumn<Row> {
  /** Unique key — also the default data field name. */
  key: string;
  /** Header title. */
  title?: ReactNode;
  /** Data field name on the row (defaults to `key`). */
  dataIndex?: string;
  /** Cell width (px or string). */
  width?: number | string;
  /** Horizontal alignment. Default "left". */
  align?: TableColumnAlign;
  /** Fix this column to the left / right edge. */
  fixed?: TableColumnFixed;
  /**
   * Child columns for grouped (multi-level) headers. When present, this
   * column is a header group — it renders no body cells; its children
   * are the leaf columns that map to row data. `fixed` on a group
   * propagates to all descendants.
   */
  children?: TableColumn<Row>[];
  /** Custom cell renderer. Receives the row, its index, and the column. */
  render?: (value: unknown, row: Row, index: number) => ReactNode;
  /** Enable sorting on this column. `sorter` compares two rows. */
  sorter?: (a: Row, b: Row) => number;
  /** Enable filtering on this column. */
  filters?: TableFilterOption[];
  /** Custom filter predicate; defaults to membership in selected values. */
  onFilter?: (value: string, row: Row) => boolean;
  /**
   * Show a search box at the top of the filter dropdown to narrow the
   * option list by label. Default false.
   */
  filterSearch?: boolean;
  /**
   * Custom filter dropdown render. Receives the current selected values
   * + a setter; the table still owns positioning + outside-click close.
   * When omitted, the built-in dropdown (search + checkbox list +
   * Reset / OK buttons) is used.
   */
  filterDropdown?: (props: {
    selected: string[];
    setSelected: (vals: string[]) => void;
    confirm: () => void;
    clear: () => void;
    close: () => void;
  }) => ReactNode;
  /** Allow inline editing. `onCell` returns editable cell config. */
  editable?: boolean;
  /** Ellipsize overflow text with a title tooltip. */
  ellipsis?: boolean;
}

export interface TableRow<Row> {
  /** Unique row key. Falls back to the row index if absent. */
  key?: string | number;
  /** Child rows for tree-shaped data. */
  children?: Row[];
  /**
   * Merged body cells: column key -> how many rows this row's cell spans.
   * A cell spanning N rows hides the same cell on the next N-1 rendered rows;
   * combine adjacent `rowSpan` entries to merge horizontally.
   */
  rowSpan?: Record<string, number>;
  /**
   * Merged body cells: column key -> how many columns this row's cell spans.
   * Cells of the spanned columns are omitted from this row.
   */
  colSpan?: Record<string, number>;
}

export interface TableSortState {
  key: string;
  order: TableSortOrder;
}

export interface TableFilterState {
  [key: string]: string[];
}

export interface TableEditableCellConfig<Row> {
  /** Current value to edit. */
  value: string;
  /** Commit the edited value. */
  onSave: (value: string, row: Row) => void;
  /** Optional input element type. Default "text". */
  type?: "text" | "number";
}

export interface TableProps<Row extends TableRow<Row>> {
  /** Column definitions. */
  columns: TableColumn<Row>[];
  /** Row data. */
  data: Row[];
  /** Row key extractor; defaults to `row.key ?? index`. */
  rowKey?: (row: Row, index: number) => string | number;
  /** Table size preset. Default "medium". */
  size?: TableSize;
  /** Selection mode. */
  selection?: TableSelectionMode;
  /** Controlled selected row keys. */
  selectedKeys?: Array<string | number>;
  /** Called when the selection changes. */
  onSelectionChange?: (keys: Array<string | number>, rows: Row[]) => void;
  /** Controlled sort state. */
  sort?: TableSortState;
  /** Called when sort changes. */
  onSortChange?: (sort: TableSortState) => void;
  /** Controlled filter state. */
  filters?: TableFilterState;
  /** Called when filters change. */
  onFiltersChange?: (filters: TableFilterState) => void;
  /** Controlled expanded row keys (tree + expandable). */
  expandedKeys?: Array<string | number>;
  /** Called when expansion changes. */
  onExpandedChange?: (keys: Array<string | number>) => void;
  /** Render expandable sub-row content for a row. */
  expandable?: (row: Row) => ReactNode;
  /** Default expand all tree rows on mount. */
  defaultExpandAll?: boolean;
  /** Summary footer render prop. */
  summary?: (data: Row[]) => ReactNode;
  /** Table footer (below summary). */
  footer?: ReactNode;
  /** Table header extra content (above the column headers). */
  header?: ReactNode;
  /** Show borders around cells. */
  bordered?: boolean;
  /** Zebra-stripe alternate rows. */
  striped?: boolean;
  /**
   * Keep the header row visible while the body scrolls. Default true.
   * The sticky header has no shadow (clean flat look); set false to
   * let the header scroll with the body.
   */
  stickyHeader?: boolean;
  /** Loading overlay. */
  loading?: boolean;
  /** Empty state node when data is empty. */
  empty?: ReactNode;
  /** Enable row drag-and-drop reordering (requires a <DndProvider>). */
  draggable?: boolean;
  /** Called when rows are reordered (new full data array). */
  onDragOrderChange?: (data: Row[]) => void;
  /**
   * Unique id for this table's DnD drop zone. Required only when a
   * <DndProvider> is used and you need a stable id across re-renders
   * (e.g. for cross-table drags). Auto-generated when omitted.
   */
  dndId?: string;
  /** Enable virtual scrolling. Requires `height`. */
  virtual?: boolean;
  /** Fixed body height in px (enables sticky header + scroll). */
  height?: number;
  /** Sticky the footer. */
  stickyFooter?: boolean;
  /** Per-row class name. */
  rowClassName?: (row: Row, index: number) => string | undefined;
  /** Per-row style. */
  rowStyle?: (row: Row, index: number) => CSSProperties | undefined;
  /** Per-row click handler. */
  onRowClick?: (row: Row, index: number) => void;
  className?: string;
  style?: CSSProperties;
  /**
   * Locale strings for built-in UI text (filter dropdown, drag handle,
   * empty state). Defaults to Chinese (`defaultTableLocale`). Override
   * individual fields or pass a full locale object for other languages.
   */
  locale?: Partial<TableLocale>;
}

// ── Locale ───────────────────────────────────────────────────────────

export interface TableLocale {
  /** Filter dropdown header. */
  filterTitle: string;
  /** aria-label for the filter dropdown close button. */
  filterClose: string;
  /** Placeholder for the filter search input. */
  filterSearchPlaceholder: string;
  /** Shown when no filter option matches the search. */
  filterNoMatch: string;
  /** Reset button label. */
  filterReset: string;
  /** OK / confirm button label. */
  filterConfirm: string;
  /** title attribute on the drag handle. */
  dragSort: string;
  /** Default empty-state title when `empty` prop is not provided. */
  emptyTitle: string;
}

const defaultTableLocale: TableLocale = {
  filterTitle: "筛选",
  filterClose: "关闭",
  filterSearchPlaceholder: "搜索选项...",
  filterNoMatch: "无匹配项",
  filterReset: "重置",
  filterConfirm: "确定",
  dragSort: "拖拽排序",
  emptyTitle: "暂无数据",
};

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    position: "relative",
    width: "100%",
    fontFamily: breeze.font.family,
    color: breeze.color.text,
    fontSize: breeze.text.sm,
  },
  // Only the body lives inside the scroll pane, so the vertical scrollbar
  // sits beside the rows instead of spanning the header and footer.
  scrollPane: {
    position: "relative",
    overflowX: "auto",
    overflowY: "auto",
    // Reserve the gutter so the header (outside the pane) stays aligned with
    // the body's content box whether or not the bar is present.
    scrollbarGutter: "stable",
    // Thin, translucent scrollbar — overlays the body instead of taking a
    // heavy column. Matches the .breeze-scroll-y style used elsewhere.
    scrollbarWidth: "thin",
    scrollbarColor: `${breeze.color.stroke} transparent`,
    "::-webkit-scrollbar": { width: "6px", height: "6px", background: "transparent" },
    "::-webkit-scrollbar-thumb": {
      backgroundColor: breeze.color.stroke,
      borderRadius: "3px",
    },
    "::-webkit-scrollbar-thumb:hover": {
      backgroundColor: breeze.color.strokeStrong,
    },
    "::-webkit-scrollbar-track": { background: "transparent" },
    "::-webkit-scrollbar-button": { display: "none", height: "0", width: "0" },
  },
  // Inline table used by the fixed header/footer wrappers: shaves off the
  // scrollbar gutter so their columns line up with the body rows.
  tableHead: {
    width: "100%",
    borderCollapse: "separate",
    borderSpacing: "0",
    tableLayout: "fixed",
  },
  // The frame clips the table so the outer corners round off: radius on the
  // scroll container (table itself can't round with border-collapse separate
  // and sticky headers in the mix). Header cells supply the top corners,
  // the last body row the bottom ones.
  // Outer frame: clips header / body / footer to the rounded corners.
  scrollWrap: {
    borderRadius: breeze.radius.md,
    overflow: "hidden",
    position: "relative",
  },
  // Wraps the header/footer tables so they scroll horizontally in sync with
  // the body. overflow-x:auto makes each its own scroll container (so sticky
  // fixed columns work inside it); the scrollbar is hidden because the body's
  // bar is the single source of truth for horizontal scrolling.
  scrollSync: {
    overflowX: "auto",
    overflowY: "hidden",
    scrollbarWidth: "none",
    "::-webkit-scrollbar": { display: "none" },
  },
  cornerTopLeft: { borderTopLeftRadius: breeze.radius.md },
  cornerTopRight: { borderTopRightRadius: breeze.radius.md },
  cornerBottomLeft: { borderBottomLeftRadius: breeze.radius.md },
  cornerBottomRight: { borderBottomRightRadius: breeze.radius.md },
  table: {
    width: "100%",
    borderCollapse: "separate",
    borderSpacing: "0",
    tableLayout: "fixed",
  },
  thead: {},
  tbody: {},
  tfoot: {},

  th: {
    backgroundColor: breeze.color.surface2,
    color: breeze.color.text2,
    fontWeight: breeze.weight.semibold,
    fontSize: breeze.text.xs,
    textAlign: "left",
    padding: "10px 12px",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    whiteSpace: "nowrap",
    userSelect: "none",
  },
  thSticky: {
    position: "sticky",
    zIndex: "3",
  },
  // Size variants — applied to th / td via class composition.
  thSmall: { padding: "6px 8px", fontSize: breeze.text.xs },
  thMedium: { padding: "10px 12px", fontSize: breeze.text.xs },
  thLarge: { padding: "14px 16px", fontSize: breeze.text.sm },
  thFixedLeft: { position: "sticky", zIndex: "4" },
  thFixedRight: { position: "sticky", zIndex: "4" },
  thSortable: { cursor: "pointer" },
  thContent: {
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
  },
  sortIcon: {
    display: "inline-flex",
    flexDirection: "column",
    lineHeight: "8px",
    fontSize: "8px",
    color: breeze.color.text3,
  },
  sortActive: { color: breeze.color.brand },
  filterBtn: {
    cursor: "pointer",
    color: breeze.color.text3,
    ":hover": { color: breeze.color.text2 },
  },
  filterActive: { color: breeze.color.brand },
  filterDropdown: {
    position: "fixed",
    zIndex: "1000002",
    minWidth: "200px",
    backgroundColor: breeze.color.elevated,
    borderRadius: breeze.radius.md,
    boxShadow: breeze.shadow.lg,
    padding: "8px",
    overflow: "hidden",
    animationName: {
      from: { opacity: "0", transform: "scale(0.96)" },
      to: { opacity: "1", transform: "scale(1)" },
    },
    animationDuration: breeze.duration.fast,
    animationTimingFunction: breeze.ease.out,
    transformOrigin: "center top",
  },
  filterDropdownClosing: {
    // `&&` so the exit animation reliably wins over the base enter rule,
    // and `forwards` so the panel stays faded out between the animation
    // ending and the unmount timer firing (otherwise it flashes back to
    // opacity 1 for a frame).
    "&&": {
      animationName: {
        from: { opacity: "1", transform: "scale(1)" },
        to: { opacity: "0", transform: "scale(0.96)" },
      },
      animationDuration: breeze.duration.fast,
      animationTimingFunction: breeze.ease.standard,
      animationFillMode: "forwards",
      transformOrigin: "center top",
    },
  },
  filterHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "8px",
    fontSize: breeze.text.xs,
    color: breeze.color.text2,
    fontWeight: breeze.weight.semibold,
  },
  filterCloseBtn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "20px",
    height: "20px",
    border: "none",
    backgroundColor: "transparent",
    color: breeze.color.text3,
    cursor: "pointer",
    borderRadius: breeze.radius.sm,
    ":hover": { backgroundColor: breeze.color.surface2, color: breeze.color.text },
  },
  filterSearchWrap: { marginBottom: "8px" },
  filterList: {
    maxHeight: "180px",
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
  filterItem: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "4px 8px",
    fontSize: breeze.text.xs,
    cursor: "pointer",
    borderRadius: breeze.radius.sm,
    ":hover": { backgroundColor: breeze.color.surface2 },
  },
  filterActions: {
    display: "flex",
    gap: "8px",
    marginTop: "8px",
    paddingTop: "8px",
    borderTop: `1px solid ${breeze.color.stroke}`,
  },
  filterActionBtn: {
    flex: "1",
    padding: "4px 8px",
    fontSize: breeze.text.xs,
    border: `1px solid ${breeze.color.stroke}`,
    borderRadius: breeze.radius.sm,
    backgroundColor: "transparent",
    color: breeze.color.text2,
    cursor: "pointer",
    ":hover": { backgroundColor: breeze.color.surface2 },
  },
  filterActionPrimary: {
    backgroundColor: breeze.color.brand,
    color: breeze.color.textOnBrand,
    border: `1px solid ${breeze.color.brand}`,
  },

  td: {
    padding: "10px 12px",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    verticalAlign: "middle",
    wordBreak: "break-word",
  },
  // Last body row when a summary follows: drop the bottom border so it
  // doesn't run under the scrollbar gutter (the summary table pads right
  // to avoid the gutter, so its corners round off inside the content area
  // while the body's full-width border would poke out past them).
  tdLastNoBorder: { borderBottom: "none" },
  tdSmall: { padding: "6px 8px", fontSize: breeze.text.xs },
  tdMedium: { padding: "10px 12px", fontSize: breeze.text.sm },
  tdLarge: { padding: "14px 16px", fontSize: breeze.text.base },
  // Leading icon cells (drag handle / checkbox / expand toggle): zero the
  // horizontal padding so textAlign:center centres the icon, but keep the
  // cell's normal vertical padding/height so the row height matches the
  // data cells. vertical-align:middle on the td handles the vertical axis.
  // `&&` is required: the size classes use the `padding` shorthand, which
  // otherwise wins over logical `paddingInline` in Griffel's atomic order.
  // The leftover 12px padding shifted selection checkboxes by 1px relative
  // to the header checkbox. Keep vertical padding untouched (row height).
  tdCenter: {
    "&&": {
      paddingLeft: "0",
      paddingRight: "0",
      paddingInlineStart: "0",
      paddingInlineEnd: "0",
    },
    textAlign: "center",
  },
  // Fixed cells read the row's background via --breeze-row-bg so they track
  // hover / selected / striped states instead of showing a flat surface that
  // masks the row highlight. Falls back to surface when no state is active.
  tdFixedLeft: { position: "sticky", zIndex: "2", backgroundColor: `var(--breeze-row-bg, ${breeze.color.surface})` },
  tdFixedRight: { position: "sticky", zIndex: "2", backgroundColor: `var(--breeze-row-bg, ${breeze.color.surface})` },
  // Vertical rules between columns plus the outer left edge (cells only ever
  // declare a right border, so the very first cell would otherwise be open).
  tdBordered: { borderRight: `1px solid ${breeze.color.stroke}` },
  tdFirstBordered: { borderLeft: `1px solid ${breeze.color.stroke}` },
  tdStriped: { backgroundColor: breeze.color.surface2, "--breeze-row-bg": breeze.color.surface2 },
  tdSelected: { backgroundColor: breeze.color.brandSoft, "--breeze-row-bg": breeze.color.brandSoft },
  // Applied to a merged (rowSpan>1) cell when the pointer is over any of the
  // rows it spans. Mirrors row:hover's background + custom property so fixed
  // merged cells track the highlight too.
  tdHover: { backgroundColor: breeze.color.cardHover, "--breeze-row-bg": breeze.color.cardHover },
  tdEditable: { cursor: "text" },
  tdEditing: { padding: "4px 8px" },
  editInput: {
    width: "100%",
    padding: "4px 6px",
    fontSize: breeze.text.sm,
    border: `1px solid ${breeze.color.brand}`,
    borderRadius: breeze.radius.sm,
    outline: "none",
    backgroundColor: breeze.color.surface,
    color: breeze.color.text,
  },

  row: { ":hover": { backgroundColor: breeze.color.cardHover, "--breeze-row-bg": breeze.color.cardHover } },
  rowDragging: { opacity: "0.5" },
  rowDropTarget: { boxShadow: `inset 0 2px 0 0 ${breeze.color.brand}` },

  expandToggle: {
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "20px",
    height: "20px",
    color: breeze.color.text2,
    flexShrink: "0",
  },
  treeIndent: { display: "inline-block" },

  subRowTd: {
    padding: "0",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    backgroundColor: breeze.color.surface2,
  },
  subRowContent: { padding: "12px" },

  summaryTd: {
    position: "sticky",
    bottom: "0",
    zIndex: "3",
    backgroundColor: breeze.color.surface2,
    fontWeight: breeze.weight.semibold,
    padding: "10px 12px",
    // Publish the row bg so fixed summary cells (which read var(--breeze-row-bg))
    // inherit surface2 instead of falling back to surface and showing a gap.
    "--breeze-row-bg": breeze.color.surface2,
  },
  // Fixed summary cells need the same zIndex as the fixed header (4) so they
  // stack above body cells when both axes are frozen. Reusing tdFixedLeft
  // would drop them to zIndex 2 (below the header) because its rule wins the
  // cascade over summaryTd.
  summaryFixedLeft: { position: "sticky", zIndex: "4", backgroundColor: `var(--breeze-row-bg, ${breeze.color.surface2})` },
  summaryFixedRight: { position: "sticky", zIndex: "4", backgroundColor: `var(--breeze-row-bg, ${breeze.color.surface2})` },
  footerTd: {
    backgroundColor: breeze.color.surface2,
    padding: "10px 12px",
    borderTop: `1px solid ${breeze.color.stroke}`,
    textAlign: "center",
    color: breeze.color.text2,
  },

  loadingOverlay: {
    position: "absolute",
    inset: "0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.6)",
    zIndex: "5",
  },
  spinner: {
    width: "24px",
    height: "24px",
    border: `2px solid ${breeze.color.stroke}`,
    borderTopColor: breeze.color.brand,
    borderRadius: "50%",
    animationName: { "100%": { transform: "rotate(360deg)" } },
    animationDuration: "0.8s",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
  },

  emptyWrap: { padding: "32px 0" },
  dragHandle: { cursor: "grab", color: breeze.color.text3, padding: "0 4px" },
});

// ── Helpers ───────────────────────────────────────────────────────────

function getKey<Row extends TableRow<Row>>(
  row: Row,
  index: number,
  rowKey?: (row: Row, index: number) => string | number,
): string | number {
  if (rowKey) return rowKey(row, index);
  if (row.key !== undefined) return row.key;
  return index;
}

function fieldValue<Row>(row: Row, col: TableColumn<Row>): unknown {
  const field = col.dataIndex ?? col.key;
  return (row as Record<string, unknown>)[field];
}

// ── Column grouping helpers ───────────────────────────────────────────

/** A leaf column (no children) that maps to a body cell. */
interface LeafCol<Row> extends TableColumn<Row> {
  /** Inherited fixed from ancestor groups (propagated down). */
  _fixed?: TableColumnFixed;
}

/** A node in the header tree, either a group or a leaf. */
interface HeaderNode<Row> {
  col: TableColumn<Row>;
  /** Number of leaf descendants (colSpan for groups, 1 for leaves). */
  colSpan: number;
  /** Number of header rows this node spans (rowSpan for leaves). */
  rowSpan: number;
  /** Depth of this node (0 = top level). */
  depth: number;
  /** Children (empty for leaves). */
  children: HeaderNode<Row>[];
  /** Inherited fixed from ancestors. */
  fixed?: TableColumnFixed;
}

/** Extract leaf columns (depth-first), propagating `fixed` from ancestors. */
function leafColumns<Row>(cols: TableColumn<Row>[], inheritedFixed?: TableColumnFixed): LeafCol<Row>[] {
  const out: LeafCol<Row>[] = [];
  for (const c of cols) {
    const fixed = c.fixed ?? inheritedFixed;
    if (c.children && c.children.length > 0) {
      out.push(...leafColumns(c.children, fixed));
    } else {
      out.push({ ...c, _fixed: fixed });
    }
  }
  return out;
}

/** Build the header tree with colSpan / rowSpan / depth metadata. */
function buildHeaderTree<Row>(cols: TableColumn<Row>[], inheritedFixed?: TableColumnFixed, depth = 0): HeaderNode<Row>[] {
  return cols.map((col) => {
    const fixed = col.fixed ?? inheritedFixed;
    if (col.children && col.children.length > 0) {
      const children = buildHeaderTree(col.children, fixed, depth + 1);
      const colSpan = children.reduce((s, c) => s + c.colSpan, 0);
      return { col, colSpan, rowSpan: 1, depth, children, fixed };
    }
    return { col, colSpan: 1, rowSpan: 1, depth, children: [], fixed };
  });
}

/** Max depth of the header tree (= number of header rows - 1). */
function headerDepth<Row>(nodes: HeaderNode<Row>[]): number {
  let max = 0;
  for (const n of nodes) {
    if (n.children.length > 0) {
      max = Math.max(max, 1 + headerDepth(n.children));
    }
  }
  return max;
}

/** Flatten header nodes into rows: each row is an array of nodes at that depth. */
function headerRows<Row>(nodes: HeaderNode<Row>[], maxDepth: number): HeaderNode<Row>[][] {
  const rows: HeaderNode<Row>[][] = [];
  for (let d = 0; d <= maxDepth; d++) rows.push([]);
  const walk = (node: HeaderNode<Row>) => {
    rows[node.depth].push(node);
    if (node.children.length > 0) {
      node.children.forEach(walk);
    } else {
      // Leaf: spans remaining rows so it reaches the bottom.
      node.rowSpan = maxDepth - node.depth + 1;
    }
  };
  nodes.forEach(walk);
  return rows;
}

/** First leaf descendant's key — used to look up fixed offsets for group headers. */
function leafKeyOf<Row>(node: HeaderNode<Row>): string {
  if (node.children.length > 0) return leafKeyOf(node.children[0]);
  return node.col.key;
}

/** Approximate header row height (px) for sticky top stacking. */
const HEADER_ROW_H = 36;

// Flatten tree data into a list of visible rows with depth info.
interface FlatRow<Row> {
  row: Row;
  key: string | number;
  depth: number;
  hasChildren: boolean;
  parentExpanded: boolean;
}

function flatten<Row extends TableRow<Row>>(
  data: Row[],
  expandedSet: Set<string | number>,
  rowKey: ((row: Row, index: number) => string | number) | undefined,
  depth = 0,
  parentExpanded = true,
  acc: FlatRow<Row>[] = [],
  indexCounter: { n: number } = { n: 0 },
): FlatRow<Row>[] {
  for (const row of data) {
    const key = getKey(row, indexCounter.n, rowKey);
    indexCounter.n += 1;
    const hasChildren = !!(row.children && row.children.length > 0);
    const expanded = expandedSet.has(key);
    acc.push({ row, key, depth, hasChildren, parentExpanded });
    if (hasChildren && expanded && parentExpanded) {
      flatten(row.children!, expandedSet, rowKey, depth + 1, parentExpanded && expanded, acc, indexCounter);
    }
  }
  return acc;
}

// ── Sort / filter icons (inline SVG) ──────────────────────────────────

function SortIcon({ order }: { order: TableSortOrder }) {
  const styles = useStyles();
  return (
    <span className={styles.sortIcon}>
      <span style={{ color: order === "asc" ? breeze.color.brand : undefined }}>▲</span>
      <span style={{ color: order === "desc" ? breeze.color.brand : undefined }}>▼</span>
    </span>
  );
}

function FilterIcon({ active }: { active: boolean }) {
  const styles = useStyles();
  return (
    <span className={[styles.filterBtn, active ? styles.filterActive : ""].filter(Boolean).join(" ")} role="img" aria-label="filter">
      <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M2 4h16a.5.5 0 0 1 .4.8L13 12v5.5a.5.5 0 0 1-.7.45L8 16.5V12L1.6 4.8A.5.5 0 0 1 2 4z" />
      </svg>
    </span>
  );
}

// ── Filter dropdown ───────────────────────────────────────────────────

function FilterDropdown<Row>({
  col,
  selected,
  onApply,
  onClose,
  anchorRef,
  locale,
}: {
  col: TableColumn<Row>;
  selected: string[];
  onApply: (vals: string[]) => void;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLTableCellElement | null>;
  locale: TableLocale;
}) {
  const styles = useStyles();
  const [local, setLocal] = useState<string[]>(selected);
  const [search, setSearch] = useState("");
  const popRef = useRef<HTMLDivElement>(null);
  // Mirror DatePicker's open sequence: seed a below placement, then flip open.
  // The hook measures the real panel on the false→true transition and flips it
  // above the trigger when there's no room below; scroll/resize listeners keep
  // it attached to the anchor and re-flip as the table scrolls.
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);
  const { placement, placeInitial } = useAnchoredPanel(anchorRef, popRef, open);

  useLayoutEffect(() => {
    placeInitial();
    setOpen(true);
  }, [placeInitial]);

  // Play the exit animation, then unmount after it finishes.
  const closeWithAnimation = useCallback(() => {
    if (closeTimer.current) return;
    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      onClose();
      closeTimer.current = undefined;
    }, 120);
  }, [onClose]);

  useEffect(() => () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }, []);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node) &&
          anchorRef.current && !anchorRef.current.contains(e.target as Node)) {
        closeWithAnimation();
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [closeWithAnimation, anchorRef]);

  const allOpts = col.filters ?? [];
  const opts = col.filterSearch && search
    ? allOpts.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()))
    : allOpts;

  // Custom dropdown render — the table still owns positioning + close.
  if (!placement) return null;
  if (col.filterDropdown) {
    return createPortal(
      <div ref={popRef} className={[styles.filterDropdown, closing && styles.filterDropdownClosing].filter(Boolean).join(" ")} style={{ left: placement.left, top: placement.top }}>
        {col.filterDropdown({
          selected: local,
          setSelected: setLocal,
          confirm: () => { onApply(local); closeWithAnimation(); },
          clear: () => { setLocal([]); onApply([]); closeWithAnimation(); },
          close: closeWithAnimation,
        })}
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div ref={popRef} className={[styles.filterDropdown, closing && styles.filterDropdownClosing].filter(Boolean).join(" ")} style={{ left: placement.left, top: placement.top }}>
      <div className={styles.filterHeader}>
        <span>{locale.filterTitle}</span>
        <button className={styles.filterCloseBtn} onClick={closeWithAnimation} aria-label={locale.filterClose}>
          <DismissRegular fontSize={12} />
        </button>
      </div>
      {col.filterSearch && (
        <div className={styles.filterSearchWrap}>
          <Input
            size="small"
            placeholder={locale.filterSearchPlaceholder}
            value={search}
            onChange={setSearch}
            clearable
            style={{ width: "100%" }}
          />
        </div>
      )}
      <div className={styles.filterList}>
        {opts.length === 0 ? (
          <div style={{ padding: "8px", color: breeze.color.text3, fontSize: breeze.text.xs, textAlign: "center" }}>
            {locale.filterNoMatch}
          </div>
        ) : opts.map((o) => (
          <label key={o.value} className={styles.filterItem}>
            <Checkbox
              size="sm"
              checked={local.includes(o.value)}
              onChange={(e) => {
                setLocal((prev) => e.target.checked ? [...prev, o.value] : prev.filter((v) => v !== o.value));
              }}
            />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
      <div className={styles.filterActions}>
        <Button
          size="sm"
          variant="default"
          onClick={() => { setLocal([]); onApply([]); closeWithAnimation(); }}
          style={{ flex: 1 }}
        >
          {locale.filterReset}
        </Button>
        <Button
          size="sm"
          variant="primary"
          onClick={() => { onApply(local); closeWithAnimation(); }}
          style={{ flex: 1 }}
        >
          {locale.filterConfirm}
        </Button>
      </div>
    </div>,
    document.body,
  );
}

// ── Editable cell ─────────────────────────────────────────────────────

function EditableCell<Row extends TableRow<Row>>({
  value,
  onSave,
  type = "text",
}: {
  value: string;
  onSave: (v: string) => void;
  type?: "text" | "number";
}) {
  const styles = useStyles();
  const [v, setV] = useState(value);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); ref.current?.select(); }, []);
  const commit = () => onSave(v);
  return (
    <input
      ref={ref}
      className={styles.editInput}
      type={type}
      value={v}
      onChange={(e) => setV(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
        if (e.key === "Escape") onSave(value);
      }}
    />
  );
}

// ── Main component ────────────────────────────────────────────────────

export function Table<Row extends TableRow<Row>>({
  columns,
  data,
  rowKey,
  size = "medium",
  selection,
  selectedKeys,
  onSelectionChange,
  sort,
  onSortChange,
  filters,
  onFiltersChange,
  expandedKeys,
  onExpandedChange,
  expandable,
  defaultExpandAll = false,
  summary,
  footer,
  header,
  bordered = false,
  striped = false,
  stickyHeader = true,
  loading = false,
  empty,
  draggable = false,
  onDragOrderChange,
  dndId,
  virtual = false,
  height,
  stickyFooter = false,
  rowClassName,
  rowStyle,
  onRowClick,
  className,
  style,
  locale,
}: TableProps<Row>) {
  const styles = useStyles();
  const l = { ...defaultTableLocale, ...locale };

  // Size class lookup — applied to th / td via class composition.
  const thSizeClass = size === "small" ? styles.thSmall : size === "large" ? styles.thLarge : styles.thMedium;
  const tdSizeClass = size === "small" ? styles.tdSmall : size === "large" ? styles.tdLarge : styles.tdMedium;

  // ── Column grouping: leaf columns + header tree ──
  const leafCols = useMemo(() => leafColumns(columns), [columns]);
  const headerTree = useMemo(() => buildHeaderTree(columns), [columns]);
  const maxHeaderDepth = useMemo(() => headerDepth(headerTree), [headerTree]);
  const hRows = useMemo(() => headerRows(headerTree, maxHeaderDepth), [headerTree, maxHeaderDepth]);

  // ── Internal state (uncontrolled defaults) ──
  const [innerSelected, setInnerSelected] = useState<Array<string | number>>([]);
  const selected = selectedKeys ?? innerSelected;
  const setSelected = useCallback((keys: Array<string | number>) => {
    if (selectedKeys === undefined) setInnerSelected(keys);
    const rows = data.filter((r, i) => keys.includes(getKey(r, i, rowKey)));
    onSelectionChange?.(keys, rows);
  }, [selectedKeys, data, rowKey, onSelectionChange]);

  const [innerSort, setInnerSort] = useState<TableSortState>({ key: "", order: null });
  const sortState = sort ?? innerSort;
  const setSortState = useCallback((s: TableSortState) => {
    if (sort === undefined) setInnerSort(s);
    onSortChange?.(s);
  }, [sort, onSortChange]);

  const [innerFilters, setInnerFilters] = useState<TableFilterState>({});
  const filterState = filters ?? innerFilters;
  const setFilterState = useCallback((f: TableFilterState) => {
    if (filters === undefined) setInnerFilters(f);
    onFiltersChange?.(f);
  }, [filters, onFiltersChange]);

  const [innerExpanded, setInnerExpanded] = useState<Array<string | number>>(() => {
    if (defaultExpandAll) {
      const keys: Array<string | number> = [];
      const walk = (rows: Row[], idx: { n: number } = { n: 0 }) => {
        for (const r of rows) {
          const k = getKey(r, idx.n, rowKey);
          idx.n += 1;
          if (r.children && r.children.length) { keys.push(k); walk(r.children, idx); }
        }
      };
      walk(data);
      return keys;
    }
    return [];
  });
  const expanded = expandedKeys ?? innerExpanded;
  const setExpanded = useCallback((keys: Array<string | number>) => {
    if (expandedKeys === undefined) setInnerExpanded(keys);
    onExpandedChange?.(keys);
  }, [expandedKeys, onExpandedChange]);

  // ── Filter dropdown open state ──
  const [openFilter, setOpenFilter] = useState<string | null>(null);
  const filterAnchorRef = useRef<HTMLTableCellElement>(null);

  // ── Editing cell state ──
  const [editing, setEditing] = useState<{ key: string | number; colKey: string } | null>(null);

  // ── Hover row index ──
  // Tracks which data row the pointer is over so merged (rowSpan>1) cells
  // light up when any of the rows they span is hovered — CSS :hover can't
  // cross <tr> boundaries, so we drive it from JS.
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  // ── Drag state ──

  // ── DnD context integration ──
  // Reordering is delegated entirely to the shared context (ghost,
  // hit-test, auto-scroll, cross-zone drops).
  const dnd = useDndContext();
  const autoId = useId();
  const zoneId = dndId ?? autoId;

  // ── Compute processed data (filter → sort) ──
  const processed = useMemo(() => {
    let result = data;
    // Filtering (top-level only; tree children keep their order)
    const activeFilterKeys = Object.keys(filterState).filter((k) => filterState[k].length > 0);
    if (activeFilterKeys.length > 0) {
      result = result.filter((row) => {
        return activeFilterKeys.every((k) => {
          const col = leafCols.find((c) => c.key === k);
          if (!col) return true;
          const vals = filterState[k];
          if (col.onFilter) return vals.some((v) => col.onFilter!(v, row));
          const fv = fieldValue(row, col);
          return vals.some((v) => String(fv) === v);
        });
      });
    }
    // Sorting (top-level only)
    if (sortState.order && sortState.key) {
      const col = leafCols.find((c) => c.key === sortState.key);
      if (col?.sorter) {
        result = [...result].sort((a, b) => sortState.order === "asc" ? col.sorter!(a, b) : -col.sorter!(a, b));
      }
    }
    return result;
  }, [data, filterState, sortState, leafCols]);

  // ── Flatten for tree rendering ──
  const flatRows = useMemo(() => {
    const expandedSet = new Set(expanded);
    return flatten(processed, expandedSet, rowKey);
  }, [processed, expanded, rowKey]);

  // Refs holding the latest data so the DnD callbacks (registered once)
  // always see current rows without re-registering on every render.
  const flatRowsRef = useRef(flatRows);
  flatRowsRef.current = flatRows;
  const processedRef = useRef(processed);
  processedRef.current = processed;

  // ── Selection helpers ──
  const allKeys = useMemo(() => flatRows.map((r) => r.key), [flatRows]);
  const allChecked = selection === "checkbox" && allKeys.length > 0 && allKeys.every((k) => selected.includes(k));
  const someChecked = selection === "checkbox" && allKeys.some((k) => selected.includes(k)) && !allChecked;

  const toggleAll = () => {
    if (allChecked) setSelected(selected.filter((k) => !allKeys.includes(k)));
    else setSelected(Array.from(new Set([...selected, ...allKeys])));
  };
  const toggleRow = (key: string | number) => {
    if (selection === "radio") { setSelected([key]); return; }
    if (selected.includes(key)) setSelected(selected.filter((k) => k !== key));
    else setSelected([...selected, key]);
  };

  // ── Sort toggle ──
  const toggleSort = (col: TableColumn<Row>) => {
    if (!col.sorter) return;
    let order: TableSortOrder = "asc";
    if (sortState.key === col.key) {
      if (sortState.order === "asc") order = "desc";
      else if (sortState.order === "desc") order = null;
    }
    setSortState({ key: col.key, order });
  };

  // ── Expand toggle (tree + expandable) ──
  const toggleExpand = (key: string | number) => {
    if (expanded.includes(key)) setExpanded(expanded.filter((k) => k !== key));
    else setExpanded([...expanded, key]);
  };

  // ── Fixed column offset computation (leaf columns only) ──
  const leftOffsets = useMemo(() => {
    const offsets: Record<string, number> = {};
    let acc = 0;
    for (const c of leafCols) {
      const fixed = c._fixed ?? c.fixed;
      if (fixed === "left") {
        offsets[c.key] = acc;
        acc += typeof c.width === "number" ? c.width : 0;
      }
    }
    return offsets;
  }, [leafCols]);
  const rightOffsets = useMemo(() => {
    const offsets: Record<string, number> = {};
    let acc = 0;
    for (let i = leafCols.length - 1; i >= 0; i--) {
      const c = leafCols[i];
      const fixed = c._fixed ?? c.fixed;
      if (fixed === "right") {
        offsets[c.key] = acc;
        acc += typeof c.width === "number" ? c.width : 0;
      }
    }
    return offsets;
  }, [leafCols]);

  // ── Virtual scrolling ──
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  // Horizontal scroll position as a 0..1 ratio. Fixed left/right cells round
  // their bottom corners based on this: left corner only at 0 (left edge),
  // right corner only at 1 (right edge). At intermediate positions the
  // non-fixed rows still extend past the fixed column, so rounding would
  // expose their borders through the corner's transparent wedge.
  const [scrollRatio, setScrollRatio] = useState(0);
  // Horizontal scroll offset in px — mirrored onto the header/footer tables
  // (which live outside the scroll pane) so they track the body's horizontal
  // scroll.
  const [scrollLeft, setScrollLeft] = useState(0);
  // Refs to the header/footer scroll containers — their scrollLeft is synced
  // to the body's so all three panes scroll in lockstep horizontally. Sticky
  // fixed columns work inside each pane because each is its own scroll
  // container (transform:translateX would break sticky by establishing a new
  // containing block).
  const headerScrollRef = useRef<HTMLDivElement>(null);
  const summaryScrollRef = useRef<HTMLDivElement>(null);
  const syncing = useRef(false);
  const ROW_HEIGHT = 40;
  const visibleCount = virtual && height ? Math.ceil(height / ROW_HEIGHT) + 5 : 0;
  const startIdx = virtual ? Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - 2) : 0;
  const endIdx = virtual ? Math.min(flatRows.length, startIdx + visibleCount) : flatRows.length;
  const virtualRows = virtual ? flatRows.slice(startIdx, endIdx) : flatRows;
  const totalHeight = virtual ? flatRows.length * ROW_HEIGHT : 0;
  const offsetY = virtual ? startIdx * ROW_HEIGHT : 0;

  const onScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const el = e.target as HTMLDivElement;
    if (virtual) setScrollTop(el.scrollTop);
    const max = el.scrollWidth - el.clientWidth;
    setScrollRatio(max > 0 ? el.scrollLeft / max : 0);
    setScrollLeft(el.scrollLeft);
    // Sync header/footer scroll panes. Guard against feedback loops.
    if (!syncing.current) {
      syncing.current = true;
      if (headerScrollRef.current) headerScrollRef.current.scrollLeft = el.scrollLeft;
      if (summaryScrollRef.current) summaryScrollRef.current.scrollLeft = el.scrollLeft;
      syncing.current = false;
    }
  }, [virtual]);

  // When the user scrolls the header/footer pane directly, sync back to body.
  const syncFromHeader = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const el = e.target as HTMLDivElement;
    if (syncing.current) return;
    syncing.current = true;
    if (scrollRef.current) scrollRef.current.scrollLeft = el.scrollLeft;
    const target = el === headerScrollRef.current ? summaryScrollRef.current : headerScrollRef.current;
    if (target) target.scrollLeft = el.scrollLeft;
    syncing.current = false;
  }, []);

  // Scrollbar gutter of the body pane, mirrored onto the header/footer wrappers
  // so their columns line up with the (narrower) rows.
  const [gutter, setGutter] = useState(0);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => setGutter(el.offsetWidth - el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── DnD context: register as a drop zone ──
  const handleDndDrop = useCallback((info: DndDropInfo) => {
    const fromKey = info.dragItem.key;
    const toKey = info.targetItem.key;
    const pos = info.dropPosition;
    const arr = [...processedRef.current];
    const fromIdx = arr.findIndex((r, i) => String(getKey(r, i, rowKey)) === fromKey);
    const toIdx = arr.findIndex((r, i) => String(getKey(r, i, rowKey)) === toKey);
    if (fromIdx !== -1 && toIdx !== -1 && fromIdx !== toIdx) {
      const [moved] = arr.splice(fromIdx, 1);
      const insertIdx = pos === "before" ? (toIdx > fromIdx ? toIdx - 1 : toIdx) : (toIdx > fromIdx ? toIdx : toIdx + 1);
      arr.splice(insertIdx, 0, moved);
      onDragOrderChange?.(arr);
    }
  }, [rowKey, onDragOrderChange]);

  useEffect(() => {
    if (!dnd || !draggable) return;
    const unregister = dnd.register({
      id: zoneId,
      el: scrollRef,
      horizontal: false,
      getItem: (rowKey: string) => {
        const fr = flatRowsRef.current.find((r) => String(r.key) === rowKey);
        return fr ? { key: rowKey, data: fr.row } : null;
      },
      onDrop: handleDndDrop,
    });
    return unregister;
  }, [dnd, zoneId, draggable, handleDndDrop]);

  // Pointer-down on the drag handle: delegate to DndProvider when present.
  const onDragHandlePointerDown = useCallback((e: React.PointerEvent, key: string | number) => {
    if (!dnd || e.button !== 0) return;
    const tr = (e.currentTarget as HTMLElement).closest("tr");
    if (!tr) return;
    const rect = tr.getBoundingClientRect();
    dnd.startDragCandidate({
      listId: zoneId,
      rowKey: String(key),
      startX: e.clientX,
      startY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      sourceEl: tr,
    });
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }, [dnd, zoneId]);

  // ── Render ──
  const selectionCol = selection ? 1 : 0;
  const expandCol = expandable ? 1 : 0;
  const dragCol = draggable ? 1 : 0;

  const renderCell = (row: Row, col: TableColumn<Row>, rowIndex: number, flatRow: FlatRow<Row>) => {
    const val = fieldValue(row, col);
    const isEditing = editing?.key === flatRow.key && editing.colKey === col.key;
    if (isEditing && col.editable) {
      return (
        <EditableCell
          value={String(val ?? "")}
          type={col.editable ? "text" : "text"}
          onSave={(newVal) => {
            const onCell = (col as TableColumn<Row> & { onCell?: (row: Row) => TableEditableCellConfig<Row> }).onCell;
            if (onCell) onCell(row).onSave(newVal, row);
            setEditing(null);
          }}
        />
      );
    }
    if (col.render) return col.render(val, row, rowIndex);
    if (val === null || val === undefined) return null;
    return String(val);
  };

  const lastRowIndex = flatRows.length - 1;

  // Cells covered by an earlier row's rowSpan: "displayIndex:colKey" -> true.
  // Rendering order is array order, so walking forward is enough.
  const coveredCells = new Set<string>();
  if (flatRows.some((fr) => fr.row.rowSpan)) {
    flatRows.forEach((fr, i) => {
      const spans = fr.row.rowSpan;
      if (!spans) return;
      for (const [colKey, n] of Object.entries(spans)) {
        for (let k = 1; k < n && i + k < flatRows.length; k += 1) {
          coveredCells.add(`${i + k}:${colKey}`);
        }
      }
    });
  }

  const renderRow = (flatRow: FlatRow<Row>, displayIndex: number) => {
    // Bottom row rounds its outer cells so the frame's bottom corners match.
    const isLastRow = displayIndex === lastRowIndex;
    const { row, key, depth, hasChildren } = flatRow;
    const isSelected = selected.includes(key);
    // Drag highlight comes from the shared DndProvider context, so drags
    // between tables highlight correctly too.
    const ctxActive = dnd?.activeDrag;
    const ctxDrop = dnd?.dropTarget;
    const isDragging = !!ctxActive && ctxActive.listId === zoneId && ctxActive.rowKey === String(key);
    const isDropTarget = !!ctxDrop && ctxDrop.listId === zoneId && ctxDrop.rowKey === String(key);
    const rowClasses = [
      styles.row,
      isSelected && styles.tdSelected,
      striped && displayIndex % 2 === 1 && styles.tdStriped,
      isDragging && styles.rowDragging,
      isDropTarget && styles.rowDropTarget,
      rowClassName?.(row, displayIndex),
    ].filter(Boolean).join(" ");

    const cells: ReactNode[] = [];

    // Drag handle
    if (draggable) {
      cells.push(
        <td key="__drag" className={[styles.td, tdSizeClass, styles.tdCenter, bordered && styles.tdBordered, bordered && styles.tdFirstBordered, isLastRow && summary && styles.tdLastNoBorder, isLastRow && !summary && styles.cornerBottomLeft].filter(Boolean).join(" ")} style={{ width: "32px" }}>
          <span
            className={styles.dragHandle}
            title={l.dragSort}
            style={{ touchAction: dnd ? "none" : undefined }}
            onPointerDown={dnd ? (e) => onDragHandlePointerDown(e, key) : undefined}
          >⋮⋮</span>
        </td>,
      );
    }

    // Selection cell
    if (selection) {
      cells.push(
        <td key="__sel" className={[styles.td, tdSizeClass, styles.tdCenter, bordered && styles.tdBordered, bordered && !draggable && styles.tdFirstBordered, isLastRow && summary && styles.tdLastNoBorder, isLastRow && !summary && !draggable && styles.cornerBottomLeft].filter(Boolean).join(" ")} style={{ width: "40px" }}>
          {selection === "checkbox" ? (
            <Checkbox checked={isSelected} onChange={() => toggleRow(key)} />
          ) : (
            <input type="radio" checked={isSelected} onChange={() => toggleRow(key)} />
          )}
        </td>,
      );
    }

    // Expand toggle cell (for expandable sub-rows)
    if (expandable) {
      const isExpanded = expanded.includes(key);
      cells.push(
        <td key="__expand" className={[styles.td, tdSizeClass, styles.tdCenter, bordered && styles.tdBordered, bordered && !draggable && !selection && styles.tdFirstBordered, isLastRow && summary && styles.tdLastNoBorder, isLastRow && !summary && !draggable && !selection && styles.cornerBottomLeft].filter(Boolean).join(" ")} style={{ width: "40px" }}>
          <span className={styles.expandToggle} onClick={() => toggleExpand(key)}>
            {isExpanded ? <ChevronDownRegular /> : <ChevronRightRegular />}
          </span>
        </td>,
      );
    }

    // Data columns (leaf columns — group headers render no body cells)
    // Columns absorbed by an earlier cell's colSpan on this row.
    const absorbedCols = new Set<string>();
    leafCols.forEach((col, colIdx) => {
      if (absorbedCols.has(col.key)) return;
      if (coveredCells.has(`${displayIndex}:${col.key}`)) return;
      const cellRowSpan = row.rowSpan?.[col.key];
      const cellColSpan: number = Math.min(row.colSpan?.[col.key] ?? 1, leafCols.length - colIdx);
      if (cellColSpan > 1) {
        for (let k = 1; k < cellColSpan; k += 1) absorbedCols.add(leafCols[colIdx + k].key);
      }
      const isFixedLeft = (col._fixed ?? col.fixed) === "left";
      const isFixedRight = (col._fixed ?? col.fixed) === "right";
      const fixedStyle: CSSProperties = {};
      if (isFixedLeft) { fixedStyle.left = `${leftOffsets[col.key] ?? 0}px`; }
      if (isFixedRight) { fixedStyle.right = `${rightOffsets[col.key] ?? 0}px`; }
      // A merged cell (rowSpan>1) lives in the first row it spans but extends
      // down into the rows below. CSS :hover on a later <tr> won't reach it,
      // so light it up from JS when the pointer is over any covered row.
      const spansHover = cellRowSpan && cellRowSpan > 1 &&
        hoverIndex !== null &&
        hoverIndex >= displayIndex &&
        hoverIndex < displayIndex + cellRowSpan;
      const cellClasses = [
        styles.td,
        tdSizeClass,
        bordered && styles.tdBordered,
        isFixedLeft && styles.tdFixedLeft,
        isFixedRight && styles.tdFixedRight,
        col.editable && styles.tdEditable,
        editing?.key === key && editing?.colKey === col.key && styles.tdEditing,
        spansHover && styles.tdHover,
        isLastRow && summary && styles.tdLastNoBorder,
        bordered && colIdx === 0 && leadingCount === 0 && styles.tdFirstBordered,
        isLastRow && !summary && !isFixedLeft && colIdx === 0 && leadingCount === 0 && styles.cornerBottomLeft,
        isLastRow && !summary && !isFixedRight && colIdx + cellColSpan === leafCols.length && styles.cornerBottomRight,
      ].filter(Boolean).join(" ");

      // Fixed cells in the last row: drive the bottom corner radius from the
      // horizontal scroll ratio so it transitions smoothly as the user scrolls
      // to/from the edge. At the edges the corner rounds to match the frame;
      // away from the edges it's square so non-fixed rows don't bleed through.
      const cornerTransition = "border-radius 0.18s ease";
      let cornerStyle: CSSProperties | undefined;
      if (isLastRow && !summary) {
        if (isFixedLeft && colIdx === 0 && leadingCount === 0) {
          const r = scrollRatio <= 0.01 ? breeze.radius.md : 0;
          cornerStyle = { borderBottomLeftRadius: r, transition: cornerTransition };
        } else if (isFixedRight && colIdx + cellColSpan === leafCols.length) {
          const r = scrollRatio >= 0.99 ? breeze.radius.md : 0;
          cornerStyle = { borderBottomRightRadius: r, transition: cornerTransition };
        }
      }

      let content: ReactNode = renderCell(row, col, displayIndex, flatRow);
      // Tree indent + expand toggle on first leaf column
      if (depth > 0 && colIdx === 0) {
        content = (
          <>
            <span className={styles.treeIndent} style={{ width: `${depth * 20}px` }} />
            {hasChildren ? (
              <span className={styles.expandToggle} onClick={() => toggleExpand(key)}>
                {expanded.includes(key) ? <ChevronDownRegular /> : <ChevronRightRegular />}
              </span>
            ) : null}
            {content}
          </>
        );
      }

      cells.push(
        <td
          key={col.key}
          className={cellClasses}
          style={{
            textAlign: col.align,
            width: col.width,
            ...(col.ellipsis ? { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } : {}),
            ...fixedStyle,
            ...cornerStyle,
          }}
          onClick={col.editable ? () => setEditing({ key, colKey: col.key }) : undefined}
          rowSpan={cellRowSpan && cellRowSpan > 1 ? cellRowSpan : undefined}
          colSpan={cellColSpan > 1 ? cellColSpan : undefined}
        >
          {content}
        </td>,
      );
    });

    const rowEl = (
      <tr
        key={key}
        data-row-key={String(key)}
        className={rowClasses}
        style={{ ...(rowStyle?.(row, displayIndex) ?? {}), ...(virtual ? { height: `${ROW_HEIGHT}px` } : {}) }}
        onClick={() => onRowClick?.(row, displayIndex)}
        onMouseEnter={() => setHoverIndex(displayIndex)}
        onMouseLeave={() => setHoverIndex((cur) => (cur === displayIndex ? null : cur))}
      >
        {cells}
      </tr>
    );

    // Expandable sub-row — a colSpan container, not a data row. Don't apply
    // the row class: its :hover would light up the whole sub-row whenever the
    // pointer enters the nested table area, instead of only the nested row
    // actually being hovered.
    const subRowEl = expandable && expanded.includes(key) ? (
      <tr key={`${key}__sub`}>
        <td className={styles.subRowTd} colSpan={selectionCol + expandCol + dragCol + leafCols.length}>
          <div className={styles.subRowContent}>{expandable(row)}</div>
        </td>
      </tr>
    ) : null;

    return [rowEl, subRowEl];
  };

  const hasData = flatRows.length > 0;

  // With no leading utility column, the first data column supplies the
  // top-left corner (the header cells themselves handle the rest).
  const leadingCount = (draggable ? 1 : 0) + (selection ? 1 : 0) + (expandable ? 1 : 0);

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")} style={style}>
      {header}
      <div className={styles.scrollWrap}>
        <div
          ref={headerScrollRef}
          className={styles.scrollSync}
          onScroll={syncFromHeader}
        >
        <table className={styles.tableHead} style={gutter ? { paddingRight: `${gutter}px` } : undefined}>
          <colgroup>
            {draggable && <col style={{ width: "32px" }} />}
            {selection && <col style={{ width: "40px" }} />}
            {expandable && <col style={{ width: "40px" }} />}
            {leafCols.map((c) => (
              <col key={c.key} style={{ width: c.width }} />
            ))}
          </colgroup>

          <thead className={styles.thead}>
            {hRows.map((rowNodes, rowIdx) => (
              <tr key={rowIdx}>
                {/* Leading cells (drag / selection / expand) only on the first header row, rowSpan = full height */}
                {rowIdx === 0 && draggable && (
                  <th
                    className={[styles.th, stickyHeader && styles.thSticky, thSizeClass, styles.cornerTopLeft].filter(Boolean).join(" ")}
                    style={{ width: "32px" }}
                    rowSpan={maxHeaderDepth + 1}
                  />
                )}
                {rowIdx === 0 && selection && (
                  <th
                    className={[styles.th, stickyHeader && styles.thSticky, thSizeClass, styles.tdCenter, !draggable && styles.cornerTopLeft].filter(Boolean).join(" ")}
                    style={{ width: "40px" }}
                    rowSpan={maxHeaderDepth + 1}
                  >
                    {selection === "checkbox" ? (
                      <Checkbox checked={allChecked} indeterminate={someChecked} onChange={toggleAll} />
                    ) : null}
                  </th>
                )}
                {rowIdx === 0 && expandable && (
                  <th
                    className={[styles.th, stickyHeader && styles.thSticky, thSizeClass, !draggable && !selection && styles.cornerTopLeft].filter(Boolean).join(" ")}
                    style={{ width: "40px" }}
                    rowSpan={maxHeaderDepth + 1}
                  />
                )}
                {/* Column header nodes */}
                {rowNodes.map((node) => {
                  const col = node.col;
                  const isLeaf = node.children.length === 0;
                  const isFixedLeft = node.fixed === "left";
                  const isFixedRight = node.fixed === "right";
                  const fixedStyle: CSSProperties = {};
                  if (isFixedLeft) { fixedStyle.left = `${leftOffsets[leafKeyOf(node)] ?? 0}px`; }
                  if (isFixedRight) { fixedStyle.right = `${rightOffsets[leafKeyOf(node)] ?? 0}px`; }
                  // Sticky top offset: each header row stacks at its own offset.
                  if (stickyHeader) {
                    fixedStyle.top = `${rowIdx * HEADER_ROW_H}px`;
                  }
                  const firstCol = rowNodes[0]?.col.key === col.key;
                  const lastCol = rowNodes[rowNodes.length - 1]?.col.key === col.key;
                  const cornerTopLeft =
                    rowIdx === 0 && firstCol && leadingCount === 0;
                  const cornerTopRight =
                    rowIdx === 0 && lastCol;
                  const thClasses = [
                    styles.th,
                    stickyHeader && styles.thSticky,
                    thSizeClass,
                    isFixedLeft && styles.thFixedLeft,
                    isFixedRight && styles.thFixedRight,
                    isLeaf && col.sorter && styles.thSortable,
                    cornerTopLeft && styles.cornerTopLeft,
                    cornerTopRight && styles.cornerTopRight,
                  ].filter(Boolean).join(" ");
                  const hasFilter = isLeaf && col.filters && col.filters.length > 0;
                  const filterActive = !!(filterState[col.key] && filterState[col.key].length > 0);
                  return (
                    <th
                      key={col.key}
                      ref={openFilter === col.key ? filterAnchorRef : undefined}
                      className={thClasses}
                      style={{ textAlign: col.align, width: col.width, ...fixedStyle }}
                      colSpan={node.colSpan}
                      rowSpan={node.rowSpan}
                      onClick={() => isLeaf && col.sorter && toggleSort(col)}
                    >
                      <span className={styles.thContent}>
                        {col.title}
                        {isLeaf && col.sorter && <SortIcon order={sortState.key === col.key ? sortState.order : null} />}
                        {hasFilter && (
                          <span
                            onClick={(e) => { e.stopPropagation(); setOpenFilter(openFilter === col.key ? null : col.key); }}
                          >
                            <FilterIcon active={filterActive} />
                          </span>
                        )}
                      </span>
                      {openFilter === col.key && (
                        <FilterDropdown
                          col={col}
                          selected={filterState[col.key] ?? []}
                          onApply={(vals) => setFilterState({ ...filterState, [col.key]: vals })}
                          onClose={() => setOpenFilter(null)}
                          anchorRef={filterAnchorRef}
                          locale={l}
                        />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
        </table>
        </div>

        <div
          ref={scrollRef}
          className={styles.scrollPane}
          style={height ? { maxHeight: `${height}px`, overflowY: "auto" } : undefined}
          onScroll={onScroll}
        >
        <table className={styles.table}>
          <colgroup>
            {draggable && <col style={{ width: "32px" }} />}
            {selection && <col style={{ width: "40px" }} />}
            {expandable && <col style={{ width: "40px" }} />}
            {leafCols.map((c) => (
              <col key={c.key} style={{ width: c.width }} />
            ))}
          </colgroup>

          <tbody className={styles.tbody}>
            {virtual && (
              <tr style={{ height: `${offsetY}px` }} aria-hidden="true">
                <td colSpan={selectionCol + expandCol + dragCol + leafCols.length} />
              </tr>
            )}
            {hasData ? virtualRows.map((fr, i) => renderRow(fr, startIdx + i)) : (
              <tr>
                <td colSpan={selectionCol + expandCol + dragCol + leafCols.length} className={styles.emptyWrap}>
                  {empty ?? <Empty title={l.emptyTitle} size="sm" />}
                </td>
              </tr>
            )}
            {virtual && (
              <tr style={{ height: `${Math.max(0, totalHeight - offsetY - (endIdx - startIdx) * ROW_HEIGHT)}px` }} aria-hidden="true">
                <td colSpan={selectionCol + expandCol + dragCol + leafCols.length} />
              </tr>
            )}
          </tbody>
        </table>
        </div>

        {(summary || footer) && (
        <div
          ref={summaryScrollRef}
          className={styles.scrollSync}
          onScroll={syncFromHeader}
        >
        <table className={styles.tableHead} style={gutter ? { paddingRight: `${gutter}px` } : undefined}>
          <colgroup>
            {draggable && <col style={{ width: "32px" }} />}
            {selection && <col style={{ width: "40px" }} />}
            {expandable && <col style={{ width: "40px" }} />}
            {leafCols.map((c) => (
              <col key={c.key} style={{ width: c.width }} />
            ))}
          </colgroup>
          {summary && (
            <tfoot>
              <tr>
                {draggable && <th className={[styles.summaryTd, styles.cornerBottomLeft].join(" ")} />}
                {selection && <th className={[styles.summaryTd, !draggable && styles.cornerBottomLeft].filter(Boolean).join(" ")} />}
                {expandable && <th className={[styles.summaryTd, !draggable && !selection && styles.cornerBottomLeft].filter(Boolean).join(" ")} />}
                {leafCols.map((col, colIdx) => {
                  const isFixedLeft = (col._fixed ?? col.fixed) === "left";
                  const isFixedRight = (col._fixed ?? col.fixed) === "right";
                  const fixedStyle: CSSProperties = {};
                  if (isFixedLeft) { fixedStyle.left = `${leftOffsets[col.key] ?? 0}px`; }
                  if (isFixedRight) { fixedStyle.right = `${rightOffsets[col.key] ?? 0}px`; }
                  return (
                    <td
                      key={col.key}
                      className={[
                        styles.summaryTd,
                        isFixedLeft && styles.summaryFixedLeft,
                        isFixedRight && styles.summaryFixedRight,
                        colIdx === 0 && leadingCount === 0 && styles.cornerBottomLeft,
                        colIdx === leafCols.length - 1 && styles.cornerBottomRight,
                      ].filter(Boolean).join(" ")}
                      style={{ textAlign: col.align, ...fixedStyle, ...(stickyFooter ? { position: "sticky", bottom: "0" } : {}) }}
                    >
                      {summary(data)}
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          )}

          {footer && (
            <tfoot>
              <tr>
                <td className={styles.footerTd} colSpan={selectionCol + expandCol + dragCol + leafCols.length}>
                  {footer}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
        </div>
        )}
      </div>

      {loading && (
        <div className={styles.loadingOverlay}>
          <div className={styles.spinner} />
        </div>
      )}

      {openFilter && null /* keep filter dropdown mounted via portal-less absolute positioning */}
    </div>
  );
}
