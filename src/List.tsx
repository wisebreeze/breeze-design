/**
 * BreezeList — high-performance virtual list.
 *
 * Features:
 *   - Virtualization with variable-height items: heights are measured
 *     after mount via a single ResizeObserver and cached by item key.
 *     Unmeasured items use `estimatedItemSize`. When `itemSize` (fixed)
 *     is provided, measurement is skipped and pure index math is used.
 *   - Horizontal scrolling: set `horizontal` to lay items out left-to-
 *     right; the scroll axis and all size math swap accordingly.
 *   - Grouping with sticky headers: pass `groups` and items carrying a
 *     matching `groupKey` cluster under a header. In vertical mode the
 *     active group's header sticks to the top of the viewport and is
 *     pushed away by the next group's header (iOS-style). In horizontal
 *     mode headers are inline separators.
 *   - Scroll snapping: set `snap` to align item boundaries on scroll.
 *   - Drag & drop reordering: HTML5 DnD with before/after indicators.
 *   - Infinite loading: `onLoadMore` fires when the user scrolls within
 *     `loadMoreThreshold` of the end while `hasMore` is true.
 *
 * Layout: the outer wrapper is `position: relative`. The scroll
 * container fills it (`position: absolute; inset: 0`). Inside the
 * scroll container, a spacer div sized to the total content height (or
 * width) acts as the positioned ancestor for absolutely-positioned
 * rows. The sticky group header is a sibling of the scroll container
 * (a child of the wrapper) so it stays fixed at the viewport top
 * without scrolling.
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

// ── Types ─────────────────────────────────────────────────────────────

export interface ListItem<T = unknown> {
  key: string;
  data: T;
  /** Fixed size (height in vertical mode, width in horizontal) for this
   *  item. Overrides measurement. */
  size?: number;
  /** Disable drag for this item. */
  draggable?: boolean;
  /** Disable drop on this item. */
  droppable?: boolean;
  /** Group key — items with the same groupKey cluster under a group
   *  header defined in `groups`. */
  groupKey?: string;
}

export interface ListGroup {
  key: string;
  title: ReactNode;
  /** Header height (vertical) or width (horizontal). Default 32. */
  headerSize?: number;
}

export interface ListDragInfo<T = unknown> {
  dragItem: ListItem<T>;
  targetItem: ListItem<T>;
  /** "before" | "after" the target item. */
  dropPosition: "before" | "after";
}

export interface ListProps<T = unknown> {
  items: ListItem<T>[];
  /** Render each item. The index is the item's position in `items`. */
  renderItem: (item: ListItem<T>, index: number) => ReactNode;
  /** Fixed item size — when set, measurement is skipped. */
  itemSize?: number;
  /** Estimated item size for initial virtualization (default 48). */
  estimatedItemSize?: number;
  /** Extra items rendered above/below the viewport (default 3). */
  overscan?: number;
  /** Disable virtualization and render all items (default false). */
  virtual?: boolean;
  /** Horizontal layout (default false / vertical). */
  horizontal?: boolean;
  /** Group definitions; items with a matching groupKey cluster. */
  groups?: ListGroup[];
  /** Sticky group headers in vertical mode (default true). */
  stickyGroupHeader?: boolean;
  /** Custom group header renderer. */
  renderGroupHeader?: (group: ListGroup) => ReactNode;
  /** Scroll snapping alignment. */
  snap?: "none" | "start" | "center" | "end";
  /** Enable drag & drop reordering. */
  draggable?: boolean;
  onDrop?: (info: ListDragInfo<T>) => void;
  /** Infinite loading — called when scrolled near the end. */
  onLoadMore?: () => void;
  /** Whether more items can be loaded. */
  hasMore?: boolean;
  /** Content shown at the end while `hasMore` is true. */
  loadingContent?: ReactNode;
  /** Distance from the end (px) that triggers onLoadMore (default 200). */
  loadMoreThreshold?: number;
  /** Empty-state content when there are no items. */
  emptyContent?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  wrapper: {
    position: "relative",
    // Fill the parent so the absolute-positioned scroll container has a
    // concrete height to anchor to. Without this the wrapper collapses
    // to 0 (its only child is absolutely positioned and leaves the flow),
    // the viewport measures 0, and no rows are ever rendered.
    width: "100%",
    height: "100%",
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    color: breeze.color.text,
  },
  scroll: {
    position: "absolute",
    inset: "0",
    overflow: "auto",
  },
  scrollVertical: { overflowY: "auto", overflowX: "hidden" },
  scrollHorizontal: { overflowX: "auto", overflowY: "hidden" },

