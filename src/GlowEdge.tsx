/**
 * BreezeGlowEdge — animated gradient light beams that orbit an element's border.
 *
 * Beams follow a rounded-rectangle path generated from the measured box, so
 * they turn the card corners smoothly instead of jumping between straight
 * edges. Each beam has its own colors, length, thickness, duration, delay,
 * direction and starting edge.
 *
 *   - `edge` picks where on the perimeter the beam starts its loop.
 *   - The path is rebuilt on resize / radius change.
 *   - Drawing uses SVG stroke-dash so the beam itself bends around arcs.
 */

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";

// ── Types ─────────────────────────────────────────────────────────────

export type GlowEdgeSide = "top" | "right" | "bottom" | "left";

export interface GlowBeam {
  /** Where on the perimeter the beam starts its loop. */
  edge: GlowEdgeSide;
  /** Gradient start color. */
  from: string;
  /** Gradient end color. */
  to: string;
  /** Beam length in px (along the path). Default 60. */
  width?: number;
  /** Beam thickness in px. Default 2. */
  thickness?: number;
  /** One full lap duration in ms. Default 3000. */
  duration?: number;
  /** Start delay in ms. Default 0. */
  delay?: number;
  /** Reverse direction. Default false. */
  reverse?: boolean;
}

export interface GlowEdgeProps {
  /** Content inside the glowing border. */
  children?: ReactNode;
  /** Beam definitions. At least one required. */
  beams: GlowBeam[];
  /** Container corner radius in px. Default 0. */
  radius?: number;
  /** Extra padding between the beam layer and content. Default 0. */
  padding?: number;
  className?: string;
  style?: CSSProperties;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    position: "relative",
    display: "inline-block",
  },
  clip: {
    position: "absolute",
    inset: "0",
    overflow: "hidden",
    pointerEvents: "none",
    zIndex: "2",
  },
  svg: {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
  },
  content: {
    position: "relative",
    zIndex: "1",
  },
});

// ── Geometry ──────────────────────────────────────────────────────────

interface BeamGeometry {
  d: string;
  perimeter: number;
  start: number;
  width: number;
  thickness: number;
}

function buildGeometry(beam: GlowBeam, w: number, h: number, radius: number): BeamGeometry {
  const thickness = beam.thickness ?? 2;
  const inset = thickness / 2;
  const bw = Math.max(0, w - inset * 2);
  const bh = Math.max(0, h - inset * 2);
  const r = Math.min(Math.max(0, radius - inset), Math.min(bw, bh) / 2);
  const x = inset;
  const y = inset;

  const d = [
    `M ${x + r} ${y}`,
    `H ${x + bw - r}`,
    `A ${r} ${r} 0 0 1 ${x + bw} ${y + r}`,
    `V ${y + bh - r}`,
    `A ${r} ${r} 0 0 1 ${x + bw - r} ${y + bh}`,
    `H ${x + r}`,
    `A ${r} ${r} 0 0 1 ${x} ${y + bh - r}`,
    `V ${y + r}`,
    `A ${r} ${r} 0 0 1 ${x + r} ${y}`,
    "Z",
  ].join(" ");

  const topRun = bw - 2 * r;
  const sideRun = bh - 2 * r;
  const arc = (Math.PI * r) / 2;
  const perimeter = 2 * topRun + 2 * sideRun + 4 * arc;
  const starts: Record<GlowEdgeSide, number> = {
    top: 0,
    right: topRun + arc,
    bottom: topRun + arc + sideRun + arc,
    left: topRun + arc + sideRun + arc + topRun + arc,
  };

  return {
    d,
    perimeter,
    start: starts[beam.edge],
    width: beam.width ?? 60,
    thickness,
  };
}

let gradientSeq = 0;

// ── Component ─────────────────────────────────────────────────────────

