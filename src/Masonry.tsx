/**
 * BreezeMasonry — responsive masonry / waterfall layout.
 *
 * Lays out variable-height children into a multi-column flow, like a
 * short-video feed or a social recommendation grid. Items are placed into
 * the shortest column so heights stay balanced as new items arrive.
 *
 *   - columns: number of columns, or a responsive config
 *     ({ xs, sm, md, lg, xl, xxl }) keyed to container width breakpoints.
 *     Default { xs: 2, sm: 2, md: 3, lg: 4, xl: 4, xxl: 5 }.
 *   - gap: gutter between items. xs/sm/md/lg/xl/xxl or a number (px).
 *     Default "md".
 *   - data + renderItem: the items are driven by a `data` array so the
 *     layout reflows when items are added / removed / reordered. Each item
 *     must have a stable `key` (via `itemKey`).
 *   - virtual + height: enable virtual scrolling. Only items within the
 *     viewport (plus a buffer) are mounted; the rest are positioned but
 *     not rendered. Needs `estimatedItemHeight` for the first pass before
 *     real heights are measured.
 *
 * Usage:
 *   <Masonry
 *     data={posts}
 *     itemKey={(p) => p.id}
 *     renderItem={(p) => <Card {...p} />}
 *   />
 *
 *   <Masonry
 *     data={posts}
 *     itemKey={(p) => p.id}
 *     renderItem={(p) => <Card {...p} />}
 *     virtual
 *     height={600}
 *     estimatedItemHeight={200}
 *   />
 *
 * For an infinite feed, append to `data` and the new items flow into the
 * shortest columns without re-laying-out the existing ones.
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

export type MasonryGap = "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | number;

export interface MasonryColumns {
  xs?: number;
  sm?: number;
  md?: number;
  lg?: number;
  xl?: number;
  xxl?: number;
}

export interface MasonryProps<T> {
  /** Items to lay out. Add/remove/reorder to update the grid. */
  data: T[];
  /** Stable key for each item — used for React reconciliation + layout cache. */
  itemKey: (item: T, index: number) => string | number;
  /** Render a single item. */
  renderItem: (item: T, index: number) => ReactNode;
  /** Number of columns, or a responsive breakpoint map. */
  columns?: number | MasonryColumns;
  /** Gutter between items. Default "md". */
  gap?: MasonryGap;
  /** Enable virtual scrolling — only visible items are mounted. */
  virtual?: boolean;
  /** Viewport height (px) when virtual is on. */
  height?: number;
  /** Estimated item height (px) for the first layout pass before real
   *  heights are measured. Default 200. */
  estimatedItemHeight?: number;
  className?: string;
}

// Container-width breakpoints (px). Match the design token scale.
const BP = { sm: 640, md: 768, lg: 1024, xl: 1280, xxl: 1536 } as const;

// Pixel values for the named gaps. The token CSS variables can't be parsed
// at layout-compute time (they're "var(--breeze-space-md)" strings), so we
// mirror the numeric values here. Keep in sync with tokens.css.
const GAP_PX: Record<Exclude<MasonryGap, number>, number> = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

const DEFAULT_COLUMNS: MasonryColumns = { xs: 2, sm: 2, md: 3, lg: 4, xl: 4, xxl: 5 };
// Extra rows of buffer above/below the viewport when virtual scrolling.
const VIRTUAL_BUFFER = 3;

const useStyles = makeStyles({
  root: {
    position: "relative",
    width: "100%",
  },
  // A fixed-height viewport inside the page: it scrolls its own content and
  // never stretches past the height it was given (or the window).
  scrollRoot: {
    maxWidth: "100%",
    boxSizing: "border-box",
    overflowY: "auto",
    // Thin translucent scrollbar, matching the rest of the system.
    scrollbarWidth: "thin",
    "::-webkit-scrollbar": { width: "6px", background: "transparent" },
    "::-webkit-scrollbar-thumb": { borderRadius: "3px" },
    "::-webkit-scrollbar-track": { background: "transparent" },
  },
  item: {
    position: "absolute",
    // Will-change helps the browser composite the absolutely-positioned items.
    willChange: "transform",
  },
});

interface ItemPos {
  left: number;
  top: number;
  width: number;
  /** Which data index this position is for — used to filter visible items. */
  index: number;
}

function resolveColumns(cols: number | MasonryColumns | undefined, width: number): number {
  if (typeof cols === "number") return Math.max(1, cols);
  const c = cols ?? DEFAULT_COLUMNS;
  let n = c.xs ?? 1;
  if (width >= BP.sm && c.sm) n = c.sm;
  if (width >= BP.md && c.md) n = c.md;
  if (width >= BP.lg && c.lg) n = c.lg;
  if (width >= BP.xl && c.xl) n = c.xl;
  if (width >= BP.xxl && c.xxl) n = c.xxl;
  return Math.max(1, n);
}

