/**
 * Pagination — page navigation control.
 *
 * Layout: ‹ 1 ⋯ 5 [6] 7 ⋯ 50 ›
 *   - Prev/next chevrons at each end (disabled at bounds)
 *   - First and last page always shown
 *   - Pages around current shown; gaps collapsed with ⋯
 *   - Active page: rounded square outline in brand color (no fill)
 *   - All items are borderless text/glyphs except the active outline
 *
 * Native Breeze component — uses makeStyles (JS-in-CSS) only, no Fluent UI
 * component dependencies.
 */

import { useCallback } from "react";
import { makeStyles } from "@fluentui/react-components";
import { breeze } from "./tokens";

const useStyles = makeStyles({
  root: {
    display: "inline-flex",
    alignItems: "center",
    columnGap: "4px",
    paddingTop: "8px",
    paddingBottom: "4px",
  },
  item: {
    minWidth: "28px",
    height: "28px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: "6px",
    paddingRight: "6px",
    border: "none",
    backgroundColor: "transparent",
    color: breeze.color.text2,
    fontSize: breeze.text.sm,
    fontWeight: breeze.weight.medium,
    borderRadius: breeze.radius.sm,
    cursor: "pointer",
    userSelect: "none",
    transitionProperty: "color, background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": {
      color: breeze.color.text,
      backgroundColor: breeze.color.cardHover,
    },
    ":disabled": {
      color: breeze.color.text3,
      cursor: "default",
      ":hover": {
        color: breeze.color.text3,
        backgroundColor: "transparent",
      },
    },
  },
  active: {
    color: breeze.color.brand,
    border: `1px solid ${breeze.color.brand}`,
    fontWeight: breeze.weight.semibold,
    ":hover": {
      color: breeze.color.brand,
      backgroundColor: breeze.color.brandSoft,
    },
  },
  ellipsis: {
    cursor: "default",
    ":hover": {
      color: breeze.color.text2,
      backgroundColor: "transparent",
    },
  },
});

export interface PaginationProps {
  /** Current page, 1-based. */
  page: number;
  /** Total number of pages. */
  total: number;
  /** Called when the user picks a page. */
  onChange: (page: number) => void;
}

type Item = { type: "page"; value: number } | { type: "ellipsis" };

/** Build the visible page items: first, ellipsis if needed, window around
 *  current, ellipsis if needed, last. */
function buildItems(page: number, total: number): Item[] {
  if (total <= 1) return [{ type: "page", value: 1 }];
  const items: Item[] = [{ type: "page", value: 1 }];
  const start = Math.max(2, page - 1);
  const end = Math.min(total - 1, page + 1);
  if (start > 2) items.push({ type: "ellipsis" });
  for (let p = start; p <= end; p++) items.push({ type: "page", value: p });
  if (end < total - 1) items.push({ type: "ellipsis" });
  items.push({ type: "page", value: total });
  return items;
}

export function Pagination({ page, total, onChange }: PaginationProps) {
  const styles = useStyles();
  const items = buildItems(page, total);
  const go = useCallback(
    (p: number) => {
      const clamped = Math.max(1, Math.min(total, p));
      if (clamped !== page) onChange(clamped);
    },
    [page, total, onChange],
  );

  return (
    <div className={styles.root}>
      <button
        type="button"
        className={styles.item}
        disabled={page <= 1}
        onClick={() => go(page - 1)}
        aria-label="Previous page"
      >
        ‹
      </button>
      {items.map((item, i) =>
        item.type === "ellipsis" ? (
          <span key={`e${i}`} className={`${styles.item} ${styles.ellipsis}`}>
            ⋯
          </span>
        ) : (
          <button
            key={item.value}
            type="button"
            className={`${styles.item} ${item.value === page ? styles.active : ""}`}
            onClick={() => go(item.value)}
            aria-current={item.value === page ? "page" : undefined}
          >
            {item.value}
          </button>
        ),
      )}
      <button
        type="button"
        className={styles.item}
        disabled={page >= total}
        onClick={() => go(page + 1)}
        aria-label="Next page"
      >
        ›
      </button>
    </div>
  );
}
