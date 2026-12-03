/**
 * BreezeTabs — tab list with sliding indicator, card mode and editable
 * cards.
 *
 * API (aligned with the common Tabs pattern):
 *   <Tabs
 *     items={[
 *       { key: "info", label: "Info", icon: <Icon/>, children: <Content/> },
 *       { key: "mods", label: "Mods", children: <Content/> },
 *     ]}
 *     activeKey="info"
 *     onChange={setKey}
 *   />
 *
 * Features:
 *   - items: array of { key, label, icon, disabled, children, closable }
 *   - activeKey / defaultActiveKey (controlled / uncontrolled)
 *   - type: "line" (default) | "card" | "editable-card"
 *   - tabPlacement: "top" (default) | "bottom" | "left" | "right"
 *   - size: "sm" | "md" (default) | "lg"
 *   - centered: center the tab strip
 *   - indicator: { size?, align? } for the line indicator
 *   - addIcon / removeIcon / onEdit (editable-card)
 *   - hideAdd: hide the add button on editable-card
 *   - animated: boolean (default true) — slide the indicator
 *   - destroyOnHidden: unmount inactive tab content
 *   - more: { icon?, ... } overflow dropdown (when tabs overflow)
 *   - Keyboard: Arrow keys, Home/End
 *   - Sliding indicator via CSS transform animation
 *   - Custom overlay scrollbar (same as Segmented)
 *
 * Backward compat: the old `options`/`value`/`onChange`/`orientation`
 * API still works — it's mapped to items/activeKey internally.
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { AddRegular, DismissRegular, MoreHorizontalRegular } from "./icons";
import { breeze } from "./tokens";
import { Dropdown } from "./Dropdown";
import type { MenuItem } from "./Menu";

// ── Types ────────────────────────────────────────────────────────────

export interface TabItem {
  key: string;
  label: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  closable?: boolean;
  children?: ReactNode;
}

export type TabsType = "line" | "card" | "editable-card";
export type TabPlacement = "top" | "bottom" | "left" | "right";
export type TabsSize = "sm" | "md" | "lg";

export interface TabsIndicator {
  /** Indicator thickness in px. */
  size?: number;
  /** Indicator alignment: "start" | "center" (default) | "end". */
  align?: "start" | "center" | "end";
}

export interface TabsMore {
  icon?: ReactNode;
}

// Backward-compat: old TabOption
export interface TabOption {
  value: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  /** New API: items with key/label/icon/children. */
  items?: TabItem[];
  /** New API: controlled active key. */
  activeKey?: string;
  /** New API: uncontrolled initial active key. */
  defaultActiveKey?: string;
  /** New API: fired when the active tab changes. */
  onChange?: (key: string) => void;

  /** Tab style. Default "line". */
  type?: TabsType;
  /** Tab bar placement. Default "top". */
  tabPlacement?: TabPlacement;
  /** Size preset. Default "md". */
  size?: TabsSize;
  /** Center the tab strip. */
  centered?: boolean;
  /** Indicator config (line type only). */
  indicator?: TabsIndicator;
  /** Add button icon (editable-card). */
  addIcon?: ReactNode;
  /** Remove button icon (editable-card). */
  removeIcon?: ReactNode;
  /** Hide the add button on editable-card. */
  hideAdd?: boolean;
  /** Fired on add/remove (editable-card). */
  onEdit?: (action: "add" | "remove", key: string) => void;
  /** Animate the indicator. Default true. */
  animated?: boolean;
  /** Unmount inactive tab content. Default false. */
  destroyOnHidden?: boolean;
  /** Overflow "more" dropdown config. */
  more?: TabsMore;
  className?: string;
  style?: CSSProperties;

  // ── Backward compat (old API) ──
  options?: TabOption[];
  value?: string;
  orientation?: "horizontal" | "vertical";
}

// ── Styles ───────────────────────────────────────────────────────────

