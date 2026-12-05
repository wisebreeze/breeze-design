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
  // Vertical wrapper: allow it to fill a constrained parent height so
  // the track inside can scroll instead of overflowing the page.
  wrapperVertical: {
    maxHeight: "100%",
  },
  track: {
    position: "relative",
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
  // Vertical track: column layout, vertical scroll.
  trackVertical: {
    flexDirection: "column",
    rowGap: "2px",
    columnGap: "0",
    overflowX: "hidden",
    overflowY: "scroll",
    maxHeight: "100%",
    paddingTop: "4px",
    paddingBottom: "4px",
    paddingLeft: "4px",
    paddingRight: "4px",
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
  // Vertical segment: full width, centered.
  segmentVertical: {
    width: "100%",
  },
  sm: { paddingTop: "4px", paddingBottom: "4px", paddingLeft: "12px", paddingRight: "12px", fontSize: breeze.text.xs },
  md: { paddingTop: "6px", paddingBottom: "6px", paddingLeft: "16px", paddingRight: "16px", fontSize: breeze.text.sm },
  lg: { paddingTop: "8px", paddingBottom: "8px", paddingLeft: "20px", paddingRight: "20px", fontSize: breeze.text.base },
  // Active segment styling (text color / weight only — the sliding
  // indicator provides the background).
  activeElevated: { color: breeze.color.text, fontWeight: breeze.weight.semibold },
  activeFilled: { color: breeze.color.textOnBrand, fontWeight: breeze.weight.semibold },
  inactive: { color: breeze.color.text2, fontWeight: breeze.weight.normal, ":hover": { color: breeze.color.text } },
  // Sliding indicator — position:absolute inside the scrolling track.
  // Its x is measured in content space (includes scrollLeft), so it
  // scrolls naturally with the active button. No scroll listener needed.
  indicator: {
    position: "absolute",
    top: "4px",
    bottom: "4px",
    left: "0",
    borderRadius: breeze.radius.full,
    zIndex: 1,
    pointerEvents: "none",
    transitionProperty: "transform, width, height",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
    willChange: "transform, width, height",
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
    zIndex: "3",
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
  // Vertical scrollbar — runs along the right edge.
  scrollTrackVertical: {
    position: "absolute",
    right: "2px",
    top: "0",
    bottom: "0",
    width: "6px",
    pointerEvents: "none",
    display: "flex",
    alignItems: "flex-end",
    flexDirection: "column",
    zIndex: "3",
  },
  scrollThumbVertical: {
    position: "absolute",
    right: "0",
    width: "2px",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.stroke,
    pointerEvents: "auto",
    cursor: "pointer",
    transitionProperty: "width, background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": {
      width: "6px",
      backgroundColor: breeze.color.strokeStrong,
    },
  },
  scrollThumbVerticalActive: {
    width: "6px",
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
  /** Stack segments vertically instead of horizontally. Default false. */
  vertical?: boolean;
  className?: string;
}

export function Segmented({
  options,
  value,
  onChange,
  variant = "elevated",
  size = "md",
  vertical = false,
  className,
}: SegmentedProps) {
  const styles = useStyles();
  const sizeClass = styles[size];
  // Track refs to each segment button so we can measure the active one's
  // position and slide the indicator to it (replaces framer-motion layoutId).
  const segRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [indicatorStyle, setIndicatorStyle] = useState<{
    width: number;
    x: number;
    height: number;
    y: number;
  } | null>(null);

  const measureIndicator = useCallback(() => {
    const track = scrollRef.current;
    const btn = segRefs.current.get(value);
    if (!track || !btn) { setIndicatorStyle(null); return; }
    const inset = 1;
    setIndicatorStyle({
      width: btn.offsetWidth - inset * 2,
      x: btn.offsetLeft + inset,
      height: btn.offsetHeight - inset * 2,
      y: btn.offsetTop + inset,
    });
  }, [value]);

  useEffect(() => {
    measureIndicator();
    const ro = new ResizeObserver(() => measureIndicator());
    if (scrollRef.current) ro.observe(scrollRef.current);

    // While the host panel runs its enter animation the segment widths
    // keep changing, so a single measurement leaves the indicator offset.
    // Poll on an interval until the layout stabilises (two consecutive
    // identical measurements), with a hard 3s cap so we never spin
    // forever. 100ms spacing is enough to track a ~150ms animation
    // without burning a frame every 16ms.
    let prev = "";
    let stable = 0;
    const start = Date.now();
    const MAX_MS = 3000;
    const INTERVAL = 100;
    const id = window.setInterval(() => {
      const btn = segRefs.current.get(value);
      if (btn) {
        const sig = `${btn.offsetLeft}:${btn.offsetWidth}`;
        if (sig === prev) {
          stable++;
        } else {
          stable = 0;
          prev = sig;
        }
        measureIndicator();
      }
      if (stable >= 2 || Date.now() - start > MAX_MS) {
        window.clearInterval(id);
      }
    }, INTERVAL);

    return () => {
      window.clearInterval(id);
      ro.disconnect();
    };
  }, [measureIndicator, value]);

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
  const [thumbH, setThumbH] = useState(0);
  const [thumbY, setThumbY] = useState(0);
  const [trackInset, setTrackInset] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<{ mouseX: number; scrollLeft: number } | null>(null);
  const dragStartV = useRef<{ mouseY: number; scrollTop: number } | null>(null);

  const updateThumb = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (vertical) {
      const { scrollHeight, clientHeight, scrollTop, offsetWidth } = el;
      const inset = radiusInset || offsetWidth / 2;
      setTrackInset(inset);
      if (scrollHeight <= clientHeight) {
        setThumbH(0);
        return;
      }
      const trackHeight = clientHeight - inset * 2;
      const ratio = trackHeight / scrollHeight;
      const h = Math.max(ratio * trackHeight, 24);
      const maxScroll = scrollHeight - clientHeight;
      const y = maxScroll > 0 ? (scrollTop / maxScroll) * (trackHeight - h) : 0;
      setThumbH(h);
      setThumbY(y);
    } else {
      const { scrollWidth, clientWidth, scrollLeft, offsetHeight } = el;
      const inset = radiusInset || offsetHeight / 2;
      setTrackInset(inset);
      if (scrollWidth <= clientWidth) {
        setThumbW(0);
        return;
      }
      const trackWidth = clientWidth - inset * 2;
      const ratio = trackWidth / scrollWidth;
      const w = Math.max(ratio * trackWidth, 24);
      const maxScroll = scrollWidth - clientWidth;
      const x = maxScroll > 0 ? (scrollLeft / maxScroll) * (trackWidth - w) : 0;
      setThumbW(w);
      setThumbX(x);
    }
  }, [radiusInset, vertical]);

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
    if (vertical) {
      // Vertical mode: native vertical scroll handles it.
      return;
    }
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
    if (vertical) {
      dragStartV.current = { mouseY: e.clientY, scrollTop: el.scrollTop };
    } else {
      dragStart.current = { mouseX: e.clientX, scrollLeft: el.scrollLeft };
    }
    setDragging(true);
  };

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => {
      const el = scrollRef.current;
      if (!el) return;
      if (vertical) {
        if (!dragStartV.current) return;
        const { scrollHeight, clientHeight } = el;
        const dy = e.clientY - dragStartV.current.mouseY;
        const maxScroll = scrollHeight - clientHeight;
        const thumbRange = clientHeight - thumbH;
        if (thumbRange <= 0) return;
        el.scrollTop = dragStartV.current.scrollTop + dy * (maxScroll / thumbRange);
      } else {
        if (!dragStart.current) return;
        const { scrollWidth, clientWidth } = el;
        const dx = e.clientX - dragStart.current.mouseX;
        const maxScroll = scrollWidth - clientWidth;
        const thumbRange = clientWidth - thumbW;
        if (thumbRange <= 0) return;
        el.scrollLeft = dragStart.current.scrollLeft + dx * (maxScroll / thumbRange);
      }
    };
    const onUp = () => {
      setDragging(false);
      dragStart.current = null;
      dragStartV.current = null;
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragging, thumbW, thumbH, vertical]);

  return (
    <div
      className={`${styles.wrapper} ${vertical ? styles.wrapperVertical : ""} ${className ?? ""}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div ref={scrollRef}
        className={`${styles.track} ${vertical ? styles.trackVertical : ""}`}
        onWheel={handleWheel}
        style={{ borderRadius: radius }}
      >
        {/* Sliding indicator — position:absolute inside the scrolling
            track. Its position is measured in content space (includes
            scroll offset), so it scrolls naturally with the active button. */}
        {indicatorStyle && (
          <div
            className={`${styles.indicator} ${
              variant === "filled" ? styles.indicatorFilled : styles.indicatorElevated
            }`}
            style={{
              borderRadius: radius,
              ...(vertical
                ? {
                    height: `${indicatorStyle.height}px`,
                    transform: `translateY(${indicatorStyle.y}px)`,
                    left: "4px",
                    right: "4px",
                    top: "0",
                    bottom: "auto",
                    width: "auto",
                  }
                : {
                    width: `${indicatorStyle.width}px`,
                    transform: `translateX(${indicatorStyle.x}px)`,
                  }),
            }}
          />
        )}
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              ref={(el) => { if (el) segRefs.current.set(opt.value, el); else segRefs.current.delete(opt.value); }}
              type="button"
              className={`${styles.segment} ${vertical ? styles.segmentVertical : ""} ${sizeClass} ${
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

      {/* Custom overlay scrollbar — zero height/width cost, draggable. */}
      {!vertical && thumbW > 0 && (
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
      {vertical && thumbH > 0 && (
        <div
          className={styles.scrollTrackVertical}
          style={{ top: `${trackInset}px`, bottom: `${trackInset}px` }}
        >
          <div
            className={`${styles.scrollThumbVertical} ${hovered || dragging ? styles.scrollThumbVerticalActive : ""}`}
            style={{ height: `${thumbH}px`, transform: `translateY(${thumbY}px)` }}
            onMouseDown={handleThumbMouseDown}
          />
        </div>
      )}
    </div>
  );
}
