/**
 * BreezeGlowEdge — animated gradient light beams along element edges.
 *
 * Renders one or more moving gradient "comet" lines that orbit the entire
 * border of a container. Each beam follows a rounded-rectangle motion path,
 * so it turns the card corners instead of stopping at a straight edge.
 *
 * Features:
 *   - Multiple beams, each with its own color, length, thickness, duration,
 *     direction, and delay.
 *   - `edge` picks where on the perimeter the beam starts (top / right /
 *     bottom / left); every beam then loops the whole border.
 *   - The path is generated from the measured box and corner radius, so it
 *     stays correct on resize.
 *   - The container clips overflow so beams stay within the rounded rect.
 *
 * Usage:
 *   <GlowEdge
 *     radius={12}
 *     beams={[
 *       { edge: "top",    from: "#6366f1", to: "#ec4899", width: 60, duration: 3000 },
 *       { edge: "right",  from: "#ec4899", to: "#f59e0b", width: 80, duration: 4000, delay: 500 },
 *       { edge: "bottom", from: "#f59e0b", to: "#10b981", width: 40, duration: 2500, reverse: true },
 *     ]}
 *   >
 *     <Card>Content with glowing edges</Card>
 *   </GlowEdge>
 */

import {
  useEffect,
  useLayoutEffect,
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
  /** Beam length in px (along the travel axis). Default 60. */
  width?: number;
  /** Beam thickness in px (perpendicular to travel). Default 2. */
  thickness?: number;
  /** One-way travel duration in ms. Default 3000. */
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
  // Clip layer: holds the beams, clips to the rounded rect.
  // zIndex 2 so beams render above the content layer (zIndex 1).
  clip: {
    position: "absolute",
    inset: "0",
    overflow: "hidden",
    pointerEvents: "none",
    zIndex: "2",
  },
  content: {
    position: "relative",
    zIndex: "1",
  },
  // Each beam is a gradient segment pinned to a rounded-rect motion path
  // generated from the measured box. The path makes it turn the corners
  // instead of stopping at a straight edge.
  beam: {
    position: "absolute",
    top: "0",
    left: "0",
    pointerEvents: "none",
    willChange: "offset-distance",
  },
});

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
  const beamEls = useRef<(HTMLDivElement | null)[]>([]);
  const animations = useRef<Animation[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });

  // Motion paths are pixel-based, so they have to be rebuilt when the box
  // resizes. The clip layer is the path's containing block.
  useLayoutEffect(() => {
    const el = clipRef.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    animations.current.forEach((a) => a.cancel());
    animations.current = [];
    const { w, h } = size;
    if (!w || !h) return;

    beams.forEach((beam, i) => {
      const el = beamEls.current[i];
      if (!el) return;
      const thickness = beam.thickness ?? 2;
      const duration = beam.duration ?? 3000;
      const delay = beam.delay ?? 0;
      const reverse = beam.reverse ?? false;
      const inset = thickness / 2;
      const bw = Math.max(0, w - inset * 2);
      const bh = Math.max(0, h - inset * 2);
      const r = Math.min(Math.max(0, radius - inset), Math.min(bw, bh) / 2);
      const x = inset;
      const y = inset;

      // Rounded rectangle: four straight runs joined by quarter-circle arcs.
      // offset-path follows the arcs, so the beam turns the card corners.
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

      el.style.offsetPath = `path("${d}")`;
      el.style.offsetRotate = "auto";
      el.style.offsetAnchor = "center";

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
      const start = perimeter > 0 ? (starts[beam.edge] / perimeter) * 100 : 0;

      const anim = el.animate(
        [
          { offsetDistance: `${start}%` },
          { offsetDistance: `${start + 100}%` },
        ],
        {
          duration,
          delay,
          iterations: Infinity,
          easing: "linear",
          direction: reverse ? "reverse" : "normal",
        },
      );
      animations.current.push(anim);
    });

    return () => {
      animations.current.forEach((a) => a.cancel());
      animations.current = [];
    };
  }, [size, beams, radius]);

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      style={{ borderRadius: `${radius}px`, ...style }}
    >
      <div ref={clipRef} className={styles.clip} style={{ borderRadius: `${radius}px` }}>
        {beams.map((beam, i) => {
          const {
            from,
            to,
            width = 60,
            thickness = 2,
          } = beam;
          const beamStyle: CSSProperties = {
            // The beam rotates with the path, so a single horizontal gradient
            // reads correctly on all four edges and through the corners.
            background: `linear-gradient(to right, transparent, ${from}, ${to}, transparent)`,
            width: `${width}px`,
            height: `${thickness}px`,
          };

          return (
            <div
              key={i}
              ref={(el) => { beamEls.current[i] = el; }}
              className={styles.beam}
              style={beamStyle}
              aria-hidden
            />
          );
        })}
      </div>
      <div className={styles.content} style={{ padding: `${padding}px` }}>
        {children}
      </div>
    </div>
  );
}
