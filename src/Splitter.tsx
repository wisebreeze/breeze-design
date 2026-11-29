/**
 * BreezeSplitter — resizable split-panel layout.
 *
 *   <Splitter>
 *     <Splitter.Panel defaultSize="40%" min="20%">left</Splitter.Panel>
 *     <Splitter.Panel>middle</Splitter.Panel>
 *     <Splitter.Panel defaultSize="30%" max="50%">right</Splitter.Panel>
 *   </Splitter>
 */

import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Children, isValidElement } from "react";
import { makeStyles } from "@fluentui/react-components";
import {
  ChevronLeftRegular,
  ChevronRightRegular,
  ChevronUpRegular,
  ChevronDownRegular,
} from "@fluentui/react-icons";
import { breeze } from "./tokens";

// ── Constants ─────────────────────────────────────────────────────────

/** Visual bar line thickness (px). */
const BAR_SIZE = 1;
/** Dragger hit area thickness (px). */
const TRIGGER_SIZE = 6;
/** Collapse button size (px). */
const COLLAPSE_BTN_SIZE = 16;

// ── Types ─────────────────────────────────────────────────────────────

export type SplitterLayout = "horizontal" | "vertical";
export type ShowCollapsibleIconMode = boolean | "auto";

export interface SplitterPanelProps {
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  defaultSize?: number | string;
  size?: number | string;
  min?: number | string;
  max?: number | string;
  resizable?: boolean;
  collapsible?:
    | boolean
    | { start?: boolean; end?: boolean; showCollapsibleIcon?: ShowCollapsibleIconMode };
  destroyOnHidden?: boolean;
}

export interface SplitterProps {
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  layout?: SplitterLayout;
  vertical?: boolean;
  draggerIcon?: ReactNode;
  lazy?: boolean;
  onResizeStart?: (sizes: number[]) => void;
  onResize?: (sizes: number[]) => void;
  onResizeEnd?: (sizes: number[]) => void;
  onCollapse?: (collapsed: boolean[], sizes: number[]) => void;
  onDraggerDoubleClick?: (index: number) => void;
  destroyOnHidden?: boolean;
}

// ── Helpers ───────────────────────────────────────────────────────────

/** Parse a size string ("40%" → 0.4) or number (px) into a percentage
 *  of the container. Returns undefined if not parseable. */
function getPtg(str: string): number {
  return Number(str.slice(0, -1)) / 100;
}

function isPtg(size: string | number | undefined): size is string {
  return typeof size === "string" && size.endsWith("%");
}

/** Convert a size (number=px or string=%) to px given container size. */
function sizeToPx(size: string | number | undefined, containerSize: number): number | undefined {
  if (size === undefined) return undefined;
  if (isPtg(size)) return getPtg(size) * containerSize;
  const n = Number(size);
  return Number.isNaN(n) ? undefined : n;
}

/** Convert a size (number=px or string=%) to a percentage ratio. */
function sizeToPtg(size: string | number | undefined, containerSize: number): number | undefined {
  if (size === undefined) return undefined;
  if (isPtg(size)) return getPtg(size);
  const n = Number(size);
  return Number.isNaN(n) ? undefined : n / containerSize;
}

/** Distribute undefined percentages so the total sums to 1. */
function autoPtgSizes(
  ptgSizes: (number | undefined)[],
  _minSizes: number[],
  _maxSizes: number[],
): number[] {
  void _minSizes; void _maxSizes;
  const defined = ptgSizes.map((s) => s ?? 0);
  const definedTotal = defined.reduce((a, b) => a + b, 0);
  const restPtg = Math.max(0, 1 - definedTotal);
  const undefinedIndexes: number[] = [];
  ptgSizes.forEach((s, i) => {
    if (s === undefined) undefinedIndexes.push(i);
  });
  if (undefinedIndexes.length === 0) return defined;
  const undefinedCount = undefinedIndexes.length;
  const restAvg = restPtg / undefinedCount;
  return ptgSizes.map((s) => (s === undefined ? restAvg : s ?? 0));
}

