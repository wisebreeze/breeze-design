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
import { useDndContext } from "./DndProvider";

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
  /** Id of the list the drag started from. Same as targetListId for
   *  same-list reordering; different for cross-list moves. Requires a
   *  wrapping <DndProvider>; null when no provider is present. */
  sourceListId?: string;
  /** Id of the list the drop landed on. */
  targetListId?: string;
}

export interface ListProps<T = unknown> {
  items: ListItem<T>[];
  /** Unique id for this list. Required for cross-list drag & drop
   *  (used as the drop-zone identifier inside <DndProvider>). When
   *  omitted, the list still supports same-list reordering via its
   *  internal fallback drag handler. */
  id?: string;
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

  // Floating ghost that follows the pointer during a drag. Cloned from
  // the source row's DOM, so it carries the row's exact appearance.
  dragGhost: {
    position: "fixed",
    left: "0",
    top: "0",
    pointerEvents: "none",
    zIndex: "9999",
    opacity: "0.85",
    boxShadow: breeze.shadow.lg,
    borderRadius: breeze.radius.sm,
    overflow: "hidden",
  },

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
    id,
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

  // ── DnD context ──
  // When wrapped in a <DndProvider>, the list registers as a drop zone
  // and delegates drag handling to the provider (enabling cross-list
  // moves). Without a provider we fall back to the internal same-list
  // drag handler so the component stays usable standalone.
  const dnd = useDndContext();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const roRef = useRef<ResizeObserver | null>(null);
  const measuredRef = useRef<Map<string, number>>(new Map());
  const trackedEls = useRef<Map<string, HTMLElement>>(new Map());
  const loadingMoreRef = useRef(false);

  const [scrollPos, setScrollPos] = useState(0);
  const [viewport, setViewport] = useState(0);
  const [measuredTick, setMeasuredTick] = useState(0);