  spacer: { position: "relative", flexShrink: 0 },

  row: { position: "absolute" },

  groupHeader: {
    display: "flex",
    alignItems: "center",
    padding: `0 ${breeze.space.sm}`,
    fontWeight: breeze.weight.semibold,
    color: breeze.color.text2,
    backgroundColor: breeze.color.surface2,
    borderBottom: `1px solid ${breeze.color.stroke}`,
    userSelect: "none",
    overflow: "hidden",
  },

  stickyHeader: {
    position: "absolute",
    left: "0",
    right: "0",
    top: "0",
    zIndex: "2",
    display: "flex",
    alignItems: "center",
    padding: `0 ${breeze.space.sm}`,
    fontWeight: breeze.weight.semibold,
    color: breeze.color.text2,
    backgroundColor: breeze.color.surface2,
    borderBottom: `1px solid ${breeze.color.stroke}`,
    userSelect: "none",
    overflow: "hidden",
    pointerEvents: "none",
  },

  dropIndicatorBefore: { boxShadow: `inset 0 2px 0 0 ${breeze.color.brand}` },
  dropIndicatorAfter: { boxShadow: `inset 0 -2px 0 0 ${breeze.color.brand}` },
  dropIndicatorBeforeH: { boxShadow: `inset 2px 0 0 0 ${breeze.color.brand}` },
  dropIndicatorAfterH: { boxShadow: `inset -2px 0 0 0 ${breeze.color.brand}` },

  dragging: { opacity: "0.4" },

  loading: {
    position: "absolute",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    color: breeze.color.text3,
    fontSize: breeze.text.sm,
  },

  empty: {
    position: "absolute",
    inset: "0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: breeze.space.xxl,
    color: breeze.color.text3,
    textAlign: "center",
  },
});

// ── Internal row model ────────────────────────────────────────────────

type Row<T> =
  | { kind: "header"; key: string; group: ListGroup }
  | { kind: "item"; key: string; item: ListItem<T>; itemIndex: number };

const DEFAULT_HEADER_SIZE = 32;
const DEFAULT_ESTIMATED_SIZE = 48;
const DEFAULT_OVERSCAN = 3;
const DEFAULT_LOAD_THRESHOLD = 200;
const LOADER_SIZE_VERTICAL = 48;
const LOADER_SIZE_HORIZONTAL = 80;

function buildRows<T>(
  items: ListItem<T>[],
  groups: ListGroup[] | undefined,
): Row<T>[] {
  const rows: Row<T>[] = [];
  if (!groups || groups.length === 0) {
    items.forEach((item, index) => {
      rows.push({ kind: "item", key: item.key, item, itemIndex: index });
    });
    return rows;
  }

  const groupMap = new Map(groups.map((g) => [g.key, g]));
  const buckets = new Map<string, { item: ListItem<T>; index: number }[]>();
  const ungrouped: { item: ListItem<T>; index: number }[] = [];

  items.forEach((item, index) => {
    if (item.groupKey && groupMap.has(item.groupKey)) {
      let bucket = buckets.get(item.groupKey);
      if (!bucket) {
        bucket = [];
        buckets.set(item.groupKey, bucket);
      }
      bucket.push({ item, index });
    } else {
      ungrouped.push({ item, index });
    }
  });

  for (const { item, index } of ungrouped) {
    rows.push({ kind: "item", key: item.key, item, itemIndex: index });
  }

  for (const g of groups) {
    const bucket = buckets.get(g.key);
    if (!bucket || bucket.length === 0) continue;
    rows.push({ kind: "header", key: `__hdr_${g.key}`, group: g });
    for (const { item, index } of bucket) {
      rows.push({ kind: "item", key: item.key, item, itemIndex: index });
    }
  }

  return rows;
}

/** First row index whose bottom edge is strictly greater than `lo`. */
function findFirstVisible(offsets: number[], lo: number, n: number): number {
  let l = 0;
  let r = n - 1;
  let ans = 0;
  while (l <= r) {
    const mid = (l + r) >> 1;
    if (offsets[mid + 1] <= lo) l = mid + 1;
    else {
      ans = mid;
      r = mid - 1;
    }
  }
  return ans;
}

/** Last row index whose top edge is strictly less than `hi`. */
function findLastVisible(offsets: number[], hi: number, n: number): number {
  let l = 0;
  let r = n - 1;
  let ans = 0;
  while (l <= r) {
    const mid = (l + r) >> 1;
    if (offsets[mid] < hi) {
      ans = mid;
      l = mid + 1;
    } else {
      r = mid - 1;
    }
  }
  return ans;
}

