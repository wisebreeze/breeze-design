/**
 * Segmented — segmented control with sliding indicator.
 *
 * Responsive shape (driven by BreezeProvider's window-size bucket):
 *   - large  (>= 1024px, desktop): small corner radius (4px) — crisp
 *     rectangular shape that reflects desktop app conventions.
 *   - small / medium (< 1024px): full pill / capsule shape — the original
 *     mobile-friendly capsule.
 *
 * The radius swap is applied as an inline style override on the track,
 * each segment, and the sliding indicator, so the bucket boundary
 * crossing is the only re-render trigger (not every resize pixel).
 *
 * Design:
 *   - Tonal gray track, no border
 *   - Active segment is an elevated white pill with soft shadow (variant="elevated")
 *     or a solid brand-fill pill with white text (variant="filled")
 *   - The indicator slides between segments using CSS transform animation
 *   - When segments overflow, a custom overlay scrollbar appears at the bottom
 *     edge — no native scrollbar, zero height cost. 2px at rest, 6px on hover,
 *     draggable. Vertical wheel is translated to horizontal scroll.
 *
 * Usage:
 *   <Segmented
 *     options={[{value:"a",label:"A"},{value:"b",label:"B"}]}
 *     value="a"
 *     onChange={setVal}
 *   />
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { useBreezeWindowSize } from "./Provider";

const useStyles = makeStyles({
  wrapper: {
    position: "relative",
    display: "inline-flex",
    maxWidth: "100%",
  },
  // Clip layer for the indicator — sits over the track, matching its
  // shape (border-radius) and size, with overflow hidden so the indicator
  // is clipped to the track bounds without being inside the scrolling
  // container. Pointer events pass through to the buttons below.
  indicatorClip: {
    position: "absolute",
    top: "0",
    left: "0",
    right: "0",
    bottom: "0",
    overflow: "hidden",
    pointerEvents: "none",
  },
  track: {
    display: "inline-flex",
    alignItems: "center",
    backgroundColor: breeze.color.surface2,
    borderRadius: breeze.radius.full,
    paddingTop: "4px",
    paddingBottom: "4px",
    paddingLeft: "4px",
    paddingRight: "4px",
    columnGap: "2px",
    overflowX: "scroll",
    // Hide native scrollbar completely — the custom one overlays below.
    scrollbarWidth: "none",
    "::-webkit-scrollbar": { display: "none" },
    transitionProperty: "border-radius",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
  },
  segment: {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    columnGap: "6px",
    borderRadius: breeze.radius.full,
    border: "none",
    backgroundColor: "transparent",
    cursor: "pointer",
    userSelect: "none",
    whiteSpace: "nowrap",
    transitionProperty: "color, border-radius",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":focus-visible": {
      outline: `2px solid ${breeze.color.brand}`,
      outlineOffset: "2px",
    },
  },
  sm: { paddingTop: "4px", paddingBottom: "4px", paddingLeft: "12px", paddingRight: "12px", fontSize: breeze.text.xs },
  md: { paddingTop: "6px", paddingBottom: "6px", paddingLeft: "16px", paddingRight: "16px", fontSize: breeze.text.sm },
  lg: { paddingTop: "8px", paddingBottom: "8px", paddingLeft: "20px", paddingRight: "20px", fontSize: breeze.text.base },
  activeElevated: { color: breeze.color.text, fontWeight: breeze.weight.semibold },
  activeFilled: { color: breeze.color.textOnBrand, fontWeight: breeze.weight.semibold },
  inactive: { color: breeze.color.text2, fontWeight: breeze.weight.normal, ":hover": { color: breeze.color.text } },
  indicator: {
    position: "absolute",
    top: "4px",
    bottom: "4px",
    left: "0",
    borderRadius: breeze.radius.full,
    zIndex: 1,
    // width + transform are set inline based on the active button's rect;
    // transition here drives the slide. top/bottom inset the indicator
    // vertically so it sits inside the track padding with a small gap,
    // keeping the elevated shadow within the track bounds.
    transitionProperty: "transform, width, border-radius",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
    willChange: "transform, width",
  },
  indicatorElevated: {
    backgroundColor: breeze.color.elevated,
    boxShadow: breeze.shadow.md,
  },
  indicatorFilled: {
    backgroundColor: breeze.color.brand,
  },
  label: {
    display: "inline-flex",
    alignItems: "center",
    columnGap: "6px",
    pointerEvents: "none",
    position: "relative",
    zIndex: 2,
  },
  // ── Custom overlay scrollbar ──────────────────────────────────
  scrollTrack: {
    position: "absolute",
    bottom: "2px",
    left: "0",
    right: "0",
    height: "6px",
    pointerEvents: "none",
    display: "flex",
    alignItems: "flex-end",
  },
  scrollThumb: {
    position: "absolute",
    bottom: "0",
    height: "2px",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.stroke,
    pointerEvents: "auto",
    cursor: "pointer",
    transitionProperty: "height, background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": {
      height: "6px",
      backgroundColor: breeze.color.strokeStrong,
    },
  },
  scrollThumbActive: {
    height: "6px",
    backgroundColor: breeze.color.strokeStrong,
  },
});

export interface SegmentedOption {
  value: string;
  label: string;
  icon?: ReactNode;
}

export interface SegmentedProps {
  options: SegmentedOption[];
  value: string;
  onChange: (value: string) => void;
  variant?: "elevated" | "filled";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function Segmented({
  options,
  value,
  onChange,
  variant = "elevated",
  size = "md",
  className,
}: SegmentedProps) {
  const styles = useStyles();
  const sizeClass = styles[size];
  // Track refs to each segment button so we can measure the active one's
  // position and slide the indicator to it (replaces framer-motion layoutId).
  const segRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [indicatorStyle, setIndicatorStyle] = useState<{
    width: number;
    x: number;
  } | null>(null);

  const measureIndicator = useCallback(() => {
    const wrapper = wrapperRef.current;
    const track = scrollRef.current;
    const btn = segRefs.current.get(value);
    if (!wrapper || !track || !btn) { setIndicatorStyle(null); return; }
    // Measure against the wrapper (non-scrolling) so the indicator stays
    // fixed relative to the viewport, not the scroll content. The button's
    // getBoundingClientRect already reflects its current scrolled position,
    // so no manual scrollLeft compensation is needed.
    const wrapperRect = wrapper.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    const inset = 1;
    setIndicatorStyle({
      width: btnRect.width - inset * 2,
      x: btnRect.left - wrapperRect.left + inset,
    });
  }, [value]);

  useEffect(() => {
    measureIndicator();
    const ro = new ResizeObserver(() => measureIndicator());
    if (wrapperRef.current) ro.observe(wrapperRef.current);
    // Re-measure on scroll: the active button's viewport position changes
    // as the track scrolls, and the indicator must follow.
    const track = scrollRef.current;
    const onScroll = () => measureIndicator();
    if (track) track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      if (track) track.removeEventListener("scroll", onScroll);
    };
  }, [measureIndicator]);

  // Responsive shape: desktop (large) uses a small corner radius for a crisp
  // rectangular look; small/medium windows keep the full capsule shape.
  const { size: windowSize } = useBreezeWindowSize();
  const isCompact = windowSize === "large";
  const radius = isCompact ? breeze.radius.sm : breeze.radius.full;
  // Numeric radius for the scrollbar inset calculation. The capsule curve
  // extends offsetHeight/2 from each end; the compact 4px radius only
  // curves a 4px×4px corner, so the inset shrinks to match.
  const radiusInset = isCompact ? 4 : 0;

  const scrollRef = useRef<HTMLDivElement>(null);
  const [thumbW, setThumbW] = useState(0);
  const [thumbX, setThumbX] = useState(0);
  const [trackInset, setTrackInset] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<{ mouseX: number; scrollLeft: number } | null>(null);

  const updateThumb = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollWidth, clientWidth, scrollLeft, offsetHeight } = el;
    // The capsule (pill) has borderRadius:full, so the curved part extends
    // offsetHeight/2 from each end. Inset the scrollbar track by that
    // amount so the thumb stays within the straight bottom edge. In compact
    // mode the radius is only 4px, so the inset is just that 4px corner.
    const inset = radiusInset || offsetHeight / 2;
    setTrackInset(inset);
    if (scrollWidth <= clientWidth) {
      setThumbW(0);
      return;
    }
    // The thumb travels within the inset track, not the full clientWidth.
    const trackWidth = clientWidth - inset * 2;
    const ratio = trackWidth / scrollWidth;
    const w = Math.max(ratio * trackWidth, 24);
    const maxScroll = scrollWidth - clientWidth;
    const x = maxScroll > 0 ? (scrollLeft / maxScroll) * (trackWidth - w) : 0;
    setThumbW(w);
    setThumbX(x);
  }, [radiusInset]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    updateThumb();
    const onScroll = () => updateThumb();
    el.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(() => updateThumb());
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
  }, [updateThumb]);

  const handleWheel = (e: React.WheelEvent) => {
    const el = scrollRef.current;
    if (!el) return;
    if (e.deltaY !== 0 && el.scrollWidth > el.clientWidth) {
      el.scrollLeft += e.deltaY;
      e.preventDefault();
    }
  };

  const handleThumbMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const el = scrollRef.current;
    if (!el) return;
    dragStart.current = { mouseX: e.clientX, scrollLeft: el.scrollLeft };
    setDragging(true);
  };

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => {
      const el = scrollRef.current;
      if (!el || !dragStart.current) return;
      const { scrollWidth, clientWidth } = el;
      const dx = e.clientX - dragStart.current.mouseX;
      const maxScroll = scrollWidth - clientWidth;
      const thumbRange = clientWidth - thumbW;
      if (thumbRange <= 0) return;
      el.scrollLeft = dragStart.current.scrollLeft + dx * (maxScroll / thumbRange);
    };
    const onUp = () => {
      setDragging(false);
      dragStart.current = null;
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragging, thumbW]);

  return (
    <div
      ref={wrapperRef}
      className={`${styles.wrapper} ${className ?? ""}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Sliding indicator — wrapped in a clip layer that matches the
          track's shape (border-radius) so the indicator is clipped to the
          track bounds. The clip layer is a sibling of the track (not
          inside it), so the indicator does not scroll with the content. */}
      {indicatorStyle && (
        <div className={styles.indicatorClip} style={{ borderRadius: radius }}>
          <div
            className={`${styles.indicator} ${
              variant === "filled" ? styles.indicatorFilled : styles.indicatorElevated
            }`}
            style={{
              borderRadius: radius,
              width: `${indicatorStyle.width}px`,
              transform: `translateX(${indicatorStyle.x}px)`,
            }}
          />
        </div>
      )}
      <div ref={scrollRef} className={styles.track} onWheel={handleWheel}
        style={{ borderRadius: radius }}
      >
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              ref={(el) => { if (el) segRefs.current.set(opt.value, el); else segRefs.current.delete(opt.value); }}
              type="button"
              className={`${styles.segment} ${sizeClass} ${
                active
                  ? variant === "filled" ? styles.activeFilled : styles.activeElevated
                  : styles.inactive
              }`}
              style={{ borderRadius: radius }}
              aria-pressed={active}
              onClick={() => onChange(opt.value)}
            >
              <span className={styles.label}>
                {opt.icon}
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Custom overlay scrollbar — zero height cost, draggable.
          trackInset = capsule height / 2, keeping the thumb within the
          straight bottom edge (inside the rounded curve, not clipped). */}
      {thumbW > 0 && (
        <div
          className={styles.scrollTrack}
          style={{ left: `${trackInset}px`, right: `${trackInset}px` }}
        >
          <div
            className={`${styles.scrollThumb} ${hovered || dragging ? styles.scrollThumbActive : ""}`}
            style={{ width: `${thumbW}px`, transform: `translateX(${thumbX}px)` }}
            onMouseDown={handleThumbMouseDown}
          />
        </div>
      )}
    </div>
  );
}
