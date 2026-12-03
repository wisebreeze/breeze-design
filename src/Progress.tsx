/**
 * BreezeProgress — progress indicator (bar / circle / dashboard).
 *
 * Shares Spinner's SVG approach (stroke arc + faint track) and adds:
 *   - type: "line" (default) | "circle" | "dashboard"
 *   - status: "normal" | "active" (barber-pole) | "success" | "exception"
 *     — also derived automatically when percent reaches 100
 *   - indeterminate: looping animation when the completion is unknown
 *     (e.g. installing). Line shows a sweeping band; circle / dashboard
 *     show a short arc that orbits the track.
 *   - strokeColor / trailColor overrides, or a { from, to } gradient
 *   - segments: split a single bar into coloured milestones
 *   - steps: render the track as N gapped cells that fill one by one
 *   - value position: inside the bar, next to it, above the circle, or free
 *   - showInfo / format to customise or hide the value label
 *
 * Line bars have a soft gradient track filled edge-to-edge as percent
 * grows; circles start at 12 o'clock and sweep clockwise (dashboard opens
 * the bottom gap and is centred on it).
 */

import { type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { CheckmarkRegular, DismissRegular } from "./icons";

export type ProgressType = "line" | "circle" | "dashboard";
export type ProgressStatus = "normal" | "active" | "success" | "exception";
export type ProgressStrokeLinecap = "round" | "butt" | "square";
export type ProgressValuePosition = "inside" | "outside" | "above" | "below";

export interface ProgressSegment {
  percent: number;
  color?: string;
}

export interface ProgressGradient {
  from: string;
  to: string;
}

export interface ProgressProps {
  /** Completion 0–100. Values outside are clamped. Ignored when indeterminate. */
  percent?: number;
  type?: ProgressType;
  /** Visual state; "success" is implied at 100%. Default normal. */
  status?: ProgressStatus;
  /**
   * Indeterminate mode: the completion is unknown (e.g. an install in
   * progress). The bar shows a looping sweep; the circle / dashboard
   * shows a short arc that orbits the track. Overrides percent / status.
   */
  indeterminate?: boolean;
  /** Bar/gap thickness in px. Default 8 (circle default 6). */
  strokeWidth?: number;
  /** Circle / dashboard diameter in px. Default 120. */
  size?: number;
  strokeColor?: string | ProgressGradient;
  trailColor?: string;
  /** Split the bar into coloured milestones (line only). */
  segments?: ProgressSegment[];
  /** Render the track as N gapped cells (line only). */
  steps?: number;
  /** Where the value label sits (line: inside/outside; circle: above/below/inline-ish). */
  valuePosition?: ProgressValuePosition;
  /** Gap in px between the bar and an outside label. Default 8. */
  valueGap?: number;
  showInfo?: boolean;
  format?: (percent: number) => ReactNode;
  strokeLinecap?: ProgressStrokeLinecap;
  className?: string;
  style?: CSSProperties;
}

const DASH_OFFSET = 90; // dashboard keeps the gap at the bottom

const clamp = (n: number) => Math.min(100, Math.max(0, n));

const useStyles = makeStyles({
  root: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    width: "100%",
    fontFamily: breeze.font.family,
  },
  rootVertical: { flexDirection: "column" },

  // ── Line bar ──
  track: {
    position: "relative",
    flex: "1",
    minWidth: "0",
    width: "100%",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.surface2,
    overflow: "hidden",
  },
  stepsRow: {
    display: "flex",
    flex: "1",
    minWidth: "0",
    gap: "4px",
  },
  stepCell: {
    flex: "1",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.surface2,
    overflow: "hidden",
  },
  stepFill: {
    height: "100%",
    borderRadius: breeze.radius.full,
    overflow: "hidden",
    transitionProperty: "width, visibility",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
  },
  bar: {
    position: "absolute",
    inset: "0 auto 0 0",
    borderRadius: breeze.radius.full,
    overflow: "hidden",
    transitionProperty: "width",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
  },
  segmentsRow: {
    position: "absolute",
    inset: "0",
    display: "flex",
    borderRadius: breeze.radius.full,
    overflow: "hidden",
  },
  segment: {
    position: "relative",
    overflow: "hidden",
  },
  segmentFill: {
    height: "100%",
    overflow: "hidden",
    transitionProperty: "width, visibility",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
  },
  // Active / exception march a marquee inside the fill: a wide band sweeps
  // left to right on the brand colour. Paired with `overflow: hidden` on the
  // fill so the band appears to grow out of the left edge and exit right.
  marching: {
    position: "absolute",
    inset: "0",
    backgroundImage: `linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.10) 18%, rgba(255,255,255,0.55) 50%, rgba(255,255,255,0.10) 82%, transparent 100%)`,
    animationName: {
      "0%": { transform: "translateX(-100%)" },
      "100%": { transform: "translateX(100%)" },
    },
    animationDuration: "2.4s",
    animationTimingFunction: breeze.ease.standard,
    animationIterationCount: "infinite",
    pointerEvents: "none",
  },
  // Indeterminate line: a short band sweeps across the track, growing then
  // shrinking so it reads as "something is happening" without a value.
  indetBar: {
    position: "absolute",
    top: "0",
    bottom: "0",
    width: "40%",
    borderRadius: breeze.radius.full,
    animationName: {
      "0%": { left: "-40%", right: "100%" },
      "50%": { left: "30%", right: "30%" },
      "100%": { left: "100%", right: "-40%" },
    },
    animationDuration: "1.6s",
    animationTimingFunction: breeze.ease.standard,
    animationIterationCount: "infinite",
  },
  // Indeterminate circle / dashboard: a short arc orbits the track.
  indetArc: {
    transformOrigin: "center",
    animationName: {
      "0%": { transform: "rotate(0deg)" },
      "100%": { transform: "rotate(360deg)" },
    },
    animationDuration: "1.2s",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
  },
  valueInside: {
    position: "absolute",
    top: "0",
    bottom: "0",
    display: "flex",
    alignItems: "center",
    fontSize: breeze.text.xs,
    fontWeight: breeze.weight.semibold,
    whiteSpace: "nowrap",
    pointerEvents: "none",
    transitionProperty: "left, right, color",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
  },
  valueText: {
    fontSize: breeze.text.sm,
    color: breeze.color.text,
    whiteSpace: "nowrap",
    flexShrink: 0,
  },
  valueExceptional: { color: breeze.color.danger },

  // ── Circle / dashboard ──
  circleWrap: {
    position: "relative",
    display: "inline-flex",
    flexShrink: 0,
  },
  circleCenter: {
    position: "absolute",
    inset: "0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
  },
  circleValue: {
    fontSize: breeze.text.lg,
    fontWeight: breeze.weight.semibold,
    color: breeze.color.text,
    lineHeight: 1.1,
  },
  // Ring slices animate dash length while sweeping and fade out once empty.
  arc: {
    transitionProperty: "stroke-dasharray, stroke, opacity",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
  },
});

