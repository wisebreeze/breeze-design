/**
 * Carousel — sliding content rotator.
 *
 * Native Breeze component. Slides advance horizontally or vertically, with
 * optional cross-fade, arrow buttons, dot indicators, and a per-slide
 * progress bar that drains over the autoplay interval.
 *
 * Controlled via `activeIndex` + `onChange`, or uncontrolled with
 * `defaultActiveIndex`. There is no "check strict" API — every visible
 * element can be turned off individually.
 */

import {
  type CSSProperties,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { ChevronLeftRegular, ChevronRightRegular } from "./icons";

export type CarouselPlacement = "top" | "bottom" | "left" | "right";
export type CarouselEffect = "slide" | "fade";

const AXIS: Record<CarouselPlacement, "x" | "y"> = {
  top: "x",
  bottom: "x",
  left: "y",
  right: "y",
};

/** Translate-axis offset for the slide currently `delta` positions away. */
function offset(delta: number, axis: "x" | "y", size: string) {
  if (delta === 0) return "0%";
  const sign = delta > 0 ? "" : "-";
  return axis === "x" ? `${sign}${size}` : `0, ${sign}${size}`;
}

const useStyles = makeStyles({
  root: {
    position: "relative",
    overflow: "hidden",
    borderRadius: breeze.radius.md,
    backgroundColor: breeze.color.surface2,
    outline: "none",
    userSelect: "none",
    touchAction: "pan-y",
  },
  track: {
    position: "relative",
    width: "100%",
    height: "100%",
    transitionProperty: "transform",
    transitionTimingFunction: breeze.ease.standard,
  },
  slide: {
    position: "absolute",
    inset: "0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    color: breeze.color.text,
  },
  fadeSlide: {
    transitionProperty: "opacity",
    transitionTimingFunction: breeze.ease.standard,
  },
  arrow: {
    position: "absolute",
    zIndex: 2,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "32px",
    height: "32px",
    padding: 0,
    border: "none",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.elevated,
    color: breeze.color.text,
    boxShadow: breeze.shadow.sm,
    cursor: "pointer",
    opacity: 0.85,
    transitionProperty: "opacity, background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": { opacity: 1, backgroundColor: breeze.color.cardHover },
  },
  dots: {
    position: "absolute",
    zIndex: 2,
    display: "flex",
    alignItems: "center",
    gap: "6px",
    padding: "4px",
  },
  dot: {
    width: "6px",
    height: "6px",
    padding: 0,
    border: "none",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.strokeStrong,
    cursor: "pointer",
    transitionProperty: "width, height, background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
  },
  dotActive: { width: "18px", backgroundColor: breeze.color.brand },
  dotActiveVertical: { width: "6px", height: "18px", backgroundColor: breeze.color.brand },
  progress: {
    position: "absolute",
    zIndex: 2,
    overflow: "hidden",
    backgroundColor: breeze.color.stroke,
  },
  progressBar: {
    height: "100%",
    width: "100%",
    backgroundColor: breeze.color.brand,
    transformOrigin: "left center",
  },
});

function clampIndex(i: number, count: number) {
  if (count <= 0) return 0;
  return Math.min(Math.max(i, 0), count - 1);
}

export interface CarouselProps {
  children: ReactNode;
  /** Horizontal / vertical strip placement of arrows and dots. Default bottom. */
  placement?: CarouselPlacement;
  /** Slide transition. Default slide. */
  effect?: CarouselEffect;
  /** Autoplay interval in ms. `0` disables autoplay. Default 3000. */
  autoplayInterval?: number;
  /** Pause autoplay while hovered or focused. Default true. */
  pauseOnHover?: boolean;
  /** Cross-fade duration in ms (effect = fade). Default 400. */
  fadeDuration?: number;
  /** Show prev/next arrow buttons. Default true. */
  arrows?: boolean;
  /** Show dot indicators. Default true. */
  dots?: boolean;
  /** Show the per-slide progress bar. Default false. */
  progress?: boolean;
  /** Controlled active index. */
  activeIndex?: number;
  /** Initial active index when uncontrolled. */
  defaultActiveIndex?: number;
  /** Fixed height (number = px) or any CSS length. */
  height?: number | string;
  onChange?: (index: number) => void;
  className?: string;
  style?: CSSProperties;
}

export function Carousel({
  children,
  placement = "bottom",
  effect = "slide",
  autoplayInterval = 3000,
  pauseOnHover = true,
  fadeDuration = 400,
  arrows = true,
  dots = true,
  progress = false,
  activeIndex,
  defaultActiveIndex = 0,
  height = 200,
  onChange,
  className,
  style,
}: CarouselProps) {
  const styles = useStyles();
  const slides = Array.isArray(children) ? children.filter((c) => c !== null && c !== undefined && c !== false) : [children];
  const count = slides.length;

  const [innerIndex, setInnerIndex] = useState(() => clampIndex(defaultActiveIndex, count));
  const index = clampIndex(activeIndex ?? innerIndex, count);
  const [paused, setPaused] = useState(false);
  const [animating, setAnimating] = useState(false);
  const animTimer = useRef<number | null>(null);
  const goRef = useRef<(next: number) => void>(() => {});

  goRef.current = (next: number) => {
    if (count <= 1) return;
    const target = clampIndex(next, count);
    if (target === index) return;
    if (activeIndex === undefined) setInnerIndex(target);
    onChange?.(target);
  };

  const axis = AXIS[placement];
  const vertical = axis === "y";
  const auto = autoplayInterval > 0 && count > 1;
  const fadeScale = `${Math.max(0.7, 1 - 120 / fadeDuration)}`;

  // Autoplay. Re-armed on every index change and when the pause flag is
  // cleared, so the progress bar animation and the timer stay in sync.
  useEffect(() => {
    if (!auto || paused) return;
    const timer = window.setTimeout(() => {
      goRef.current(index + 1 < count ? index + 1 : 0);
    }, autoplayInterval);
    return () => window.clearTimeout(timer);
  }, [auto, paused, index, count, autoplayInterval]);

  useEffect(() => () => { if (animTimer.current) window.clearTimeout(animTimer.current); }, []);

  const armAnimStop = () => {
    if (animTimer.current) window.clearTimeout(animTimer.current);
    setAnimating(true);
    animTimer.current = window.setTimeout(() => setAnimating(false), 600);
  };

  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointerStart.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start || count <= 1) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const delta = vertical ? dy : dx;
    if (Math.abs(delta) < 40 || Math.abs(delta) < Math.abs(vertical ? dx : dy)) return;
    armAnimStop();
    goRef.current(delta < 0 ? index + 1 : index - 1);
  };

  const keyHandler = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === (vertical ? "ArrowDown" : "ArrowRight")) { armAnimStop(); goRef.current(index + 1); }
    else if (e.key === (vertical ? "ArrowUp" : "ArrowLeft")) { armAnimStop(); goRef.current(index - 1); }
  };

  const step = (dir: 1 | -1) => { armAnimStop(); goRef.current(index + dir); };

  const trackStyle: CSSProperties =
    effect === "fade"
      ? {}
      : {
          transform: vertical ? `translateY(-${index * 100}%)` : `translateX(-${index * 100}%)`,
          transitionDuration: animating ? breeze.duration.normal : "0ms",
        };

  const arrowStyle = (which: "prev" | "next"): CSSProperties => {
    const center = "calc(50% - 16px)";
    const along = "12px";
    if (placement === "top" || placement === "bottom") {
      return {
        [which === "prev" ? "left" : "right"]: along,
        top: center,
      };
    }
    return {
      [which === "prev" ? "top" : "bottom"]: along,
      left: center,
    };
  };

  const arrowIcon = (which: "prev" | "next"): CSSProperties => {
    if (!vertical) return which === "prev" ? {} : { transform: "rotate(180deg)" };
    return which === "prev" ? { transform: "rotate(90deg)" } : { transform: "rotate(-90deg)" };
  };

  const dotsStyle: CSSProperties =
    placement === "top" ? { top: "12px", left: "50%", transform: "translateX(-50%)" }
    : placement === "bottom" ? { bottom: "12px", left: "50%", transform: "translateX(-50%)" }
    : placement === "left" ? { left: "12px", top: "50%", transform: "translateY(-50%)", flexDirection: "column" }
    : { right: "12px", top: "50%", transform: "translateY(-50%)", flexDirection: "column" };

  const progressStyle: CSSProperties =
    placement === "top" ? { top: 0, left: 0, right: 0, height: "2px" }
    : placement === "bottom" ? { bottom: 0, left: 0, right: 0, height: "2px" }
    : placement === "left" ? { left: 0, top: 0, bottom: 0, width: "2px" }
    : { right: 0, top: 0, bottom: 0, width: "2px" };

  const progressAnim = auto
    ? vertical ? "breeze-carousel-progress-y" : "breeze-carousel-progress"
    : "none";

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      style={{ ...style, height: typeof height === "number" ? `${height}px` : height }}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      onMouseEnter={pauseOnHover ? () => setPaused(true) : undefined}
      onMouseLeave={pauseOnHover ? () => setPaused(false) : undefined}
      onFocus={pauseOnHover ? () => setPaused(true) : undefined}
      onBlur={pauseOnHover ? () => setPaused(false) : undefined}
      onKeyDown={keyHandler}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
    >
      {effect === "fade" ? (
        <div className={styles.track} style={{ transitionDuration: `${fadeDuration}ms` }}>
          {slides.map((child, i) => (
            <div
              key={i}
              className={`${styles.slide} ${styles.fadeSlide}`}
              style={{
                opacity: i === index ? 1 : 0,
                transform: i === index ? "scale(1)" : `scale(${fadeScale})`,
                zIndex: i === index ? 1 : 0,
                pointerEvents: i === index ? "auto" : "none",
                transitionProperty: "opacity, transform",
                transitionDuration: `${fadeDuration}ms`,
              }}
              aria-hidden={i !== index}
            >
              {child}
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.track} style={trackStyle}>
          {slides.map((child, i) => {
            const delta = i - index;
            return (
              <div
                key={i}
                className={styles.slide}
                style={{ transform: `translate${vertical ? "Y" : "X"}(${offset(delta, axis, "100%")})` }}
                aria-hidden={i !== index}
              >
                {child}
              </div>
            );
          })}
        </div>
      )}

      {arrows && count > 1 && (
        <>
          <button
            type="button"
            className={styles.arrow}
            style={arrowStyle("prev")}
            aria-label="Previous slide"
            onClick={(e) => { e.stopPropagation(); step(-1); }}
          >
            <ChevronLeftRegular fontSize={16} style={arrowIcon("prev")} />
          </button>
          <button
            type="button"
            className={styles.arrow}
            style={arrowStyle("next")}
            aria-label="Next slide"
            onClick={(e) => { e.stopPropagation(); step(1); }}
          >
            <ChevronLeftRegular fontSize={16} style={arrowIcon("next")} />
          </button>
        </>
      )}

      {dots && count > 1 && (
        <div className={styles.dots} style={dotsStyle} role="tablist">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              className={`${styles.dot} ${i === index ? (vertical ? styles.dotActiveVertical : styles.dotActive) : ""}`}
              aria-selected={i === index}
              aria-label={`Slide ${i + 1}`}
              onClick={(e) => { e.stopPropagation(); armAnimStop(); goRef.current(i); }}
            />
          ))}
        </div>
      )}

      {progress && (
        <div className={styles.progress} style={progressStyle}>
          <div
            key={index}
            className={styles.progressBar}
            style={{
              animationName: progressAnim,
              animationDuration: `${autoplayInterval}ms`,
              animationTimingFunction: "linear",
              animationFillMode: "forwards",
              transform: auto ? undefined : "scaleY(0)",
              animationPlayState: auto && paused ? "paused" : "running",
            }}
          />
        </div>
      )}
    </div>
  );
}
