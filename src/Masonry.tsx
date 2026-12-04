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
 *   - `position: absolute` per item, measured after mount, so items with
 *     async-loaded content (images) reflow on resize via ResizeObserver.
 *
 * Usage:
 *   <Masonry
 *     data={posts}
 *     itemKey={(p) => p.id}
 *     renderItem={(p) => <Card {...p} />}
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

const useStyles = makeStyles({
  root: {
    position: "relative",
    width: "100%",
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
}

function resolveColumns(cols: number | MasonryColumns | undefined, width: number): number {
  if (typeof cols === "number") return Math.max(1, cols);
  const c = cols ?? DEFAULT_COLUMNS;
  // Pick the largest breakpoint whose threshold the container meets.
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

  const gapPx = typeof gap === "number" ? gap : GAP_PX[gap];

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

  // (Re)compute the layout whenever data, column count, or gap changes.
  const compute = useCallback(() => {
    const colWidth = containerWidth > 0 && colCount > 1
      ? (containerWidth - gapPx * (colCount - 1)) / colCount
      : containerWidth;
    const colHeights = new Array(colCount).fill(0);
    const next = new Map<string, ItemPos>();

    data.forEach((item, index) => {
      const key = String(itemKey(item, index));
      const h = heights.current.get(key) ?? 0;
      // Pick the shortest column.
      let col = 0;
      for (let c = 1; c < colCount; c++) {
        if (colHeights[c] < colHeights[col]) col = c;
      }
      const left = col * (colWidth + gapPx);
      const top = colHeights[col];
      next.set(key, { left, top, width: colWidth });
      colHeights[col] = top + h + gapPx;
    });

    setPositions(next);
    // Set the root height so the container grows to fit the tallest column.
    const root = rootRef.current;
    if (root) {
      root.style.height = `${Math.max(0, ...colHeights) - gapPx}px`;
    }
  }, [data, itemKey, colCount, containerWidth, gapPx]);

  // Measure each item's height after render, then compute positions.
  useLayoutEffect(() => {
    let changed = false;
    itemEls.current.forEach((el, key) => {
      const h = el.getBoundingClientRect().height;
      if (heights.current.get(key) !== h) {
        heights.current.set(key, h);
        changed = true;
      }
    });
    // Always recompute: data/columns/gap may have changed even if heights
    // didn't (e.g. items removed).
    void changed;
    compute();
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
      if (!liveKeys.has(key)) {
        const el = itemEls.current.get(key);
        if (el) itemEls.current.delete(key);
      }
    });
  }, [data, itemKey]);

  const setItemRef = useCallback((key: string) => (el: HTMLDivElement | null) => {
    if (el) itemEls.current.set(key, el);
    else itemEls.current.delete(key);
  }, []);

  const memoData = useMemo(() => data, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={rootRef} className={[styles.root, className].filter(Boolean).join(" ")}>
      {memoData.map((item, index) => {
        const key = String(itemKey(item, index));
        const pos = positions.get(key);
        const style: CSSProperties = pos
          ? { transform: `translate(${pos.left}px, ${pos.top}px)`, width: `${pos.width}px` }
          : { visibility: "hidden" };
        return (
          <div
            key={key}
            ref={setItemRef(key)}
            data-masonry-key={key}
            className={styles.item}
            style={style}
          >
            {renderItem(item, index)}
          </div>
        );
      })}
    </div>
  );
}