  // ── Drag state (internal fallback when no DndProvider) ──
  // dragKey: the item currently being dragged (null when idle). Drives
  //   the 0.4 opacity on the source row and the drop indicator on the
  //   hovered target.
  // dropTarget: { key, pos } of the row the pointer is hovering over,
  //   with pos = "before" | "after" depending on which half of the row.
  // The floating ghost is managed imperatively via dragStateRef (its
  // position is updated on every pointermove without a React re-render).
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    key: string;
    pos: "before" | "after";
  } | null>(null);

  // Refs that the global pointer listeners read/write. These avoid
  // stale closures and let us start/stop the drag without re-binding
  // the window listeners.
  const dragStateRef = useRef<{
    key: string;
    row: Row<T>;
    startX: number;
    startY: number;
    offsetX: number; // pointer offset within the row
    offsetY: number;
    active: boolean; // true once the move threshold is exceeded
    ghostEl: HTMLElement | null;
    autoScrollRaf: number;
  } | null>(null);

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

  // ── Drag & drop (pointer-events based, no H5 DnD) ──
  //
  // Flow:
  //   1. pointerdown on a row → record the candidate (key, row, pointer
  //      pos, offset within row). Don't start dragging yet.
  //   2. pointermove (window) → if movement exceeds DRAG_THRESHOLD,
  //      activate the drag: clone the row into a fixed-position ghost,
  //      hide the source via opacity. On every move, update ghost
  //      position, hit-test for the drop target, and auto-scroll near
  //      the viewport edges.
  //   3. pointerup (window) → if active, fire onDrop and tear down.
  //
  // This mirrors dnd-kit's sensor approach: a small activation threshold
  // prevents accidental drags on click, and pointer events unify mouse
  // + touch + pen.

  const DRAG_THRESHOLD = 5; // px of movement before drag activates
  const AUTO_SCROLL_EDGE = 40; // px from viewport edge that triggers auto-scroll
  const AUTO_SCROLL_SPEED = 8; // px per frame

  // Clean up ghost element and listeners on unmount.
  useEffect(() => {
    return () => {
      const ds = dragStateRef.current;
      if (ds?.ghostEl) ds.ghostEl.remove();
      if (ds?.autoScrollRaf) cancelAnimationFrame(ds.autoScrollRaf);
    };
  }, []);

  const cleanupDrag = useCallback(() => {
    const ds = dragStateRef.current;
    if (ds?.ghostEl) {
      ds.ghostEl.remove();
    }
    if (ds?.autoScrollRaf) {
      cancelAnimationFrame(ds.autoScrollRaf);
    }
    dragStateRef.current = null;
    setDragKey(null);
    setDropTarget(null);
    document.body.style.userSelect = "";
  }, []);

  // Auto-scroll loop: runs while the pointer is near a viewport edge.
  const startAutoScroll = useCallback(
    (dir: 0 | 1 | -1) => {
      const ds = dragStateRef.current;
      if (!ds) return;
      const el = scrollRef.current;
      if (!el || dir === 0) {
        if (ds.autoScrollRaf) cancelAnimationFrame(ds.autoScrollRaf);
        ds.autoScrollRaf = 0;
        return;
      }
      const step = () => {
        const d = dragStateRef.current;
        if (!d || !d.active) return;
        const e = scrollRef.current;
        if (!e) return;
        if (horizontal) {
          e.scrollLeft += dir * AUTO_SCROLL_SPEED;
        } else {
          e.scrollTop += dir * AUTO_SCROLL_SPEED;
        }
        d.autoScrollRaf = requestAnimationFrame(step);
      };
      if (ds.autoScrollRaf) cancelAnimationFrame(ds.autoScrollRaf);
      ds.autoScrollRaf = requestAnimationFrame(step);
    },
    [horizontal],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent, row: Row<T>) => {
      if (!draggable || row.kind !== "item") return;
      if (row.item.draggable === false) return;
      // Only react to primary button (left click / touch / pen contact).
      if (e.button !== 0) return;

      // When a DndProvider is present, delegate the drag start to the
      // context so it can coordinate across lists. The context will
      // own the ghost, hit-test, and onDrop dispatch.
      if (dnd && id) {
        const el = e.currentTarget as HTMLElement;
        const rect = el.getBoundingClientRect();
        dnd.startDragCandidate({
          listId: id,
          rowKey: row.key,
          startX: e.clientX,
          startY: e.clientY,
          offsetX: e.clientX - rect.left,
          offsetY: e.clientY - rect.top,
          sourceEl: el,
        });
        el.setPointerCapture(e.pointerId);
        return;
      }

      // ── Internal fallback (no DndProvider) ──
      const el = e.currentTarget as HTMLElement;
      const rect = el.getBoundingClientRect();
      dragStateRef.current = {
        key: row.key,
        row,
        startX: e.clientX,
        startY: e.clientY,
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top,
        active: false,
        ghostEl: null,
        autoScrollRaf: 0,
      };

      // Capture the pointer so we keep getting move events even if the
      // pointer leaves the row.
      el.setPointerCapture(e.pointerId);
    },
    [draggable, dnd, id],
  );

  // ── Register as a drop zone with the DndProvider ──
  // The provider needs our scroll container ref (for hit-testing and
  // auto-scroll) and a way to resolve a row's ListItem by key (for the
  // onDrop callback). We re-register whenever rows change so the
  // provider's getItem always sees the current item set.
  useEffect(() => {
    if (!dnd || !id || !draggable) return;
    const unregister = dnd.register({
      id,
      el: scrollRef,
      horizontal,
      getItem: (rowKey: string) => {
        const row = rows.find((r) => r.key === rowKey);
        return row && row.kind === "item" ? row.item : null;
      },
      onDrop: (info) => {
        onDrop?.(info as ListDragInfo<T>);
      },
    });
    return unregister;
  }, [dnd, id, draggable, rows, horizontal, onDrop]);

  // Global move handler — bound once, reads from dragStateRef.
  useEffect(() => {
    if (!draggable) return;

    const onPointerMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds) return;

      const dx = e.clientX - ds.startX;
      const dy = e.clientY - ds.startY;

      // Activate drag once the threshold is exceeded.
      if (!ds.active) {
        if (Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) {
          return;
        }
        ds.active = true;
        setDragKey(ds.key);
        document.body.style.userSelect = "none";

        // Clone the source row into a floating ghost.
        const sourceEl = trackedEls.current.get(ds.key);
        if (sourceEl) {
          const ghost = sourceEl.cloneNode(true) as HTMLElement;
          ghost.className = styles.dragGhost;
          const rect = sourceEl.getBoundingClientRect();
          ghost.style.width = `${rect.width}px`;
          ghost.style.height = `${rect.height}px`;
          document.body.appendChild(ghost);
          ds.ghostEl = ghost;
        }
      }

      // Move the ghost.
      if (ds.ghostEl) {
        ds.ghostEl.style.transform = `translate(${e.clientX - ds.offsetX}px, ${e.clientY - ds.offsetY}px)`;
      }

      // Hit-test: find which row the pointer is over.
      const targetEl = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      const rowEl = targetEl?.closest("[data-row-key]") as HTMLElement | null;
      if (rowEl) {
        const targetKey = rowEl.dataset.rowKey;
        if (targetKey && targetKey !== ds.key) {
          // Check the target is an item row (not a header) and droppable.
          const targetRow = rows.find((r) => r.key === targetKey);
          if (targetRow && targetRow.kind === "item" && targetRow.item.droppable !== false) {
            const rect = rowEl.getBoundingClientRect();
            let pos: "before" | "after";
            if (horizontal) {
              pos = e.clientX - rect.left < rect.width / 2 ? "before" : "after";
            } else {
              pos = e.clientY - rect.top < rect.height / 2 ? "before" : "after";
            }
            setDropTarget((prev) =>
              prev && prev.key === targetKey && prev.pos === pos
                ? prev
                : { key: targetKey, pos },
            );
          } else {
            setDropTarget(null);
          }
        } else {
          setDropTarget(null);
        }
      } else {
        setDropTarget(null);
      }

      // Auto-scroll near viewport edges.
      const el = scrollRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        let dir: 0 | 1 | -1 = 0;
        if (horizontal) {
          if (e.clientX < rect.left + AUTO_SCROLL_EDGE) dir = -1;
          else if (e.clientX > rect.right - AUTO_SCROLL_EDGE) dir = 1;
        } else {
          if (e.clientY < rect.top + AUTO_SCROLL_EDGE) dir = -1;
          else if (e.clientY > rect.bottom - AUTO_SCROLL_EDGE) dir = 1;
        }
        startAutoScroll(dir);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds) return;

      if (ds.active) {
        // Find the drop target row at pointer position.
        const targetEl = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
        const rowEl = targetEl?.closest("[data-row-key]") as HTMLElement | null;
        let targetKey: string | null = null;
        let pos: "before" | "after" = "after";
        if (rowEl) {
          targetKey = rowEl.dataset.rowKey ?? null;
          if (targetKey && targetKey !== ds.key) {
            const targetRow = rows.find((r) => r.key === targetKey);
            if (targetRow && targetRow.kind === "item" && targetRow.item.droppable !== false) {
              const rect = rowEl.getBoundingClientRect();
              pos = horizontal
                ? e.clientX - rect.left < rect.width / 2 ? "before" : "after"
                : e.clientY - rect.top < rect.height / 2 ? "before" : "after";
            } else {
              targetKey = null;
            }
          } else {
            targetKey = null;
          }
        }

        if (targetKey && onDrop) {
          const dragRow = ds.row;
          if (dragRow.kind === "item") {
            const targetRow = rows.find((r) => r.key === targetKey);
            if (targetRow && targetRow.kind === "item") {
              onDrop({
                dragItem: dragRow.item,
                targetItem: targetRow.item,
                dropPosition: pos,
              });
            }
          }
        }
      }

      cleanupDrag();
    };

    const onPointerCancel = () => {
      cleanupDrag();
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
    };
  }, [draggable, horizontal, rows, onDrop, startAutoScroll, cleanupDrag, styles.dragGhost]);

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

            // When a DndProvider is present, drag state comes from the
            // shared context (so cross-list drags highlight correctly).
            // Otherwise fall back to the internal local drag state.
            const ctxActive = dnd?.activeDrag;
            const ctxDrop = dnd?.dropTarget;
            const isDragging = ctxActive
              ? ctxActive.listId === id && ctxActive.rowKey === row.key
              : dragKey === row.key;
            const isDropTarget = ctxDrop
              ? ctxDrop.listId === id && ctxDrop.rowKey === row.key
              : dropTarget?.key === row.key;
            const activeDropTarget = ctxDrop
              ? { pos: ctxDrop.pos }
              : dropTarget;

            const rowClasses: string[] = [styles.row];
            if (row.kind === "header") rowClasses.push(styles.groupHeader);
            if (isDragging) rowClasses.push(styles.dragging);
            if (isDropTarget && activeDropTarget) {
              if (horizontal) {
                rowClasses.push(
                  activeDropTarget.pos === "before"
                    ? styles.dropIndicatorBeforeH
                    : styles.dropIndicatorAfterH,
                );
              } else {
                rowClasses.push(
                  activeDropTarget.pos === "before"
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
                  // Prevent the browser from interpreting a drag gesture as
                  // a horizontal scroll/pan on touch devices.
                  touchAction: draggable && isItem && row.item.draggable !== false ? "none" : undefined,
                }
              : {
                  transform: `translateY(${offset}px)`,
                  left: "0",
                  right: "0",
                  top: "0",
                  ...(fixedSize != null ? { height: fixedSize } : {}),
                  scrollSnapAlign: snap !== "none" ? snap : undefined,
                  touchAction: draggable && isItem && row.item.draggable !== false ? "none" : undefined,
                };

            return (
              <div
                key={row.key}
                data-row-key={row.key}
                className={rowClasses.join(" ")}
                style={rowStyle}
                onPointerDown={
                  draggable && isItem && row.item.draggable !== false
                    ? (e) => handlePointerDown(e, row)
                    : undefined
                }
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