const useStyles = makeStyles({
  wrapper: {
    position: "relative",
    display: "flex",
    minWidth: 0,
    minHeight: 0,
  },
  wrapperHorizontal: { width: "100%", flexDirection: "column" },
  wrapperVertical: { height: "100%", flexDirection: "row" },

  // The scrollable strip.
  strip: {
    position: "relative",
    display: "flex",
    scrollbarWidth: "none",
    "::-webkit-scrollbar": { display: "none" },
  },
  stripHorizontal: {
    flexDirection: "row",
    columnGap: "4px",
    overflowX: "auto",
    overflowY: "hidden",
    paddingBottom: "3px",
  },
  stripVertical: {
    flexDirection: "column",
    rowGap: "2px",
    overflowX: "hidden",
    overflowY: "auto",
    paddingRight: "4px",
  },
  // Right placement: indicator sits on the strip's left edge (facing the
  // content on the left), so padding moves to the left side.
  stripVerticalRight: {
    flexDirection: "column",
    rowGap: "2px",
    overflowX: "hidden",
    overflowY: "auto",
    paddingLeft: "4px",
    paddingRight: "0",
  },
  // Bottom placement: indicator sits on the strip's top edge (facing the
  // content above), so padding moves to the top.
  stripHorizontalBottom: {
    flexDirection: "row",
    columnGap: "4px",
    overflowX: "auto",
    overflowY: "hidden",
    paddingTop: "3px",
    paddingBottom: "0",
  },
  stripCentered: { justifyContent: "center" },

  // ── Tab button ──
  tab: {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "flex-start",
    flexShrink: 0,
    backgroundColor: "transparent",
    border: "none",
    borderRadius: breeze.radius.sm,
    cursor: "pointer",
    userSelect: "none",
    whiteSpace: "nowrap",
    fontFamily: breeze.font.family,
    color: breeze.color.text2,
    fontWeight: breeze.weight.normal,
    transitionProperty: "color, background-color, font-weight, border-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": {
      color: breeze.color.text,
      backgroundColor: breeze.color.cardHover,
    },
    ":focus-visible": {
      outline: `2px solid ${breeze.color.brand}`,
      outlineOffset: "-2px",
    },
  },
  tabActive: {
    color: breeze.color.text,
    fontWeight: breeze.weight.semibold,
    ":hover": {
      color: breeze.color.text,
      backgroundColor: breeze.color.cardHover,
    },
  },
  tabDisabled: {
    cursor: "not-allowed",
    opacity: "0.4",
    ":hover": {
      color: breeze.color.text2,
      backgroundColor: "transparent",
    },
  },

  // ── Card type ──
  // Card tabs use a border that appears/disappears on activation. The
  // base tab transition includes border-color, which would animate the
  // border on switch and cause a flash (none → solid can't transition
  // smoothly). Override transitionProperty here to exclude border-color.
  tabCard: {
    borderRadius: `${breeze.radius.md} ${breeze.radius.md} 0 0`,
    border: `1px solid ${breeze.color.stroke}`,
    borderBottom: "none",
    backgroundColor: breeze.color.surface2,
    transitionProperty: "color, background-color, font-weight",
    ":hover": {
      backgroundColor: breeze.color.cardHover,
    },
  },
  tabCardActive: {
    // A plain `surface` fill is identical to the panel behind it, which made
    // the selected tab look like part of the background. A brand tint keeps
    // it clearly picked out in both themes. `&&` raises specificity so the
    // tint also beats `tabActive` / `tabCard` (incl. their hover rules).
    "&&": {
      backgroundColor: breeze.color.brandSoft,
      borderBottom: `1px solid ${breeze.color.brandSoft}`,
      color: breeze.color.brand,
    },
    // Negative margin bottom to overlap the content border below.
    marginBottom: "-1px",
    zIndex: 1,
    ":hover": {
      "&&": {
        backgroundColor: breeze.color.brandSoft,
        color: breeze.color.brand,
      },
    },
  },

  // ── Sizes ──
  smHorizontal: { height: "32px", paddingInline: "10px", columnGap: "6px", fontSize: breeze.text.xs },
  mdHorizontal: { height: "36px", paddingInline: "14px", columnGap: "6px", fontSize: breeze.text.sm },
  lgHorizontal: { height: "44px", paddingInline: "18px", columnGap: "8px", fontSize: breeze.text.base },
  smVertical: { height: "32px", paddingInline: "12px", columnGap: "6px", fontSize: breeze.text.xs },
  mdVertical: { height: "36px", paddingInline: "12px", columnGap: "6px", fontSize: breeze.text.sm },
  lgVertical: { height: "44px", paddingInline: "14px", columnGap: "8px", fontSize: breeze.text.base },

  label: {
    display: "inline-flex",
    alignItems: "center",
    columnGap: "6px",
    pointerEvents: "none",
    position: "relative",
    zIndex: 1,
  },

  // ── Indicator (line type) ──
  // Position is driven by inline width/height + transform (measured from
  // the active tab's rect), replacing framer-motion layoutId animation.
  indicatorHorizontal: {
    position: "absolute",
    bottom: "3px",
    height: "3px",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.brand,
    zIndex: 1,
    transitionProperty: "transform, width",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
    willChange: "transform, width",
  },
  indicatorVertical: {
    position: "absolute",
    left: "0",
    width: "3px",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.brand,
    zIndex: 2,
    transitionProperty: "transform, height",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
    willChange: "transform, height",
  },
  // Right placement: indicator on the strip's right edge.
  indicatorVerticalRight: {
    position: "absolute",
    right: "0",
    width: "3px",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.brand,
    zIndex: 2,
    transitionProperty: "transform, height",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
    willChange: "transform, height",
  },
  // Bottom placement: indicator on the strip's top edge.
  indicatorHorizontalBottom: {
    position: "absolute",
    top: "3px",
    height: "3px",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.brand,
    zIndex: 1,
    transitionProperty: "transform, width",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
    willChange: "transform, width",
  },

  // ── Close button (editable-card) ──
  closeBtn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "16px",
    height: "16px",
    marginLeft: "4px",
    padding: "0",
    border: "none",
    borderRadius: breeze.radius.sm,
    backgroundColor: "transparent",
    color: breeze.color.text3,
    cursor: "pointer",
    pointerEvents: "auto",
    ":hover": {
      backgroundColor: breeze.color.cardHover,
      color: breeze.color.text,
    },
  },

  // ── Add button (editable-card) ──
  addBtn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    height: "32px",
    width: "32px",
    padding: "0",
    border: "none",
    borderRadius: breeze.radius.sm,
    backgroundColor: "transparent",
    color: breeze.color.text2,
    cursor: "pointer",
    ":hover": {
      backgroundColor: breeze.color.cardHover,
      color: breeze.color.text,
    },
  },

  // ── Content area ──
  content: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    overflow: "auto",
  },
  contentHorizontal: { borderTop: `1px solid ${breeze.color.stroke}` },
  contentVertical: { borderLeft: `1px solid ${breeze.color.stroke}` },
  // Bottom placement: content is above the strip, border on the bottom.
  contentHorizontalBottom: { borderBottom: `1px solid ${breeze.color.stroke}` },
  // Right placement: content is left of the strip, border on the right.
  contentVerticalRight: { borderRight: `1px solid ${breeze.color.stroke}` },

  // ── Custom overlay scrollbar ──
  scrollTrackHorizontal: {
    position: "absolute", bottom: "0", left: "0", right: "0", height: "6px",
    pointerEvents: "none", display: "flex", alignItems: "flex-end",
  },
  scrollTrackVertical: {
    position: "absolute", top: "0", right: "0", bottom: "0", width: "6px",
    pointerEvents: "none", display: "flex", justifyContent: "flex-end",
  },
  scrollThumb: {
    position: "absolute", borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.stroke, pointerEvents: "auto", cursor: "pointer",
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": { backgroundColor: breeze.color.strokeStrong },
  },
  scrollThumbHorizontal: { bottom: "0", height: "2px" },
  scrollThumbVertical: { right: "0", width: "2px" },
  scrollThumbActiveHorizontal: { height: "6px", backgroundColor: breeze.color.strokeStrong },
  scrollThumbActiveVertical: { width: "6px", backgroundColor: breeze.color.strokeStrong },
});

