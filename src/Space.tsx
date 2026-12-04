/**
 * BreezeSpace — lay out children with even spacing between them.
 *
 * A flex container that puts a fixed gap between every child so you don't
 * have to repeat margin on each item. Supports:
 *   - direction: "horizontal" (default) | "vertical"
 *   - size: gap between items. xs/sm/md/lg/xl/xxl or a number (px).
 *     Default "md".
 *   - align: cross-axis alignment. Default "center" for horizontal,
 *     "stretch" is available too.
 *   - wrap: allow items to wrap to the next line (horizontal only).
 *   - split: optional ReactNode inserted between every pair of children
 *     (e.g. a dot or divider).
 *
 * Usage:
 *   <Space>
 *     <Button>Save</Button>
 *     <Button>Cancel</Button>
 *   </Space>
 *
 *   <Space direction="vertical" size="lg">
 *     <Card />
 *     <Card />
 *   </Space>
 *
 *   <Space split={<Divider orientation="vertical" />}>
 *     <a>Terms</a>
 *     <a>Privacy</a>
 *   </Space>
 */

import { Children, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

export type SpaceDirection = "horizontal" | "vertical";
export type SpaceSize = "xs" | "sm" | "md" | "lg" | "xl" | "xxl";
export type SpaceAlign = "start" | "center" | "end" | "stretch" | "baseline";

export interface SpaceProps {
  /** Layout direction. Default "horizontal". */
  direction?: SpaceDirection;
  /**
   * Gap between items. Named sizes map to the design tokens; a number is
   * treated as pixels. Default "md".
   */
  size?: SpaceSize | number;
  /** Cross-axis alignment. Default "center". */
  align?: SpaceAlign;
  /** Allow items to wrap to the next line (horizontal only). Default false. */
  wrap?: boolean;
  /** Optional node inserted between every pair of children. */
  split?: ReactNode;
  className?: string;
  children?: ReactNode;
}

const SIZE_MAP: Record<SpaceSize, string> = {
  xs: breeze.space.xs,
  sm: breeze.space.sm,
  md: breeze.space.md,
  lg: breeze.space.lg,
  xl: breeze.space.xl,
  xxl: breeze.space.xxl,
};

const useStyles = makeStyles({
  h: {
    display: "inline-flex",
    flexDirection: "row",
  },
  v: {
    display: "inline-flex",
    flexDirection: "column",
  },
  wrap: { flexWrap: "wrap" },
  alignStart: { alignItems: "flex-start" },
  alignCenter: { alignItems: "center" },
  alignEnd: { alignItems: "flex-end" },
  alignStretch: { alignItems: "stretch" },
  alignBaseline: { alignItems: "baseline" },
  // When a split node is present we can't use gap (it would also gap the
  // split from its neighbours, doubling the spacing). Instead each item
  // after the first gets a margin on its leading edge.
  itemH: {},
  itemHSplit: { marginLeft: "var(--breeze-space-gap)" },
  itemVSplit: { marginTop: "var(--breeze-space-gap)" },
  splitH: { marginLeft: "var(--breeze-space-gap)" },
  splitV: { marginTop: "var(--breeze-space-gap)" },
});

const ALIGN_CLASS: Record<SpaceAlign, "alignStart" | "alignCenter" | "alignEnd" | "alignStretch" | "alignBaseline"> = {
  start: "alignStart",
  center: "alignCenter",
  end: "alignEnd",
  stretch: "alignStretch",
  baseline: "alignBaseline",
};

export function Space({
  direction = "horizontal",
  size = "md",
  align = "center",
  wrap = false,
  split,
  className,
  children,
}: SpaceProps) {
  const styles = useStyles();
  const gap = typeof size === "number" ? `${size}px` : SIZE_MAP[size];
  const items = Children.toArray(children).filter(Boolean);

  const rootClasses = [
    direction === "vertical" ? styles.v : styles.h,
    styles[ALIGN_CLASS[align]],
    wrap ? styles.wrap : "",
    className ?? "",
  ].filter(Boolean).join(" ");

  // No split: use CSS gap — simplest and most robust.
  if (!split || items.length <= 1) {
    return (
      <div className={rootClasses} style={{ gap }}>
        {items}
      </div>
    );
  }

  // With split: interleave split nodes between items. Use the gap CSS var so
  // each split + item pair is spaced by the same amount.
  const splitClass = direction === "vertical" ? styles.splitV : styles.splitH;
  const itemClass = direction === "vertical" ? styles.itemVSplit : styles.itemHSplit;
  const nodes: ReactNode[] = [];
  items.forEach((child, i) => {
    if (i > 0) {
      nodes.push(
        <span key={`__split_${i}`} className={splitClass} style={{ ["--breeze-space-gap" as string]: gap }} aria-hidden="true">
          {split}
        </span>,
      );
    }
    nodes.push(
      <span key={`__item_${i}`} className={itemClass} style={{ ["--breeze-space-gap" as string]: gap }}>
        {child}
      </span>,
    );
  });

  return <div className={rootClasses}>{nodes}</div>;
}