function gradientId(seed: string) {
  return `breeze-progress-${seed}`;
}

function resolveStatus(status: ProgressStatus, percent: number): ProgressStatus {
  if (status !== "normal") return status;
  return percent >= 100 ? "success" : "normal";
}

function statusColor(status: ProgressStatus): string {
  if (status === "success") return breeze.color.success;
  if (status === "exception") return breeze.color.danger;
  return breeze.color.brand;
}

export function Progress({
  percent = 0,
  type = "line",
  status = "normal",
  indeterminate = false,
  strokeWidth,
  size = 120,
  strokeColor,
  trailColor,
  segments,
  steps,
  valuePosition,
  valueGap = 8,
  showInfo = true,
  format,
  strokeLinecap = "round",
  className,
  style,
}: ProgressProps) {
  const styles = useStyles();
  const pct = clamp(percent);
  const state = resolveStatus(status, pct);
  const color = stateColorValue(state, strokeColor);
  const trail = trailColor ?? breeze.color.surface2;

  if (type === "line") {
    return (
      <LineProgress
        pct={pct}
        state={state}
        indeterminate={indeterminate}
        strokeWidth={strokeWidth ?? 8}
        gradient={typeof strokeColor === "string" ? undefined : strokeColor}
        solidColor={typeof strokeColor === "string" ? strokeColor : undefined}
        trail={trail}
        segments={segments}
        steps={steps}
        valuePosition={valuePosition ?? "outside"}
        valueGap={valueGap}
        showInfo={showInfo}
        format={format}
        rounded={strokeLinecap === "round"}
        className={className}
        style={style}
        styles={styles}
        color={color}
      />
    );
  }

  return (
    <CircleProgress
      pct={pct}
      state={state}
      indeterminate={indeterminate}
      dashboard={type === "dashboard"}
      size={size}
      strokeWidth={strokeWidth ?? (type === "dashboard" ? 8 : 6)}
      gradient={typeof strokeColor === "string" ? undefined : strokeColor}
      solidColor={typeof strokeColor === "string" ? strokeColor : undefined}
      trail={trail}
      segments={segments}
      steps={steps}
      valuePosition={valuePosition ?? "inside"}
      valueGap={valueGap}
      showInfo={showInfo}
      format={format}
      rounded={strokeLinecap === "round"}
      className={className}
      style={style}
      styles={styles}
      color={color}
    />
  );
}