// ── Component ─────────────────────────────────────────────────────────

export function List<T = unknown>(props: ListProps<T>) {
  const {
    items,
    renderItem,
    itemSize,
    estimatedItemSize = DEFAULT_ESTIMATED_SIZE,
    overscan = DEFAULT_OVERSCAN,
    virtual = true,
    horizontal = false,
    groups,
    stickyGroupHeader = true,
    renderGroupHeader,
    snap = "none",
    draggable = false,
    onDrop,
    onLoadMore,
    hasMore = false,
    loadingContent,
    loadMoreThreshold = DEFAULT_LOAD_THRESHOLD,
    emptyContent,
    className,
    style,
  } = props;

  const styles = useStyles();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const roRef = useRef<ResizeObserver | null>(null);
  const measuredRef = useRef<Map<string, number>>(new Map());
  const trackedEls = useRef<Map<string, HTMLElement>>(new Map());
  const loadingMoreRef = useRef(false);
  const dragKeyRef = useRef<string | null>(null);

  const [scrollPos, setScrollPos] = useState(0);
  const [viewport, setViewport] = useState(0);
  const [measuredTick, setMeasuredTick] = useState(0);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    key: string;
    pos: "before" | "after";
  } | null>(null);

  dragKeyRef.current = dragKey;

  // ── Build flat row list (headers + items) ──
  const rows = useMemo(
    () => buildRows(items, groups),
    [items, groups],
  );

  const headerIndices = useMemo(() => {
    const arr: number[] = [];
    rows.forEach((r, i) => {
      if (r.kind === "header") arr.push(i);
    });
    return arr;
  }, [rows]);

  // ── Compute cumulative offsets ──
  const rowSize = useCallback(
    (row: Row<T>): number => {
      if (row.kind === "header") {
        return row.group.headerSize ?? DEFAULT_HEADER_SIZE;
      }
      if (itemSize != null) return itemSize;
      if (row.item.size != null) return row.item.size;
      return measuredRef.current.get(row.key) ?? estimatedItemSize;
    },
    [itemSize, estimatedItemSize],
  );

  const offsets = useMemo(() => {
    const arr = new Array<number>(rows.length + 1);
    let acc = 0;
    arr[0] = 0;
    for (let i = 0; i < rows.length; i++) {
      acc += rowSize(rows[i]);
      arr[i + 1] = acc;
    }
    return arr;
    // measuredTick forces recompute when the measurement cache changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, rowSize, measuredTick]);

  const contentSize = offsets[rows.length] ?? 0;
  const showLoader = hasMore && loadingContent != null;
  const loaderSize = showLoader
    ? horizontal
      ? LOADER_SIZE_HORIZONTAL
      : LOADER_SIZE_VERTICAL
    : 0;
  const totalSize = contentSize + loaderSize;

  // ── Visible range ──
  const { startIdx, endIdx } = useMemo(() => {
    if (!virtual || rows.length === 0) {
      return { startIdx: 0, endIdx: rows.length - 1 };
    }
    const lo = scrollPos - overscan;
    const hi = scrollPos + viewport + overscan;
    const s = Math.max(0, findFirstVisible(offsets, lo, rows.length) - 1);
    const e = Math.min(
      rows.length - 1,
      findLastVisible(offsets, hi, rows.length) + 1,
    );
    return { startIdx: s, endIdx: Math.max(s, e) };
  }, [virtual, rows.length, offsets, scrollPos, viewport, overscan]);

  // ── Active group (for sticky header) ──
  const activeGroupInfo = useMemo(() => {
    if (headerIndices.length === 0 || horizontal || !stickyGroupHeader) {
      return null;
    }
    let lo = 0;
    let hi = headerIndices.length - 1;
    let ans = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (offsets[headerIndices[mid]] <= scrollPos) {
        ans = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    if (ans < 0) return null;
    const curIdx = headerIndices[ans];
    const next = headerIndices[ans + 1];
    const curRow = rows[curIdx];
    if (curRow.kind !== "header") return null;
    const group = curRow.group;
    const headerH = group.headerSize ?? DEFAULT_HEADER_SIZE;
    let push = 0;
    if (next != null) {
      const nextOffset = offsets[next];
      const delta = scrollPos + headerH - nextOffset;
      if (delta > 0) push = Math.min(delta, headerH);
    }
    return { group, push };
  }, [headerIndices, offsets, scrollPos, horizontal, stickyGroupHeader, rows]);

  // ── Viewport size tracking ──
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => {
      setViewport(horizontal ? el.clientWidth : el.clientHeight);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [horizontal]);

  // ── Height measurement via ResizeObserver ──
  useLayoutEffect(() => {
    if (itemSize != null) return; // fixed size — no measurement
    const ro = new ResizeObserver((entries) => {
      let changed = false;
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        const key = el.dataset.rowKey;
        if (!key) continue;
        const size = horizontal
          ? entry.borderBoxSize?.[0]?.inlineSize ??
            entry.contentRect.width
          : entry.borderBoxSize?.[0]?.blockSize ??
            entry.contentRect.height;
        const prev = measuredRef.current.get(key);
        if (prev !== size) {
          measuredRef.current.set(key, size);
          changed = true;
        }
      }
      if (changed) setMeasuredTick((t) => t + 1);
    });
    roRef.current = ro;
    return () => {
      ro.disconnect();
      roRef.current = null;
    };
  }, [itemSize, horizontal]);

  // Observe currently rendered rows (runs after every render)
  useLayoutEffect(() => {
    if (itemSize != null) return;
    const ro = roRef.current;
    const spacer = spacerRef.current;
    if (!ro || !spacer) return;
    const els = spacer.querySelectorAll<HTMLElement>("[data-row-key]");
    const seen = new Set<string>();
    els.forEach((el) => {
      const key = el.dataset.rowKey!;
      seen.add(key);
      trackedEls.current.set(key, el);
      ro.observe(el);
    });
    for (const [key, el] of trackedEls.current) {
      if (!seen.has(key)) {
        ro.unobserve(el);
        trackedEls.current.delete(key);
      }
    }
  });

  // ── Reset load guard when items grow or hasMore toggles ──
  const prevLen = useRef(items.length);
  useEffect(() => {
    if (items.length !== prevLen.current) {
      prevLen.current = items.length;
      loadingMoreRef.current = false;
    }
  }, [items.length]);

  useEffect(() => {
    if (!hasMore) loadingMoreRef.current = false;
  }, [hasMore]);

  // ── Scroll handler ──
  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const el = e.currentTarget;
      const pos = horizontal ? el.scrollLeft : el.scrollTop;
      setScrollPos(pos);
      if (onLoadMore && hasMore && !loadingMoreRef.current) {
        const client = horizontal ? el.clientWidth : el.clientHeight;
        const total = horizontal ? el.scrollWidth : el.scrollHeight;
        if (total - pos - client < loadMoreThreshold) {
          loadingMoreRef.current = true;
          onLoadMore();
        }
      }
    },
    [horizontal, onLoadMore, hasMore, loadMoreThreshold],
  );

  // ── Drag & drop ──
  const handleDragStart = useCallback(
    (e: React.DragEvent, row: Row<T>) => {
      if (!draggable || row.kind !== "item") return;
      if (row.item.draggable === false) return;
      setDragKey(row.key);
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", row.key);
    },
    [draggable],
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent, row: Row<T>) => {
      if (!draggable || !dragKeyRef.current || row.kind !== "item") return;
      if (row.key === dragKeyRef.current) return;
      if (row.item.droppable === false) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      const rect = e.currentTarget.getBoundingClientRect();
      let pos: "before" | "after";
      if (horizontal) {
        pos = e.clientX - rect.left < rect.width / 2 ? "before" : "after";
      } else {
        pos = e.clientY - rect.top < rect.height / 2 ? "before" : "after";
      }
      setDropTarget((prev) =>
        prev && prev.key === row.key && prev.pos === pos
          ? prev
          : { key: row.key, pos },
      );
    },
    [draggable, horizontal],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent, row: Row<T>) => {
      if (!draggable || !dragKeyRef.current || row.kind !== "item") return;
      e.preventDefault();
      const dragRow = rows.find((r) => r.key === dragKeyRef.current);
      if (dragRow && dragRow.kind === "item" && onDrop) {
        onDrop({
          dragItem: dragRow.item,
          targetItem: row.item,
          dropPosition: dropTarget?.pos ?? "after",
        });
      }
      setDragKey(null);
      setDropTarget(null);
    },
    [draggable, rows, onDrop, dropTarget],
  );

  const handleDragEnd = useCallback(() => {
    setDragKey(null);
    setDropTarget(null);
  }, []);

  // ── Render ──
  const snapType =
    snap !== "none" ? `${horizontal ? "x" : "y"} mandatory` : undefined;

  return (
    <div
      ref={wrapperRef}
      className={[styles.wrapper, className].filter(Boolean).join(" ")}
      style={style}
    >
      <div
        ref={scrollRef}
        className={[
          styles.scroll,
          horizontal ? styles.scrollHorizontal : styles.scrollVertical,
        ].join(" ")}
        style={{ scrollSnapType: snapType }}
        onScroll={handleScroll}
      >
        <div
          ref={spacerRef}
          className={styles.spacer}
          style={
            horizontal
              ? { width: totalSize, height: "100%" }
              : { height: totalSize, width: "100%" }
          }
        >
          {Array.from(
            { length: endIdx - startIdx + 1 },
            (_, vi) => {
              const rowIdx = startIdx + vi;
              const row = rows[rowIdx];
              const offset = offsets[rowIdx];
              const isItem = row.kind === "item";
            const fixedSize =
              row.kind === "header"
                ? (row.group.headerSize ?? DEFAULT_HEADER_SIZE)
                : (itemSize ?? row.item.size);
            const isDragging = dragKey === row.key;
            const isDropTarget = dropTarget?.key === row.key;

            const rowClasses: string[] = [styles.row];
            if (row.kind === "header") rowClasses.push(styles.groupHeader);
            if (isDragging) rowClasses.push(styles.dragging);
            if (isDropTarget && dropTarget) {
              if (horizontal) {
                rowClasses.push(
                  dropTarget.pos === "before"
                    ? styles.dropIndicatorBeforeH
                    : styles.dropIndicatorAfterH,
                );
              } else {
                rowClasses.push(
                  dropTarget.pos === "before"
                    ? styles.dropIndicatorBefore
                    : styles.dropIndicatorAfter,
                );
              }
            }

            const rowStyle: CSSProperties = horizontal
              ? {
                  transform: `translateX(${offset}px)`,
                  left: "0",
                  top: "0",
                  bottom: "0",
                  ...(fixedSize != null ? { width: fixedSize } : {}),
                  scrollSnapAlign: snap !== "none" ? snap : undefined,
                }
              : {
                  transform: `translateY(${offset}px)`,
                  left: "0",
                  right: "0",
                  top: "0",
                  ...(fixedSize != null ? { height: fixedSize } : {}),
                  scrollSnapAlign: snap !== "none" ? snap : undefined,
                };

            return (
              <div
                key={row.key}
                data-row-key={row.key}
                className={rowClasses.join(" ")}
                style={rowStyle}
                draggable={
                  draggable && isItem && row.item.draggable !== false
                }
                onDragStart={
                  draggable && isItem
                    ? (e) => handleDragStart(e, row)
                    : undefined
                }
                onDragOver={
                  draggable && isItem
                    ? (e) => handleDragOver(e, row)
                    : undefined
                }
                onDrop={
                  draggable && isItem
                    ? (e) => handleDrop(e, row)
                    : undefined
                }
                onDragEnd={draggable ? handleDragEnd : undefined}
              >
                {row.kind === "header"
                  ? (renderGroupHeader
                      ? renderGroupHeader(row.group)
                      : row.group.title)
                  : renderItem(row.item, row.itemIndex)}
              </div>
            );
          })}

          {/* Loader at the end */}
          {showLoader && (
            <div
              className={styles.loading}
              style={
                horizontal
                  ? {
                      transform: `translateX(${contentSize}px)`,
                      width: loaderSize,
                      left: "0",
                      top: "0",
                      bottom: "0",
                    }
                  : {
                      transform: `translateY(${contentSize}px)`,
                      height: loaderSize,
                      left: "0",
                      right: "0",
                      top: "0",
                    }
              }
            >
              {loadingContent}
            </div>
          )}
        </div>
      </div>

      {/* Sticky group header overlay (vertical only) */}
      {activeGroupInfo && (
        <div
          className={styles.stickyHeader}
          style={{
            height: activeGroupInfo.group.headerSize ?? DEFAULT_HEADER_SIZE,
            transform: `translateY(${-activeGroupInfo.push}px)`,
          }}
        >
          {renderGroupHeader
            ? renderGroupHeader(activeGroupInfo.group)
            : activeGroupInfo.group.title}
        </div>
      )}

      {/* Empty state */}
      {rows.length === 0 && !showLoader && emptyContent && (
        <div className={styles.empty}>{emptyContent}</div>
      )}
    </div>
  );
}