export function Masonry<T>({
  data,
  itemKey,
  renderItem,
  columns,
  gap = "md",
  virtual = false,
  height,
  estimatedItemHeight = 200,
  className,
}: MasonryProps<T>) {
  const styles = useStyles();
  const rootRef = useRef<HTMLDivElement>(null);
  // Map of item key -> measured height. Persists across reflows so items
  // whose content hasn't changed don't need to be re-measured.
  const heights = useRef<Map<string, number>>(new Map());
  // Store item element refs by key so we can measure them.
  const itemEls = useRef<Map<string, HTMLDivElement>>(new Map());
  const [colCount, setColCount] = useState(1);
  const [positions, setPositions] = useState<Map<string, ItemPos>>(new Map());
  const [containerWidth, setContainerWidth] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);
  const [totalHeight, setTotalHeight] = useState(0);

  const gapPx = typeof gap === "number" ? gap : GAP_PX[gap];
  const isVirtual = virtual && height != null;

  // Incremental layout cache: remember the last-computed positions and column
  // heights so appending items only lays out the new tail instead of re-running
  // over the whole dataset. Invalidated when columns / width / gap change.
  const layoutCache = useRef<{ positions: Map<string, ItemPos>; colHeights: number[]; dataLen: number; sig: string }>({
    positions: new Map(),
    colHeights: [],
    dataLen: 0,
    sig: "",
  });

  // Track container width for responsive column count.
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      setContainerWidth(w);
      setColCount(resolveColumns(columns, w));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [columns]);

  // (Re)compute the layout. Incremental: if only the tail of `data` grew
  // (same columns/width/gap), reuse the cached positions + column heights and
  // only place the new items. A signature change (columns/width/gap) or a
  // shrink forces a full recompute.
  const compute = useCallback(() => {
    const colWidth = containerWidth > 0 && colCount > 1
      ? (containerWidth - gapPx * (colCount - 1)) / colCount
      : containerWidth;
    const sig = `${colCount}:${containerWidth}:${gapPx}`;

    const cache = layoutCache.current;
    // Only safe when the cached prefix is still the same data. Equal-length
    // reorders or swaps keep `dataLen <= data.length` true, and would reuse
    // stale key -> slot entries (old keys never placed, new keys hidden at
    // 0,0). Verify the prefix by key + index before taking the fast path.
    const prefixMatches = cache.dataLen > 0 && Array.from({ length: cache.dataLen }, (_, i) => {
      const key = String(itemKey(data[i], i));
      const pos = cache.positions.get(key);
      return pos !== undefined && pos.index === i;
    }).every(Boolean);
    const canIncrement = cache.sig === sig && prefixMatches && cache.dataLen <= data.length;

    let next: Map<string, ItemPos>;
    let colHeights: number[];

    if (canIncrement) {
      // Reuse everything up to cache.dataLen, only place the new tail.
      next = new Map(cache.positions);
      colHeights = [...cache.colHeights];
      for (let index = cache.dataLen; index < data.length; index += 1) {
        const item = data[index];
        const key = String(itemKey(item, index));
        const h = heights.current.get(key) ?? estimatedItemHeight;
        let col = 0;
        for (let c = 1; c < colCount; c += 1) {
          if (colHeights[c] < colHeights[col]) col = c;
        }
        const left = col * (colWidth + gapPx);
        const top = colHeights[col];
        next.set(key, { left, top, width: colWidth, index });
        colHeights[col] = top + h + gapPx;
      }
    } else {
      // Full recompute: columns / width / gap changed, or data shrank.
      next = new Map();
      colHeights = new Array(colCount).fill(0);
      data.forEach((item, index) => {
        const key = String(itemKey(item, index));
        const h = heights.current.get(key) ?? estimatedItemHeight;
        let col = 0;
        for (let c = 1; c < colCount; c += 1) {
          if (colHeights[c] < colHeights[col]) col = c;
        }
        const left = col * (colWidth + gapPx);
        const top = colHeights[col];
        next.set(key, { left, top, width: colWidth, index });
        colHeights[col] = top + h + gapPx;
      });
    }

    // Last occurrence wins, so the rendering map must match: every key resolves
    // to exactly one slot (duplicate keys would otherwise stack two live items
    // on one position and leave the older DOM behind).
    layoutCache.current = { positions: next, colHeights, dataLen: data.length, sig };
    setPositions(next);
    const th = Math.max(0, ...colHeights) - gapPx;
    setTotalHeight(th);
  }, [data, itemKey, colCount, containerWidth, gapPx, estimatedItemHeight]);

  // Measure each item's height after render, then recompute if changed.
  useLayoutEffect(() => {
    let changed = false;
    itemEls.current.forEach((el, key) => {
      const h = el.getBoundingClientRect().height;
      if (heights.current.get(key) !== h) {
        heights.current.set(key, h);
        changed = true;
      }
    });
    if (changed) compute();
    else compute();
  }, [compute]);

  // Observe each item for height changes (async image load, content updates).
  useEffect(() => {
    const ro = new ResizeObserver((entries) => {
      let changed = false;
      for (const entry of entries) {
        const el = entry.target as HTMLDivElement;
        const key = el.dataset.masonryKey;
        if (!key) continue;
        const h = entry.contentRect.height;
        if (heights.current.get(key) !== h) {
          heights.current.set(key, h);
          changed = true;
        }
      }
      if (changed) compute();
    });
    itemEls.current.forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [compute, data]);

  // Clean up caches for removed items.
  useEffect(() => {
    const liveKeys = new Set(data.map((item, i) => String(itemKey(item, i))));
    heights.current.forEach((_, key) => {
      if (!liveKeys.has(key)) heights.current.delete(key);
    });
    itemEls.current.forEach((_, key) => {
      if (!liveKeys.has(key)) itemEls.current.delete(key);
    });
  }, [data, itemKey]);

  // Not memoised: each call returns a fresh closure keyed to the item, so
  // React's ref lifecycle (attach on mount, null on unmount) runs correctly
  // per item. A shared useCallback here would let one item's unmount null
  // out the ref for a different item that reused the same closure, leaving
  // stale DOM in itemEls and producing duplicate/stacked items on re-mount.
  const setItemRef = (key: string) => (el: HTMLDivElement | null) => {
    if (el) itemEls.current.set(key, el);
    else itemEls.current.delete(key);
  };

  // rAF-throttled scroll: coalesce multiple scroll events into one state
  // update per frame so high-frequency wheel/touch scrolling doesn't trigger
  // a re-render per event.
  const rafId = useRef<number | undefined>(undefined);
  const onScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const top = (e.target as HTMLDivElement).scrollTop;
    if (rafId.current != null) return;
    rafId.current = requestAnimationFrame(() => {
      rafId.current = undefined;
      setScrollTop(top);
    });
  }, []);

  useEffect(() => () => {
    if (rafId.current != null) cancelAnimationFrame(rafId.current);
  }, []);

  // Determine which items are visible when virtual scrolling.
  const visibleKeys = useMemo(() => {
    if (!isVirtual) return null;
    const vpTop = scrollTop;
    const vpBottom = scrollTop + height!;
    const buffer = estimatedItemHeight * VIRTUAL_BUFFER;
    const keys = new Set<string>();
    positions.forEach((pos, key) => {
      const h = heights.current.get(key) ?? estimatedItemHeight;
      const itemTop = pos.top;
      const itemBottom = pos.top + h;
      // Render if the item overlaps the viewport (expanded by buffer).
      if (itemBottom >= vpTop - buffer && itemTop <= vpBottom + buffer) {
        keys.add(key);
      }
    });
    return keys;
  }, [isVirtual, scrollTop, positions, height, estimatedItemHeight]);

  const memoData = useMemo(() => data, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  // Width a single item receives, mirrored onto not-yet-measured placeholders.
  const innerWidth = containerWidth > 0 && colCount > 1
    ? (containerWidth - gapPx * (colCount - 1)) / colCount
    : containerWidth;

  // Items are absolutely positioned, so the root has no intrinsic height.
  // Without an explicit height the 8-item grid collapses to 0 and its cards
  // spill over the next section, looking like duplicates of the virtual grid.
  const rootStyle: CSSProperties = isVirtual
    ? { height: `${height}px`, overflowY: "auto" }
    : { height: totalHeight ? `${totalHeight}px` : undefined };

  const innerStyle: CSSProperties = isVirtual
    ? { height: `${totalHeight}px` }
    : {};

  return (
    <div
      ref={rootRef}
      className={[isVirtual ? styles.scrollRoot : styles.root, className].filter(Boolean).join(" ")}
      style={rootStyle}
      onScroll={isVirtual ? onScroll : undefined}
    >
      {isVirtual ? (
        <div className={styles.root} style={innerStyle}>
          {memoData.map((item, index) => {
            const key = String(itemKey(item, index));
            const pos = positions.get(key);
            if (!pos) {
              return (
                <div
                  key={key}
                  ref={setItemRef(key)}
                  data-masonry-key={key}
                  className={styles.item}
                  style={innerWidth ? { visibility: "hidden", width: `${innerWidth}px` } : { visibility: "hidden" }}
                >
                  {renderItem(item, index)}
                </div>
              );
            }
            if (visibleKeys && !visibleKeys.has(key)) return null;
            return (
              <div
                key={key}
                ref={setItemRef(key)}
                data-masonry-key={key}
                className={styles.item}
                style={{
                  transform: `translate(${pos.left}px, ${pos.top}px)`,
                  width: `${pos.width}px`,
                }}
              >
                {renderItem(item, index)}
              </div>
            );
          })}
        </div>
      ) : (
        memoData.map((item, index) => {
          const key = String(itemKey(item, index));
          const pos = positions.get(key);
          if (!pos) {
            return (
              <div
                key={key}
                ref={setItemRef(key)}
                data-masonry-key={key}
                className={styles.item}
                style={innerWidth ? { visibility: "hidden", width: `${innerWidth}px` } : { visibility: "hidden" }}
              >
                {renderItem(item, index)}
              </div>
            );
          }
          return (
            <div
              key={key}
              ref={setItemRef(key)}
              data-masonry-key={key}
              className={styles.item}
              style={{
                transform: `translate(${pos.left}px, ${pos.top}px)`,
                width: `${pos.width}px`,
              }}
            >
              {renderItem(item, index)}
            </div>
          );
        })
      )}
    </div>
  );
}