function stateColorValue(state: ProgressStatus, strokeColor: ProgressProps["strokeColor"]) {
  return typeof strokeColor === "string" ? strokeColor : statusColor(state);
}

interface BarProps {
  pct: number;
  state: ProgressStatus;
  indeterminate: boolean;
  strokeWidth: number;
  gradient?: ProgressGradient;
  solidColor?: string;
  trail: string;
  segments?: ProgressSegment[];
  steps?: number;
  valuePosition: ProgressValuePosition;
  valueGap: number;
  showInfo: boolean;
  format?: (percent: number) => ReactNode;
  rounded: boolean;
  className?: string;
  style?: CSSProperties;
  styles: ReturnType<typeof useStyles>;
  color: string;
}

interface CircleProps extends BarProps {
  dashboard: boolean;
  size: number;
}

function renderValue(pct: number, state: ProgressStatus, format: ProgressProps["format"], showInfo: boolean) {
  if (!showInfo) return null;
  if (format) return format(pct);
  if (state === "success") return <CheckmarkRegular fontSize={14} />;
  if (state === "exception") return <DismissRegular fontSize={14} />;
  return `${Math.round(pct)}%`;
}

function LineProgress({
  pct, state, indeterminate, strokeWidth, gradient, solidColor, trail, segments, steps,
  valuePosition, valueGap, showInfo, format, rounded, className, style, styles, color,
}: BarProps) {
  const fill = solidColor ?? color;
  const value = renderValue(pct, state, format, showInfo);
  const radius = rounded ? breeze.radius.full : "0";
  const isExceptional = state === "exception";
  const showMarch = state === "active" || isExceptional;

  const fillStyle = (w: number, c: string): CSSProperties => ({
    width: `${w}%`,
    backgroundColor: c,
    borderRadius: radius,
  });

  // Indeterminate: a short band sweeps across the track. No value label.
  if (indeterminate) {
    return (
      <div
        className={[styles.root, className].filter(Boolean).join(" ")}
        style={style}
      >
        <div
          className={styles.track}
          style={{ height: `${strokeWidth}px`, backgroundColor: trail, borderRadius: radius, overflow: "hidden" }}
        >
          <div
            className={styles.indetBar}
            style={gradient
              ? { backgroundImage: `linear-gradient(90deg, ${gradient.from}, ${gradient.to})` }
              : { backgroundColor: fill }}
          />
        </div>
      </div>
    );
  }

  // Steps: N gapped cells. Cell k fills fully for k < floor progress and
  // partially for the in-progress cell, so 3/5 reads as three solid cells.
  if (steps && steps > 0) {
    const filled = (pct / 100) * steps;
    return (
      <div className={[styles.root, className].filter(Boolean).join(" ")} style={valuePosition === "inside" ? { position: "relative" } : style}>
        <div className={styles.stepsRow}>
          {Array.from({ length: steps }, (_, i) => {
            const cellPct = clamp((filled - i) * 100);
            return (
              <div key={i} className={styles.stepCell} style={{ height: `${strokeWidth}px` }}>
                <div
                  className={styles.stepFill}
                  style={{
                    ...fillStyle(cellPct, fill),
                    // Hidden cells skip the width transition, so the fill only
                    // animates once the previous cell has finished growing —
                    // forward that reads left-to-right, reverse right-to-left.
                    visibility: cellPct === 0 ? "hidden" : "visible",
                  }}
                >
                  {showMarch && <span className={styles.marching} />}
                </div>
              </div>
            );
          })}
        </div>
        {valuePosition === "outside" && value && <span className={[styles.valueText, isExceptional && styles.valueExceptional].filter(Boolean).join(" ")}>{value}</span>}
        {valuePosition === "inside" && value && (
          <span className={styles.valueInside} style={{ right: "4px" }}>{value}</span>
        )}
      </div>
    );
  }

  return (
    <div
      className={[styles.root, valuePosition === "inside" ? undefined : className].filter(Boolean).join(" ")}
      style={valuePosition === "inside" ? style : { gap: `${valueGap}px`, ...style }}
    >
      <div className={styles.track} style={{ height: `${strokeWidth}px`, backgroundColor: trail, borderRadius: radius }}>
        {segments && segments.length > 0 ? (
          <div className={styles.segmentsRow}>
            {(() => {
              // Each segment fills by the fraction of the current percent that
              // falls inside it, so the bar tracks the exact value rather than
              // snapping whole milestones on.
              let start = 0;
              return segments.map((s, i) => {
                const segStart = start;
                start += s.percent;
                const filled = clamp(((pct - segStart) / s.percent) * 100);
                return (
                  <div key={i} className={styles.segment} style={{ width: `${s.percent}%`, backgroundColor: trail }}>
                    <div
                      className={styles.segmentFill}
                      style={{
                        width: `${filled}%`,
                        backgroundColor: s.color ?? breeze.color.brand,
                        // Same as steps: an untouched segment stays hidden so
                        // its grow/pop transition starts only when reached.
                        visibility: filled === 0 ? "hidden" : "visible",
                      }}
                    />
                  </div>
                );
              });
            })()}
          </div>
        ) : (
          <div
            className={styles.bar}
            style={gradient
              ? { ...fillStyle(pct, "transparent"), backgroundImage: `linear-gradient(90deg, ${gradient.from}, ${gradient.to})` }
              : fillStyle(pct, fill)}
          >
            {showMarch && <span className={styles.marching} />}
          </div>
        )}
        {valuePosition === "inside" && value && (
          <span
            className={styles.valueInside}
            style={{
              // Right-aligned to the fill edge so the label rides on the brand
              // fill in white; near the end the edge would leave the bar, so
              // it switches to the outer edge with the normal text colour.
              ...(pct >= 90
                ? { right: "8px", color: breeze.color.text }
                : { left: `max(8px, calc(${pct}% - 46px))`, color: breeze.color.textOnBrand }),
            }}
          >
            {value}
          </span>
        )}
      </div>
      {valuePosition === "outside" && value && (
        <span className={[styles.valueText, isExceptional && styles.valueExceptional].filter(Boolean).join(" ")} style={{ minWidth: "34px" }}>
          {value}
        </span>
      )}
    </div>
  );
}