// ── Component ────────────────────────────────────────────────────────

export function Tabs(props: TabsProps) {
  const {
    items: itemsProp,
    activeKey: activeKeyProp,
    defaultActiveKey,
    onChange,
    type = "line",
    tabPlacement = "top",
    size = "md",
    centered = false,
    indicator,
    addIcon,
    removeIcon,
    hideAdd = false,
    onEdit,
    animated = true,
    destroyOnHidden = false,
    more,
    className,
    style,
    // backward compat
    options,
    value,
    orientation,
  } = props;

  const styles = useStyles();

  // ── Normalize items from new API or old options ──
  const items: TabItem[] = itemsProp ?? (options ?? []).map((o) => ({
    key: o.value,
    label: o.label,
    icon: o.icon,
    disabled: o.disabled,
  }));

  // ── Orientation from tabPlacement or backward-compat orientation ──
  const isVertical = tabPlacement === "left" || tabPlacement === "right" || orientation === "vertical";
  const isBottom = tabPlacement === "bottom";
  const isRight = tabPlacement === "right";

  // ── Active key (controlled / uncontrolled) ──
  // Backward compat: old API uses `value` instead of `activeKey`.
  const controlledKey = activeKeyProp ?? value;
  const [internalKey, setInternalKey] = useState<string>(
    controlledKey ?? defaultActiveKey ?? items[0]?.key ?? "",
  );
  const activeKey = controlledKey ?? internalKey;

  const setActive = useCallback((key: string) => {
    if (activeKeyProp === undefined) setInternalKey(key);
    onChange?.(key);
  }, [activeKeyProp, onChange]);

  const stripRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Map<string, HTMLElement>>(new Map());

  // ── Indicator position (replaces framer-motion layoutId) ──
  // Measure the active tab's rect and slide the indicator to it.
  const [indicatorPos, setIndicatorPos] = useState<{
    size: number;   // width (horizontal) or height (vertical)
    offset: number; // x (horizontal) or y (vertical)
  } | null>(null);

  const measureIndicator = useCallback(() => {
    const strip = stripRef.current;
    const tab = activeKey ? tabRefs.current.get(activeKey) : undefined;
    if (!strip || !tab) { setIndicatorPos(null); return; }
    const stripRect = strip.getBoundingClientRect();
    const tabRect = tab.getBoundingClientRect();
    if (isVertical) {
      setIndicatorPos({
        size: tabRect.height - 16, // minus 8px top + 8px bottom padding
        offset: tabRect.top - stripRect.top + strip.scrollTop + 8,
      });
    } else {
      setIndicatorPos({
        size: tabRect.width - 16, // minus 8px left + 8px right padding
        offset: tabRect.left - stripRect.left + strip.scrollLeft + 8,
      });
    }
  }, [activeKey, isVertical]);

  useEffect(() => {
    measureIndicator();
    const ro = new ResizeObserver(() => measureIndicator());
    if (stripRef.current) ro.observe(stripRef.current);
    return () => ro.disconnect();
  }, [measureIndicator]);

  // ── Scrollbar state ──
  const [thumbLen, setThumbLen] = useState(0);
  const [thumbPos, setThumbPos] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<{ mouse: number; scroll: number } | null>(null);

  const updateThumb = useCallback(() => {
    const el = stripRef.current;
    if (!el) return;
    if (isVertical) {
      const { scrollHeight, clientHeight, scrollTop } = el;
      if (scrollHeight <= clientHeight) { setThumbLen(0); return; }
      const trackLen = clientHeight;
      const ratio = trackLen / scrollHeight;
      const len = Math.max(ratio * trackLen, 24);
      const maxScroll = scrollHeight - clientHeight;
      const pos = maxScroll > 0 ? (scrollTop / maxScroll) * (trackLen - len) : 0;
      setThumbLen(len); setThumbPos(pos);
    } else {
      const { scrollWidth, clientWidth, scrollLeft } = el;
      if (scrollWidth <= clientWidth) { setThumbLen(0); return; }
      const trackLen = clientWidth;
      const ratio = trackLen / scrollWidth;
      const len = Math.max(ratio * trackLen, 24);
      const maxScroll = scrollWidth - clientWidth;
      const pos = maxScroll > 0 ? (scrollLeft / maxScroll) * (trackLen - len) : 0;
      setThumbLen(len); setThumbPos(pos);
    }
  }, [isVertical]);

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    updateThumb();
    const onScroll = () => updateThumb();
    el.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(() => updateThumb());
    ro.observe(el);
    return () => { el.removeEventListener("scroll", onScroll); ro.disconnect(); };
  }, [updateThumb, items]);

  // ── Keep active tab in view ──
  useEffect(() => {
    const el = stripRef.current;
    const tab = tabRefs.current.get(activeKey);
    if (!el || !tab) return;
    const tabRect = tab.getBoundingClientRect();
    const stripRect = el.getBoundingClientRect();
    if (isVertical) {
      if (tabRect.top < stripRect.top) el.scrollTop -= stripRect.top - tabRect.top + 4;
      else if (tabRect.bottom > stripRect.bottom) el.scrollTop += tabRect.bottom - stripRect.bottom + 4;
    } else {
      if (tabRect.left < stripRect.left) el.scrollLeft -= stripRect.left - tabRect.left + 4;
      else if (tabRect.right > stripRect.right) el.scrollLeft += tabRect.right - stripRect.right + 4;
    }
  }, [activeKey, isVertical, items]);

  // ── Wheel ──
  const handleWheel = (e: React.WheelEvent) => {
    const el = stripRef.current;
    if (!el || isVertical) return;
    if (e.deltaY !== 0 && el.scrollWidth > el.clientWidth) {
      el.scrollLeft += e.deltaY;
      e.preventDefault();
    }
  };

  // ── Thumb drag ──
  const handleThumbMouseDown = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    const el = stripRef.current;
    if (!el) return;
    dragStart.current = {
      mouse: isVertical ? e.clientY : e.clientX,
      scroll: isVertical ? el.scrollTop : el.scrollLeft,
    };
    setDragging(true);
  };

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => {
      const el = stripRef.current;
      if (!el || !dragStart.current) return;
      const dx = (isVertical ? e.clientY : e.clientX) - dragStart.current.mouse;
      if (isVertical) {
        const maxScroll = el.scrollHeight - el.clientHeight;
        const thumbRange = el.clientHeight - thumbLen;
        if (thumbRange > 0) el.scrollTop = dragStart.current.scroll + dx * (maxScroll / thumbRange);
      } else {
        const maxScroll = el.scrollWidth - el.clientWidth;
        const thumbRange = el.clientWidth - thumbLen;
        if (thumbRange > 0) el.scrollLeft = dragStart.current.scroll + dx * (maxScroll / thumbRange);
      }
    };
    const onUp = () => { setDragging(false); dragStart.current = null; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
  }, [dragging, thumbLen, isVertical]);

  // ── Keyboard ──
  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    const next = (delta: number) => {
      const n = items.length;
      let i = idx;
      for (let step = 0; step < n; step++) {
        i = (i + delta + n) % n;
        if (!items[i].disabled) {
          setActive(items[i].key);
          tabRefs.current.get(items[i].key)?.focus();
          break;
        }
      }
    };
    if (isVertical) {
      if (e.key === "ArrowDown") { e.preventDefault(); next(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); next(-1); }
    } else {
      if (e.key === "ArrowRight") { e.preventDefault(); next(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); next(-1); }
    }
    if (e.key === "Home") {
      e.preventDefault();
      const first = items.find((o) => !o.disabled);
      if (first) { setActive(first.key); tabRefs.current.get(first.key)?.focus(); }
    } else if (e.key === "End") {
      e.preventDefault();
      for (let i = items.length - 1; i >= 0; i--) {
        if (!items[i].disabled) { setActive(items[i].key); tabRefs.current.get(items[i].key)?.focus(); break; }
      }
    }
  };

  const sizeClass = isVertical
    ? size === "sm" ? styles.smVertical : size === "lg" ? styles.lgVertical : styles.mdVertical
    : size === "sm" ? styles.smHorizontal : size === "lg" ? styles.lgHorizontal : styles.mdHorizontal;

  const showThumb = thumbLen > 0;
  const thumbActive = hovered || dragging;
  const isCard = type === "card" || type === "editable-card";
  const isEditable = type === "editable-card";

  // ── Overflow "more" dropdown items ──
  const moreItems: MenuItem[] = items.map((it) => ({
    key: it.key,
    type: "action" as const,
    icon: it.icon,
    label: typeof it.label === "string" ? it.label : it.key,
    disabled: it.disabled,
    selected: it.key === activeKey,
    onClick: () => setActive(it.key),
  }));

  // ── Content ──
  const activeItem = items.find((it) => it.key === activeKey);

  // ── Layout: strip + content, order depends on placement ──
  const stripEl = (
    <div
      className={[
        styles.wrapper,
        isVertical ? styles.wrapperVertical : styles.wrapperHorizontal,
        className ?? "",
      ].join(" ")}
      style={style}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        ref={stripRef}
        className={[
          styles.strip,
          isVertical
            ? (isRight ? styles.stripVerticalRight : styles.stripVertical)
            : (isBottom ? styles.stripHorizontalBottom : styles.stripHorizontal),
          centered ? styles.stripCentered : "",
        ].join(" ")}
        onWheel={handleWheel}
        role="tablist"
        aria-orientation={isVertical ? "vertical" : "horizontal"}
      >
        {/* Sliding indicator — rendered as a direct child of the strip so
            its transform origin is the strip's top-left, matching the
            absolute offset computed in measureIndicator. Rendering it inside
            the active tab would double the offset (tab position +
            translateX(tab position)). */}
        {!isCard && animated && indicatorPos && (
          <div
            className={
              isVertical
                ? (isRight ? styles.indicatorVerticalRight : styles.indicatorVertical)
                : (isBottom ? styles.indicatorHorizontalBottom : styles.indicatorHorizontal)
            }
            style={
              isVertical
                ? {
                    height: `${indicatorPos.size}px`,
                    transform: `translateY(${indicatorPos.offset}px)`,
                    ...(indicator?.size ? { width: `${indicator.size}px` } : {}),
                  }
                : {
                    width: `${indicatorPos.size}px`,
                    transform: `translateX(${indicatorPos.offset}px)`,
                    ...(indicator?.size ? { height: `${indicator.size}px` } : {}),
                  }
            }
          />
        )}

        {items.map((opt, idx) => {
          const active = opt.key === activeKey;
          return (
            <div
              key={opt.key}
              ref={(el) => { if (el) tabRefs.current.set(opt.key, el); else tabRefs.current.delete(opt.key); }}
              role="tab"
              aria-selected={active}
              aria-disabled={opt.disabled || undefined}
              tabIndex={opt.disabled ? -1 : (active ? 0 : -1)}
              className={[
                styles.tab,
                sizeClass,
                active ? styles.tabActive : "",
                opt.disabled ? styles.tabDisabled : "",
                isCard ? styles.tabCard : "",
                isCard && active ? styles.tabCardActive : "",
              ].join(" ")}
              onClick={() => { if (!opt.disabled) setActive(opt.key); }}
              onKeyDown={(e) => {
                if (!opt.disabled && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  setActive(opt.key);
                }
                handleKeyDown(e, idx);
              }}
            >
              <span className={styles.label}>
                {opt.icon}
                {opt.label}
              </span>
              {isEditable && opt.closable !== false && (
                <button
                  type="button"
                  className={styles.closeBtn}
                  aria-label="Close tab"
                  onClick={(e) => { e.stopPropagation(); onEdit?.("remove", opt.key); }}
                >
                  {removeIcon ?? <DismissRegular fontSize={10} />}
                </button>
              )}
            </div>
          );
        })}

        {/* Add button (editable-card) */}
        {isEditable && !hideAdd && (
          <button
            type="button"
            className={styles.addBtn}
            aria-label="Add tab"
            onClick={() => onEdit?.("add", "")}
          >
            {addIcon ?? <AddRegular fontSize={16} />}
          </button>
        )}

        {/* More (overflow) */}
        {showThumb && more && (
          <Dropdown items={moreItems} icon={more.icon ?? <MoreHorizontalRegular />} />
        )}
      </div>

      {/* Custom overlay scrollbar */}
      {showThumb && (
        <div className={isVertical ? styles.scrollTrackVertical : styles.scrollTrackHorizontal}>
          <div
            className={[
              styles.scrollThumb,
              isVertical ? styles.scrollThumbVertical : styles.scrollThumbHorizontal,
              thumbActive ? (isVertical ? styles.scrollThumbActiveVertical : styles.scrollThumbActiveHorizontal) : "",
            ].join(" ")}
            style={isVertical
              ? { height: `${thumbLen}px`, transform: `translateY(${thumbPos}px)` }
              : { width: `${thumbLen}px`, transform: `translateX(${thumbPos}px)` }}
            onMouseDown={handleThumbMouseDown}
          />
        </div>
      )}
    </div>
  );

  const contentEl = activeItem?.children != null && (
    <div className={[
      styles.content,
      isVertical
        ? (isRight ? styles.contentVerticalRight : styles.contentVertical)
        : (isBottom ? styles.contentHorizontalBottom : styles.contentHorizontal),
    ].join(" ")}>
      {destroyOnHidden
        ? activeItem.children
        : items.map((it) => (
            <div key={it.key} style={{ display: it.key === activeKey ? "block" : "none" }}>
              {it.children}
            </div>
          ))}
    </div>
  );

  // For bottom placement, content goes first (strip below); for right
  // placement, content goes first (strip on the right); otherwise strip
  // first.
  if (isBottom || isRight) {
    return (
      <div className={[styles.wrapper, isVertical ? styles.wrapperVertical : styles.wrapperHorizontal].join(" ")}>
        {contentEl}
        {stripEl}
      </div>
    );
  }

  return (
    <div className={[styles.wrapper, isVertical ? styles.wrapperVertical : styles.wrapperHorizontal].join(" ")}>
      {stripEl}
      {contentEl}
    </div>
  );
}