export function GlowEdge({
  children,
  beams,
  radius = 0,
  padding = 0,
  className,
  style,
}: GlowEdgeProps) {
  const styles = useStyles();
  const clipRef = useRef<HTMLDivElement>(null);
  const mainPaths = useRef<(SVGPathElement | null)[]>([]);
  const wrapPaths = useRef<(SVGPathElement | null)[]>([]);
  const mainGrads = useRef<(SVGLinearGradientElement | null)[]>([]);
  const wrapGrads = useRef<(SVGLinearGradientElement | null)[]>([]);
  const mainStops = useRef<Array<Array<SVGStopElement | null>>>([]);
  const wrapStops = useRef<Array<Array<SVGStopElement | null>>>([]);
  const gradientId = useRef(`breeze-glow-${++gradientSeq}`);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = clipRef.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const geometry = useMemo(
    () => beams.map((beam) => buildGeometry(beam, size.w, size.h, radius)),
    [beams, size.w, size.h, radius],
  );

  // One rAF loop drives every beam. Stroke-dash segments follow the arcs,
  // and the gradient endpoints are sampled from the actual path, so the
  // comet stretches around corners instead of jumping between edges.
  useEffect(() => {
    if (!size.w || !size.h) return;
    let raf = 0;
    const begin = performance.now();

    const setGradient = (
      grad: SVGLinearGradientElement | null,
      path: SVGPathElement | null,
      from: number,
      to: number,
    ) => {
      if (!grad || !path) return;
      const p0 = path.getPointAtLength(from);
      const p1 = path.getPointAtLength(to);
      grad.setAttribute("x1", String(p0.x));
      grad.setAttribute("y1", String(p0.y));
      grad.setAttribute("x2", String(p1.x));
      grad.setAttribute("y2", String(p1.y));
    };

    // Colours are keyed to the beam's progress along its whole length, not
    // to each dash segment. That way the segment either side of the path's
    // seam gets the same colour and the highlight doesn't break at the
    // top-left corner.
    const paintStops = (
      stops: Array<SVGStopElement | null>,
      from: string,
      to: string,
      progress: number[],
    ) => {
      stops.forEach((stop, idx) => {
        if (!stop) return;
        const p = progress[idx];
        const fromPart = Math.max(0, Math.min(100, 100 - ((p - 0.2) / 0.6) * 100));
        const opacity = p < 0.2 ? p / 0.2 : p > 0.8 ? (1 - p) / 0.2 : 1;
        stop.setAttribute("stop-color", `color-mix(in srgb, ${from} ${fromPart}%, ${to})`);
        stop.setAttribute("stop-opacity", String(Math.max(0, Math.min(1, opacity))));
      });
    };

    const tick = (now: number) => {
      geometry.forEach((g, i) => {
        const beam = beams[i];
        const duration = beam.duration ?? 3000;
        const delay = beam.delay ?? 0;
        const t = Math.max(0, now - begin - delay);
        const progress = (t / duration) % 1;
        const dir = beam.reverse ? -1 : 1;
        const head = (((g.start + dir * progress * g.perimeter) % g.perimeter) + g.perimeter) % g.perimeter;
        const tail = head + g.width;
        const wraps = tail > g.perimeter;
        const mainEnd = wraps ? g.perimeter : tail;
        const wrapEnd = tail - g.perimeter;

        const main = mainPaths.current[i];
        const wrap = wrapPaths.current[i];
        if (!main || !wrap) return;

        main.style.strokeDasharray = `${mainEnd - head} ${g.perimeter}`;
        main.style.strokeDashoffset = `${-head}`;
        wrap.style.strokeDasharray = wraps ? `${wrapEnd} ${g.perimeter}` : `0 ${g.perimeter}`;
        wrap.style.strokeDashoffset = "0";
        // A zero-length dash with round caps still paints a dot; hide the
        // spare path outright when the beam doesn't cross the seam.
        wrap.style.opacity = wraps ? "1" : "0";

        setGradient(mainGrads.current[i], main, head, mainEnd);
        if (wraps) setGradient(wrapGrads.current[i], wrap, 0, wrapEnd);

        const mixRange = [0, 0.3, 0.7, 1];
        if (wraps) {
          const seamProgress = (mainEnd - head) / g.width;
          paintStops(
            mainStops.current[i] ?? [],
            beam.from,
            beam.to,
            mixRange.map((m) => m * seamProgress),
          );
          paintStops(
            wrapStops.current[i] ?? [],
            beam.from,
            beam.to,
            mixRange.map((m) => seamProgress + m * (1 - seamProgress)),
          );
        } else {
          paintStops(mainStops.current[i] ?? [], beam.from, beam.to, mixRange);
        }
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [geometry, beams, size.w, size.h]);

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      style={{ borderRadius: `${radius}px`, ...style }}
    >
      <div ref={clipRef} className={styles.clip} style={{ borderRadius: `${radius}px` }}>
        <svg className={styles.svg}>
          <defs>
            {geometry.map((_, i) => (
              <g key={i}>
                <linearGradient
                  ref={(el) => { mainGrads.current[i] = el; }}
                  id={`${gradientId.current}-main-${i}`}
                  gradientUnits="userSpaceOnUse"
                >
                  {[0, 30, 70, 100].map((offset, s) => (
                    <stop
                      key={offset}
                      ref={(el) => { (mainStops.current[i] ??= [])[s] = el; }}
                      offset={`${offset}%`}
                      stopColor={beams[i].from}
                      stopOpacity={0}
                    />
                  ))}
                </linearGradient>
                <linearGradient
                  ref={(el) => { wrapGrads.current[i] = el; }}
                  id={`${gradientId.current}-wrap-${i}`}
                  gradientUnits="userSpaceOnUse"
                >
                  {[0, 30, 70, 100].map((offset, s) => (
                    <stop
                      key={offset}
                      ref={(el) => { (wrapStops.current[i] ??= [])[s] = el; }}
                      offset={`${offset}%`}
                      stopColor={beams[i].from}
                      stopOpacity={0}
                    />
                  ))}
                </linearGradient>
              </g>
            ))}
          </defs>
          {geometry.map((g, i) => (
            <g key={i}>
              <path
                ref={(el) => { mainPaths.current[i] = el; }}
                d={g.d}
                fill="none"
                stroke={`url(#${gradientId.current}-main-${i})`}
                strokeWidth={g.thickness}
                strokeLinecap="round"
              />
              <path
                ref={(el) => { wrapPaths.current[i] = el; }}
                d={g.d}
                fill="none"
                stroke={`url(#${gradientId.current}-wrap-${i})`}
                strokeWidth={g.thickness}
                strokeLinecap="round"
              />
            </g>
          ))}
        </svg>
      </div>
      <div className={styles.content} style={{ padding: `${padding}px` }}>
        {children}
      </div>
    </div>
  );
}