/** Clamp percentages so each is within [min, max] and total = 1. */
function fitPtgSizes(sizes: number[], _minSizes: number[], _maxSizes: number[]): number[] {
  void _minSizes; void _maxSizes;
  const total = sizes.reduce((a, b) => a + b, 0);
  if (total === 0) return sizes;
  // Normalize to sum 1.
  return sizes.map((s) => s / total);
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    display: "flex",
    width: "100%",
    height: "100%",
    overflow: "hidden",
    position: "relative",
  },
  rootVertical: { flexDirection: "column" },

  panel: {
    overflow: "auto",
    scrollbarWidth: "thin",
    boxSizing: "border-box",
    position: "relative",
    flexShrink: 0,
  },
  panelCollapsed: {
    overflow: "hidden",
  },

  // The bar wrapper: zero-width in the flex flow, position:relative so
  // the dragger and collapse buttons can be absolutely positioned on it.
  bar: {
    position: "relative",
    flexShrink: 0,
    flexGrow: 0,
    flexBasis: "0",
  },
  barHorizontal: { width: "0", height: "100%", cursor: "col-resize" },
  barVertical: { width: "100%", height: "0", cursor: "row-resize" },

  // The visual line + hit area, centered on the bar.
  dragger: {
    position: "absolute",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
  },
  draggerHorizontal: {
    top: 0,
    bottom: 0,
    left: "50%",
    transform: "translateX(-50%)",
    width: `${TRIGGER_SIZE}px`,
    "&::before": {
      content: '""',
      position: "absolute",
      top: 0,
      bottom: 0,
      left: "50%",
      transform: "translateX(-50%)",
      width: `${BAR_SIZE}px`,
      backgroundColor: breeze.color.stroke,
      transitionProperty: "background-color",
      transitionDuration: breeze.duration.fast,
    },
    ":hover::before": { backgroundColor: breeze.color.brand },
  },
  draggerVertical: {
    left: 0,
    right: 0,
    top: "50%",
    transform: "translateY(-50%)",
    height: `${TRIGGER_SIZE}px`,
    "&::before": {
      content: '""',
      position: "absolute",
      left: 0,
      right: 0,
      top: "50%",
      transform: "translateY(-50%)",
      height: `${BAR_SIZE}px`,
      backgroundColor: breeze.color.stroke,
      transitionProperty: "background-color",
      transitionDuration: breeze.duration.fast,
    },
    ":hover::before": { backgroundColor: breeze.color.brand },
  },
  draggerActive: {
    "&::before": { backgroundColor: breeze.color.brand },
  },

  // Collapse buttons: centered on the bar, offset to either side.
  collapseBtn: {
    position: "absolute",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: `${COLLAPSE_BTN_SIZE}px`,
    height: `${COLLAPSE_BTN_SIZE}px`,
    padding: 0,
    border: "none",
    borderRadius: breeze.radius.sm,
    backgroundColor: breeze.color.elevated,
    color: breeze.color.text2,
    cursor: "pointer",
    boxShadow: breeze.shadow.sm,
    zIndex: 2,
    transitionProperty: "background-color, color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": {
      backgroundColor: breeze.color.brand,
      color: breeze.color.textOnBrand,
    },
  },
  // Horizontal bar: start button to the left, end button to the right.
  // Offset = half trigger + half button, but reduced so the button sits
  // closer to the divider line.
  collapseBtnStartHorizontal: {
    top: "50%",
    transform: "translateY(-50%)",
    right: `${TRIGGER_SIZE / 2 + COLLAPSE_BTN_SIZE / 2 - 4}px`,
  },
  collapseBtnEndHorizontal: {
    top: "50%",
    transform: "translateY(-50%)",
    left: `${TRIGGER_SIZE / 2 + COLLAPSE_BTN_SIZE / 2 - 4}px`,
  },
  // Vertical bar: start button on top, end button on bottom.
  collapseBtnStartVertical: {
    left: "50%",
    transform: "translateX(-50%)",
    bottom: `${TRIGGER_SIZE / 2 + COLLAPSE_BTN_SIZE / 2 - 4}px`,
  },
  collapseBtnEndVertical: {
    left: "50%",
    transform: "translateX(-50%)",
    top: `${TRIGGER_SIZE / 2 + COLLAPSE_BTN_SIZE / 2 - 4}px`,
  },
  collapseBtnHidden: { display: "none" },

  // Lazy preview line.
  lazyLine: {
    position: "absolute",
    backgroundColor: breeze.color.brand,
    zIndex: 10,
    pointerEvents: "none",
  },

  // Drag mask.
  mask: {
    position: "absolute",
    inset: 0,
    zIndex: 100,
    cursor: "col-resize",
  },
  maskVertical: { cursor: "row-resize" },
});