function CircleProgress({
  pct, state, indeterminate, dashboard, size, strokeWidth, gradient, solidColor, trail, segments, steps,
  valuePosition, valueGap, showInfo, format, rounded, className, style, styles, color,
}: CircleProps) {
  const px = size;
  const radius = (px - strokeWidth * 2) / 2;
  const cx = px / 2;
  const cy = px / 2;

  // The arc spans `span` of a full turn (75% for a dashboard). Slices are laid
  // out along that span with a `gap` of dead space between them — round caps
  // would overshoot the slice ends otherwise, turning each one into a dot.
  const dash = Boolean(dashboard);
  const span = dash ? 0.75 : 1;
  const total = 2 * Math.PI * radius;
  const rotate = DASH_OFFSET + (dash ? 45 : 0);
  const cap: ProgressStrokeLinecap = rounded ? "round" : "butt";
  // Round caps bleed strokeWidth/2 past each end of a dash; subtract that from
  // both sides so a slice still ends exactly where it should.
  const capBleed = cap === "round" && strokeWidth > 0 ? strokeWidth / 2 / total : 0;
  const parts = segments && segments.length > 0 ? segments.length : steps && steps > 0 ? steps : 0;
  // Minimum slice length so tiny segments keep a readable dash; the gap just
  // has to leave room for it inside each slice's share of the span.
  const minSlice = 0.06;
  const gap = parts > 0 ? Math.min(0.02 + capBleed * 2, Math.max(span / parts - minSlice, 0)) : 0;

  const gid = gradientId(state === "exception" ? "err" : "ok");
  const stroke = gradient ? `url(#${gid})` : solidColor ?? color;

  // Arc geometry shared by the trail and every slice.
  const arcProps = {
    cx, cy, r: radius, fill: "none" as const, strokeWidth,
    transform: `rotate(${rotate} ${cx} ${cy})`,
    strokeLinecap: cap,
  };

  // Indeterminate: a short arc orbits the track. No value label.
  if (indeterminate) {
    // Arc length as a fraction of the span (≈25% of the visible track).
    const arcFrac = 0.25;
    const arcLen = Math.max(total * span * arcFrac - capBleed * 2 * total, 0);
    return (
      <div
        className={[styles.root, styles.rootVertical, className].filter(Boolean).join(" ")}
        style={{ width: "auto", ...style }}
      >
        <div className={styles.circleWrap} style={{ width: px, height: px }}>
          <svg width={px} height={px} viewBox={`0 0 ${px} ${px}`} aria-hidden="true">
            {gradient && (
              <defs>
                <linearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={gradient.from} />
                  <stop offset="100%" stopColor={gradient.to} />
                </linearGradient>
              </defs>
            )}
            {/* Trail */}
            <circle
              {...arcProps}
              stroke={trail}
              strokeDasharray={`${Math.max(total * span - capBleed * 2 * total, 0)} ${total}`}
              strokeDashoffset={-total * capBleed}
            />
            {/* Orbiting arc */}
            <circle
              className={styles.indetArc}
              {...arcProps}
              stroke={stroke}
              strokeDasharray={`${arcLen} ${total}`}
              strokeDashoffset={-total * capBleed}
            />
          </svg>
        </div>
      </div>
    );
  }

  let slices: { start: number; length: number; color?: string; fill: number }[];
  if (segments && segments.length > 0) {
    // Rescale declared widths to the arc span (minus the gap space) so the
    // slices always close the ring exactly.
    const declared = segments.reduce((a, s) => a + s.percent, 0) || 100;
    const usable = span - gap * segments.length;
    let at = gap / 2;
    slices = segments.map((s) => {
      const length = (s.percent / declared) * usable;
      const sliceStart = at;
      at += length + gap;
      const value = clamp((pct - (sliceStart / span) * 100) / ((length / span) * 100));
      return { start: sliceStart, length, color: s.color, fill: value };
    });
  } else if (steps && steps > 0) {
    const unit = (span - gap * steps) / steps;
    const reached = (pct / 100) * steps;
    slices = Array.from({ length: steps }, (_, i) => ({
      start: gap / 2 + i * (unit + gap),
      length: unit,
      fill: clamp(reached - i),
    }));
  } else {
    slices = [{ start: 0, length: span, fill: pct / 100 }];
  }

  const value = renderValue(pct, state, format, showInfo);

  const gapPx = valueGap;
  const inline = valuePosition === "inside" || valuePosition === "above" || valuePosition === "below";

  return (
    <div
      className={[styles.root, styles.rootVertical, className].filter(Boolean).join(" ")}
      style={{ width: "auto", gap: `${gapPx}px`, ...style }}
    >
      {valuePosition === "above" && value && (
        <span className={[styles.circleValue, state === "exception" && styles.valueExceptional].filter(Boolean).join(" ")}>{value}</span>
      )}
      <div className={styles.circleWrap} style={{ width: px, height: px }}>
        <svg width={px} height={px} viewBox={`0 0 ${px} ${px}`} aria-hidden="true">
          {gradient && (
            <defs>
              <linearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={gradient.from} />
                <stop offset="100%" stopColor={gradient.to} />
              </linearGradient>
            </defs>
          )}
          {/* Trail: one continuous track over the arc span. */}
          <circle
            {...arcProps}
            stroke={trail}
            strokeDasharray={`${Math.max(total * span - capBleed * 2 * total, 0)} ${total}`}
            strokeDashoffset={-total * capBleed}
          />
          {slices.map((s, i) => (
            <circle
              key={i}
              className={styles.arc}
              {...arcProps}
              // A slice that progress hasn't reached is marked by its trail
              // segment, not by a stub of colour (a round cap would render the
              // stub as a dot).
              style={{ opacity: s.fill > 0 ? 1 : 0 }}
              stroke={s.color ?? stroke}
              strokeDasharray={`${Math.max(total * (s.length - capBleed * 2) * s.fill, 0)} ${total}`}
              strokeDashoffset={-total * s.start}
            />
          ))}
        </svg>
        {valuePosition === "inside" && value && (
          <div className={styles.circleCenter}>
            <span className={[styles.circleValue, state === "exception" && styles.valueExceptional].filter(Boolean).join(" ")}>{value}</span>
          </div>
        )}
      </div>
      {valuePosition === "below" && value && (
        <span className={[styles.circleValue, state === "exception" && styles.valueExceptional].filter(Boolean).join(" ")}>{value}</span>
      )}
      {!inline && value && (
        <span className={[styles.valueText, state === "exception" && styles.valueExceptional].filter(Boolean).join(" ")}>{value}</span>
      )}
    </div>
  );
}
