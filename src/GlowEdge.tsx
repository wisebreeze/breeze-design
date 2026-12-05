/**
 * BreezeGlowEdge — animated gradient light beams along element edges.
 *
 * Renders one or more moving gradient "comet" lines along the edges of a
 * container. Each beam is a linear-gradient segment that travels along
 * its edge on a loop, producing a flowing-light effect commonly used for
 * highlight borders, loading states, and decorative accents.
 *
 * Features:
 *   - Multiple beams per edge, each with its own color, width, duration,
 *     direction, and delay.
 *   - Four edges: top / right / bottom / left.
 *   - Beams are pure CSS animations (transform + opacity) — no JS loop,
 *     no canvas, GPU-friendly.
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

import { type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";

// ── Types ─────────────────────────────────────────────────────────────

export type GlowEdgeSide = "top" | "right" | "bottom" | "left";

export interface GlowBeam {
  /** Which edge the beam travels along. */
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
  // Beam base — position is set per-edge via inline style.
  beamTop: {
    position: "absolute",
    top: "0",
    left: "0",
    height: "2px",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
  },
  beamBottom: {
    position: "absolute",
    bottom: "0",
    left: "0",
    height: "2px",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
  },
  beamLeft: {
    position: "absolute",
    left: "0",
    top: "0",
    width: "2px",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
  },
  beamRight: {
    position: "absolute",
    right: "0",
    top: "0",
    width: "2px",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
  },
  // Animation name classes. Each beam travels from one end to the other;
  // the clip layer hides overflow. We use a large translate value so the
  // beam fully exits regardless of container size.
  animRight: {
    animationName: {
      from: { transform: "translateX(-100%)" },
      to: { transform: "translateX(100vw)" },
    },
  },
  animLeft: {
    animationName: {
      from: { transform: "translateX(100vw)" },
      to: { transform: "translateX(-100%)" },
    },
  },
  animDown: {
    animationName: {
      from: { transform: "translateY(-100%)" },
      to: { transform: "translateY(100vh)" },
    },
  },
  animUp: {
    animationName: {
      from: { transform: "translateY(100vh)" },
      to: { transform: "translateY(-100%)" },
    },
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

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      style={{ borderRadius: `${radius}px`, ...style }}
    >
      <div className={styles.clip} style={{ borderRadius: `${radius}px` }}>
        {beams.map((beam, i) => {
          const {
            edge,
            from,
            to,
            width = 60,
            thickness = 2,
            duration = 3000,
            delay = 0,
            reverse = false,
          } = beam;

          const isHorizontal = edge === "top" || edge === "bottom";
          const gradient = isHorizontal
            ? `linear-gradient(to right, transparent, ${from}, ${to}, transparent)`
            : `linear-gradient(to bottom, transparent, ${from}, ${to}, transparent)`;

          // Pick the position class and animation class.
          const posClass =
            edge === "top" ? styles.beamTop :
            edge === "bottom" ? styles.beamBottom :
            edge === "left" ? styles.beamLeft :
            styles.beamRight;

          const animClass =
            isHorizontal
              ? (reverse ? styles.animLeft : styles.animRight)
              : (reverse ? styles.animUp : styles.animDown);

          const beamStyle: CSSProperties = {
            background: gradient,
            animationDuration: `${duration}ms`,
            animationDelay: `${delay}ms`,
          };

          if (isHorizontal) {
            beamStyle.width = `${width}px`;
            beamStyle.height = `${thickness}px`;
          } else {
            beamStyle.height = `${width}px`;
            beamStyle.width = `${thickness}px`;
          }

          return (
            <div
              key={i}
              className={[posClass, animClass].join(" ")}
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