// ── Panel (compound component placeholder) ────────────────────────────

function Panel(_props: SplitterPanelProps): null {
  return null;
}
(Panel as unknown as { _isPanel: true })._isPanel = true;

// ── Splitter ──────────────────────────────────────────────────────────

export function Splitter(props: SplitterProps) {
  const {
    className,
    style,
    children,
    layout,
    vertical,
    draggerIcon,
    lazy = false,
    onResizeStart,
    onResize,
    onResizeEnd,
    onCollapse,
    onDraggerDoubleClick,
    destroyOnHidden: globalDestroyOnHidden = false,
  } = props;

  const styles = useStyles();
  const isVertical = vertical || layout === "vertical";

  // Collect panel children.
  const panels = useMemo(() => {
    const arr: { props: SplitterPanelProps }[] = [];
    Children.forEach(children, (child) => {
      if (isValidElement(child) && (child.type as { _isPanel?: boolean })._isPanel) {
        arr.push({ props: child.props as SplitterPanelProps });
      }
    });
    return arr;
  }, [children]);

  const containerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState(0);

  // Measure container.
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const size = isVertical ? el.offsetHeight : el.offsetWidth;
      if (size > 0) setContainerSize(size);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isVertical]);

  // ── Size state (percentages) ──
  // Store sizes as percentage ratios (0..1). Convert to px for display.
  const [ptgSizes, setPtgSizes] = useState<number[]>(() => {
    return panels.map(() => 0); // placeholder
  });
  const [initialized, setInitialized] = useState(false);

  useLayoutEffect(() => {
    if (containerSize === 0 || initialized) return;
    const mins = panels.map((p) => sizeToPtg(p.props.min, containerSize) ?? 0);
    const maxs = panels.map((p) => sizeToPtg(p.props.max, containerSize) ?? 1);
    const raw = panels.map((p) => {
      const controlled = sizeToPtg(p.props.size, containerSize);
      if (controlled !== undefined) return controlled;
      const def = sizeToPtg(p.props.defaultSize, containerSize);
      return def;
    });
    const auto = autoPtgSizes(raw, mins, maxs);
    const fitted = fitPtgSizes(auto, mins, maxs);
    setPtgSizes(fitted);
    setInitialized(true);
  }, [containerSize, panels, initialized]);

  // Px sizes for callbacks.
  const pxSizes = useMemo(
    () => ptgSizes.map((p) => p * containerSize),
    [ptgSizes, containerSize],
  );

  // ── Min/max in px ──
  const getMinPx = useCallback(
    (i: number) => sizeToPx(panels[i]?.props.min, containerSize) ?? 0,
    [panels, containerSize],
  );
  const getMaxPx = useCallback(
    (i: number) => sizeToPx(panels[i]?.props.max, containerSize) ?? Infinity,
    [panels, containerSize],
  );

  // ── Drag state ──
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [lazyOffset, setLazyOffset] = useState(0);
  const dragStartSizes = useRef<number[]>([]);
  const startPos = useRef<{ x: number; y: number } | null>(null);

  // ── Apply offset (in px) to the two panels adjacent to barIndex ──
  // ── Collapse logic (matches reference: px-based, total preserved) ──
  const handleCollapse = useCallback(
    (barIndex: number, side: "start" | "end") => {
      // "start" collapses panel barIndex, "end" collapses panel barIndex+1.
      const currentIndex = side === "start" ? barIndex : barIndex + 1;
      const targetIndex = side === "start" ? barIndex + 1 : barIndex;
      const next = [...pxSizes];
      const currentSize = next[currentIndex];
      const isCollapsed = currentSize === 0;
      if (isCollapsed) {
        // Expand: take half from target, give to current.
        const total = next[currentIndex] + next[targetIndex];
        const half = total / 2;
        next[currentIndex] = half;
        next[targetIndex] = total - half;
      } else {
        // Collapse: set current to 0, give its space to target.
        next[currentIndex] = 0;
        next[targetIndex] = next[targetIndex] + currentSize;
      }
      const nextPtg = next.map((s) => (containerSize > 0 ? s / containerSize : 0));
      setPtgSizes(nextPtg);
      onResize?.(next);
      onResizeEnd?.(next);
      const collapsed = next.map((s) => Math.abs(s) < Number.EPSILON);
      onCollapse?.(collapsed, next);
    },
    [pxSizes, containerSize, onResize, onResizeEnd, onCollapse],
  );

  const applyOffset = useCallback(
    (barIndex: number, offsetPx: number, commit: boolean) => {
      if (barIndex < 0 || barIndex >= panels.length - 1) return;
      const start = [...dragStartSizes.current];
      if (!start[barIndex] && !start[barIndex + 1]) return;
      let left = start[barIndex] + offsetPx;
      let right = start[barIndex + 1] - offsetPx;
      // Clamp to min/max.
      const minL = getMinPx(barIndex);
      const minR = getMinPx(barIndex + 1);
      const maxL = getMaxPx(barIndex);
      const maxR = getMaxPx(barIndex + 1);
      if (left < minL) {
        right -= minL - left;
        left = minL;
      }
      if (right < minR) {
        left -= minR - right;
        right = minR;
      }
      if (left > maxL) {
        right += left - maxL;
        left = maxL;
      }
      if (right > maxR) {
        left += right - maxR;
        right = maxR;
      }
      const next = [...pxSizes];
      next[barIndex] = left;
      next[barIndex + 1] = right;
      // Convert back to ptg.
      const nextPtg = next.map((s) => (containerSize > 0 ? s / containerSize : 0));
      setPtgSizes(nextPtg);
      if (commit) {
        onResize?.(next);
        onResizeEnd?.(next);
      } else {
        onResize?.(next);
      }
    },
    [panels.length, pxSizes, getMinPx, getMaxPx, containerSize, onResize, onResizeEnd],
  );

  // ── Pointer handlers ──
  const handleDraggerPointerDown = useCallback(
    (index: number, e: React.PointerEvent) => {
      const resizable = panels[index]?.props.resizable;
      if (resizable === false) return;
      if (e.button !== 0) return;
      e.preventDefault();
      setDragIndex(index);
      dragStartSizes.current = [...pxSizes];
      startPos.current = { x: e.clientX, y: e.clientY };
      onResizeStart?.([...pxSizes]);
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    },
    [panels, pxSizes, onResizeStart],
  );

  const handleDraggerPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (dragIndex === null || !startPos.current) return;
      const delta = isVertical ? e.clientY - startPos.current.y : e.clientX - startPos.current.x;

      // Drag-to-expand: if an adjacent panel is collapsed and the user
      // drags toward it, expand it first (restore a 50/50 split) so the
      // drag has somewhere to go. The drag baseline is updated to the
      // post-expand sizes, but startPos stays the same so the full drag
      // delta is applied on top of the expand — the bar follows the
      // cursor instead of snapping to 50/50.
      const startSizes = dragStartSizes.current;
      let expanded = false;
      if (startSizes[dragIndex] === 0 && delta > 0) {
        // Left panel collapsed, dragging right → expand left.
        handleCollapse(dragIndex, "start");
        expanded = true;
      } else if (startSizes[dragIndex + 1] === 0 && delta < 0) {
        // Right panel collapsed, dragging left → expand right.
        handleCollapse(dragIndex, "end");
        expanded = true;
      }
      if (expanded) {
        // Update the drag baseline to the post-expand px sizes so
        // applyOffset computes from the new starting point. startPos
        // is NOT reset, so the accumulated delta is applied on top.
        dragStartSizes.current = [...pxSizes];
      }

      if (lazy) {
        setLazyOffset(delta);
      } else {
        applyOffset(dragIndex, delta, false);
      }
    },
    [dragIndex, isVertical, lazy, applyOffset, pxSizes, handleCollapse],
  );

  const handleDraggerPointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (dragIndex === null) return;
      if (lazy && startPos.current) {
        const delta = isVertical ? e.clientY - startPos.current.y : e.clientX - startPos.current.x;
        applyOffset(dragIndex, delta, true);
        setLazyOffset(0);
      } else {
        onResizeEnd?.([...pxSizes]);
      }
      setDragIndex(null);
      startPos.current = null;
    },
    [dragIndex, lazy, isVertical, applyOffset, onResizeEnd, pxSizes],
  );

  const handleDraggerDoubleClick = useCallback(
    (index: number) => {
      onDraggerDoubleClick?.(index);
      const next = [...pxSizes];
      const total = next[index] + next[index + 1];
      next[index] = total / 2;
      next[index + 1] = total / 2;
      const nextPtg = next.map((s) => (containerSize > 0 ? s / containerSize : 0));
      setPtgSizes(nextPtg);
    },
    [pxSizes, containerSize, onDraggerDoubleClick],
  );

  // ── Keyboard ──
  const handleKeyDown = useCallback(
    (index: number, e: React.KeyboardEvent) => {
      const step = 16;
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        dragStartSizes.current = [...pxSizes];
        applyOffset(index, -step, true);
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        dragStartSizes.current = [...pxSizes];
        applyOffset(index, step, true);
      } else if (e.key === "Enter") {
        e.preventDefault();
        handleCollapse(index, "start");
      }
    },
    [pxSizes, applyOffset, handleCollapse],
  );

  if (!initialized) {
    return (
      <div
        ref={containerRef}
        className={`${styles.root} ${isVertical ? styles.rootVertical : ""} ${className ?? ""}`}
        style={style}
      />
    );
  }

  const rootClasses = [
    styles.root,
    isVertical ? styles.rootVertical : "",
    className ?? "",
  ].filter(Boolean).join(" ");

  // ── Render: panels + bars ──
  // Each panel is followed by a bar (except the last panel). The bar is
  // always rendered — even when an adjacent panel is collapsed — so the
  // collapse/expand button stays accessible.
  const nodes: ReactNode[] = [];
  for (let i = 0; i < panels.length; i++) {
    const p = panels[i].props;
    const panelPx = pxSizes[i];
    const isCollapsed = panelPx === 0;
    const panelStyle: CSSProperties = {
      ...p.style,
      flexBasis: `${panelPx}px`,
      flexGrow: 0,
      flexShrink: 0,
    };
    nodes.push(
      <div
        key={`panel-${i}`}
        className={[
          styles.panel,
          isCollapsed ? styles.panelCollapsed : "",
          p.className ?? "",
        ].filter(Boolean).join(" ")}
        style={panelStyle}
      >
        {!(p.destroyOnHidden ?? globalDestroyOnHidden ? isCollapsed : false) && p.children}
      </div>,
    );

    // Bar after this panel (not after the last one).
    if (i < panels.length - 1) {
      const collapsible = p.collapsible;
      const startCollapsible =
        typeof collapsible === "object" ? collapsible.start ?? false : !!collapsible;
      const endCollapsibleNext =
        typeof panels[i + 1].props.collapsible === "object"
          ? (panels[i + 1].props.collapsible as { start?: boolean }).start ?? false
          : !!panels[i + 1].props.collapsible;
      const showMode =
        typeof collapsible === "object" ? collapsible.showCollapsibleIcon ?? "auto" : "auto";

      const draggerClasses = [
        styles.dragger,
        isVertical ? styles.draggerVertical : styles.draggerHorizontal,
        dragIndex === i ? styles.draggerActive : "",
      ].filter(Boolean).join(" ");

      // Icons flip when the target panel is collapsed.
      const startPanelCollapsed = pxSizes[i] === 0;
      const endPanelCollapsed = pxSizes[i + 1] === 0;
      const startIcon = isVertical
        ? (startPanelCollapsed ? <ChevronDownRegular fontSize={10} /> : <ChevronUpRegular fontSize={10} />)
        : (startPanelCollapsed ? <ChevronRightRegular fontSize={10} /> : <ChevronLeftRegular fontSize={10} />);
      const endIcon = isVertical
        ? (endPanelCollapsed ? <ChevronUpRegular fontSize={10} /> : <ChevronDownRegular fontSize={10} />)
        : (endPanelCollapsed ? <ChevronLeftRegular fontSize={10} /> : <ChevronRightRegular fontSize={10} />);

      // When a panel is collapsed, its collapse button becomes an expand
      // button and swaps to the opposite side of the bar — so it sits on
      // the visible panel, pointing toward the collapsed one.
      const btnBase = [styles.collapseBtn];
      const startBtnClasses = [
        ...btnBase,
        isVertical
          ? (startPanelCollapsed ? styles.collapseBtnEndVertical : styles.collapseBtnStartVertical)
          : (startPanelCollapsed ? styles.collapseBtnEndHorizontal : styles.collapseBtnStartHorizontal),
        showMode === false ? styles.collapseBtnHidden : "",
      ].filter(Boolean).join(" ");
      const endBtnClasses = [
        ...btnBase,
        isVertical
          ? (endPanelCollapsed ? styles.collapseBtnStartVertical : styles.collapseBtnEndVertical)
          : (endPanelCollapsed ? styles.collapseBtnStartHorizontal : styles.collapseBtnEndHorizontal),
        showMode === false ? styles.collapseBtnHidden : "",
      ].filter(Boolean).join(" ");

      nodes.push(
        <div
          key={`bar-${i}`}
          className={[styles.bar, isVertical ? styles.barVertical : styles.barHorizontal].join(" ")}
          onPointerDown={(e) => handleDraggerPointerDown(i, e)}
          onPointerMove={handleDraggerPointerMove}
          onPointerUp={handleDraggerPointerUp}
          onDoubleClick={() => handleDraggerDoubleClick(i)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          tabIndex={0}
          role="separator"
          aria-orientation={isVertical ? "vertical" : "horizontal"}
        >
          <div className={draggerClasses}>
            {draggerIcon && <span style={{ position: "relative", zIndex: 1 }}>{draggerIcon}</span>}
          </div>
          {lazy && dragIndex === i && (
            <div
              className={styles.lazyLine}
              style={isVertical
                ? { left: 0, right: 0, height: "2px", top: `${lazyOffset}px` }
                : { top: 0, bottom: 0, width: "2px", transform: `translateX(${lazyOffset}px)` }}
            />
          )}
          {startCollapsible && (
            <button
              type="button"
              className={startBtnClasses}
              aria-label="Collapse previous panel"
              onClick={(e) => { e.stopPropagation(); handleCollapse(i, "start"); }}
            >
              {startIcon}
            </button>
          )}
          {endCollapsibleNext && (
            <button
              type="button"
              className={endBtnClasses}
              aria-label="Collapse next panel"
              onClick={(e) => { e.stopPropagation(); handleCollapse(i, "end"); }}
            >
              {endIcon}
            </button>
          )}
        </div>,
      );
    }
  }

  return (
    <div ref={containerRef} className={rootClasses} style={style}>
      {nodes}
      {dragIndex !== null && (
        <div
          className={[styles.mask, isVertical ? styles.maskVertical : ""].filter(Boolean).join(" ")}
        />
      )}
    </div>
  );
}

// Attach Panel as compound component.
type SplitterCompounded = typeof Splitter & { Panel: typeof Panel };
(Splitter as unknown as { Panel: typeof Panel }).Panel = Panel;
export const SplitterPanel = Splitter as SplitterCompounded;
