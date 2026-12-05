/**
 * BreezeClock — analog clock dial for picking a time or showing one.
 *
 * A round dial with one hand per unit; each unit can be switched on
 * independently:
 *   - hour   : 12 positions round the rim (afternoon hours stay in the 12-23
 *              range when the current value is already PM)
 *   - minute : 60 ticks round the rim
 *   - second : same dial via the view tabs
 *
 * `numbers`: "all" draws ticks + 1..12, "numbers" removes the ticks and keeps
 * only the labels, "none" keeps only the ticks.
 *
 * Nesting (`nest="stopwatch"`): the dial reads 0-59 seconds (second hand
 * only) and a small 30-minute register sits below the centre, the way a
 * stopwatch carries its chronograph register; clicking it sets `minute`.
 *
 * Live mode (`readOnly`, optional `date`): hands show the given time (or a
 * ticking wall clock) and the second hand sweeps continuously.
 *
 * Usage:
 *   <Clock views={["hour", "minute"]} value={t} onChange={setT} />
 *   <Clock readOnly />
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

export type ClockView = "hour" | "minute" | "second";
/** "all" = ticks + 1..12 labels, "numbers" = labels only, "none" = ticks only. */
export type ClockNumbers = "all" | "numbers" | "none";
/**
 * "stopwatch": a small 30-minute counter dial below the centre, the way a
 * stopwatch carries its chronograph register; the main dial picks seconds.
 */
export type ClockNest = "stopwatch";

export interface ClockValue {
  hour: number;
  minute: number;
  second?: number;
}

export interface ClockProps {
  /** Units the dial edits. Default ["hour", "minute"]. */
  views?: ClockView[];
  /** Controlled value. */
  value?: ClockValue;
  /** Initial value when uncontrolled. Default 00:00:00. */
  defaultValue?: ClockValue;
  /** Called with the whole value after each edit. */
  onChange?: (value: ClockValue) => void;
  /** Controlled active unit (the outward-facing hand). */
  activeView?: ClockView;
  /** Fired when a unit tab is picked (only shown with more than one unit). */
  onActiveViewChange?: (view: ClockView) => void;
  /** Face marks: "all" (ticks + numbers), "numbers" (numbers only), "none"
   *  (ticks only). Default "all". */
  numbers?: ClockNumbers;
  /** Render the stopwatch layout: seconds face + 30-minute register. */
  nest?: ClockNest;
  /** Show a time instead of editing it. */
  readOnly?: boolean;
  /** Time source for readOnly; defaults to a live wall clock. */
  date?: Date;
  /** Dial diameter in px. Default 240. */
  size?: number;
  /** Colour of the hand being edited. Default brand. */
  accentColor?: string;
  /** Optional label under the centre dot. */
  center?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

const DEG = 360;
const TICK = 6;

function polar(radius: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: radius * Math.sin(rad), y: -radius * Math.cos(rad) };
}

function angleAt(cx: number, cy: number, x: number, y: number) {
  const a = (Math.atan2(x - cx, cy - y) * 180) / Math.PI;
  return (a + DEG) % DEG;
}

const useStyles = makeStyles({
  root: {
    display: "inline-flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "10px",
    fontFamily: breeze.font.family,
    userSelect: "none",
  },
  dial: {
    position: "relative",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.elevated,
    border: `1px solid ${breeze.color.stroke}`,
    boxShadow: breeze.shadow.sm,
    outline: "none",
    touchAction: "none",
    ":focus-visible": {
      outline: `2px solid ${breeze.color.brand}`,
      outlineOffset: "2px",
    },
  },
  interactive: { cursor: "crosshair" },
  tick: {
    position: "absolute",
    left: "50%",
    top: "5px",
    width: "1px",
    height: "6px",
    marginLeft: "-0.5px",
    backgroundColor: breeze.color.strokeStrong,
    transformOrigin: "50% var(--clock-tick-origin)",
    pointerEvents: "none",
  },
  tickMajor: { width: "1.5px", height: "10px", backgroundColor: breeze.color.text2 },
  num: {
    position: "absolute",
    left: "50%",
    top: "50%",
    width: "24px",
    marginLeft: "-12px",
    marginTop: "-9px",
    textAlign: "center",
    fontSize: "14px",
    lineHeight: "18px",
    fontWeight: breeze.weight.medium,
    color: breeze.color.text,
    pointerEvents: "none",
  },
  handLayer: {
    position: "absolute",
    inset: "0",
    pointerEvents: "none",
    transitionProperty: "transform",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.out,
  },
  hand: {
    position: "absolute",
    left: "50%",
    bottom: "50%",
    borderRadius: breeze.radius.full,
    transform: "translateX(-50%)",
  },
  dot: {
    position: "absolute",
    left: "50%",
    top: "50%",
    width: "10px",
    height: "10px",
    marginLeft: "-5px",
    marginTop: "-5px",
    borderRadius: breeze.radius.full,
  },
  center: {
    position: "absolute",
    left: "50%",
    top: "64%",
    transform: "translateX(-50%)",
    fontSize: breeze.text.xs,
    color: breeze.color.text3,
    whiteSpace: "nowrap",
    pointerEvents: "none",
  },
  tabs: { display: "inline-flex", gap: "6px" },
  tab: {
    padding: "2px 10px",
    borderRadius: breeze.radius.sm,
    border: `1px solid ${breeze.color.stroke}`,
    backgroundColor: "transparent",
    color: breeze.color.text2,
    fontFamily: breeze.font.family,
    fontSize: breeze.text.xs,
    cursor: "pointer",
  },
  tabActive: {
    backgroundColor: breeze.color.brandSoft,
    border: `1px solid ${breeze.color.brandStroke}`,
    color: breeze.color.brand,
  },
});

const LABEL: Record<ClockView, string> = { hour: "Hour", minute: "Minute", second: "Second" };

export function Clock({
  views = ["hour", "minute"],
  value,
  defaultValue = { hour: 0, minute: 0, second: 0 },
  onChange,
  activeView: activeProp,
  onActiveViewChange,
  numbers = "all",
  nest,
  readOnly = false,
  date,
  size = 240,
  accentColor,
  center,
  className,
  style,
}: ClockProps) {
  const styles = useStyles();
  const dialRef = useRef<HTMLDivElement>(null);
  const [inner, setInner] = useState<ClockValue>(defaultValue);
  const [innerView, setInnerView] = useState<ClockView>(views[0]);
  // Whether the last interaction was on the 30-minute register.
  const [onRegister, setOnRegister] = useState(false);
  // Last minute placed while dragging the minute hand, so a wrap across 0/59
  // can be turned into an hour carry instead of a jump back to 0.
  const lastMinuteRef = useRef<number | null>(null);

  const current = value ?? inner;
  const activeView = activeProp ?? (views.includes(innerView) ? innerView : views[0]);
  const accent = accentColor ?? breeze.color.brand;

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!readOnly || date) return;
    const id = window.setInterval(() => setNow(new Date()), 250);
    return () => window.clearInterval(id);
  }, [readOnly, date]);

  const time = readOnly
    ? (() => {
        const d = date ?? now;
        return { hour: d.getHours(), minute: d.getMinutes(), second: d.getSeconds() + d.getMilliseconds() / 1000 };
      })()
    : current;

  const setView = (v: ClockView) => {
    if (activeProp === undefined) setInnerView(v);
    onActiveViewChange?.(v);
  };

  const update = (patch: Partial<ClockValue>) => {
    const next = { ...current, ...patch };
    if (value === undefined) setInner(next);
    onChange?.(next);
  };

  const stopwatch = nest === "stopwatch";
  // The unit the main dial edits; the register below always edits minutes.
  const outerUnit: ClockView = stopwatch ? "second" : activeView;

  const radius = size / 2;
  // Stopwatch register: centred halfway between the main centre and the
  // dial's bottom edge.
  const subRadius = radius * 0.19;
  const subX = radius;
  const subY = radius + radius * 0.5;

  const pick = useCallback((e: { clientX: number; clientY: number }, locked?: "outer" | "register") => {
    const el = dialRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const angle = angleAt(cx, cy, e.clientX, e.clientY);

    // Stopwatch register: a 30-minute counter below the centre. A gesture
    // that starts inside it stays on it, so dragging the seconds hand across
    // does not hand control over mid-drag.
    if (stopwatch && locked !== "outer") {
      const subDist = Math.hypot(e.clientX - (r.left + subX), e.clientY - (r.top + subY));
      if (subDist <= subRadius) {
        setOnRegister(true);
        const subAngle = angleAt(r.left + subX, r.top + subY, e.clientX, e.clientY);
        // Labels start at 30 on top and count down clockwise to 0 (one turn
        // per 30 minutes): top = 30, 120deg = 20, 240deg = 10.
        update({ minute: (30 - Math.round(subAngle / 12)) % 30 });
        return;
      }
    }
    setOnRegister(false);

    if (outerUnit === "hour") {
      const h = Math.round(angle / 30) % 12;
      // Keep the 24h half: afternoon values stay in 12-23.
      update({ hour: h + (current.hour >= 12 ? 12 : 0) });
    } else if (outerUnit === "minute") {
      const m = Math.round(angle / TICK) % 60;
      // Dragging past 59 (or back past 0) carries into the hour, so 9:59 ->
      // a nudge right becomes 10:00 instead of wrapping to 9:00.
      if (lastMinuteRef.current !== null && m < 15 && lastMinuteRef.current > 45) {
        update({ hour: (current.hour + 1) % 24, minute: m });
      } else if (lastMinuteRef.current !== null && m > 45 && lastMinuteRef.current < 15) {
        update({ hour: (current.hour + 23) % 24, minute: m });
      } else {
        update({ minute: m });
      }
      lastMinuteRef.current = m;
    } else {
      // Stopwatch face is rotated half a turn: 0s sits where 6 is.
      const a = stopwatch ? angle + 180 : angle;
      update({ second: Math.round(a / TICK) % 60 });
    }
  }, [stopwatch, outerUnit, current.hour, subX, subY, subRadius]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (readOnly) return;
    const el = dialRef.current;
    if (!el) return;
    // Decide the target once, from where the press landed.
    const r = el.getBoundingClientRect();
    const inSub = stopwatch
      && Math.hypot(e.clientX - (r.left + subX), e.clientY - (r.top + subY)) <= subRadius;
    lastMinuteRef.current = null;
    pick(e, inSub ? "register" : "outer");
    el.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (readOnly || !(e.buttons & 1)) return;
    // Keep dragging whichever dial the press started on.
    pick(e, onRegister ? "register" : "outer");
  };

  // Hand angles: smaller units creep the hour/minute hands like a real
  // movement, and the second hand sweeps continuously in live mode.
  const hourDeg = ((time.hour % 12) + time.minute / 60) * 30;
  const minuteDeg = (time.minute + (time.second ?? 0) / 60) * TICK;
  const secondDeg = (time.second ?? 0) * TICK;
  const showSecond = views.includes("second") || readOnly || nest === "stopwatch" || time.second !== undefined;

  const handColor = (unit: ClockView) =>
    !readOnly && unit === outerUnit ? accent : breeze.color.text;
  const activeInner = !readOnly && onRegister;

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")} style={style}>
      <div
        ref={dialRef}
        className={[styles.dial, !readOnly && styles.interactive].filter(Boolean).join(" ")}
        style={{ width: size, height: size, "--clock-tick-origin": `${radius - 5}px` } as CSSProperties}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        tabIndex={readOnly ? -1 : 0}
        role={readOnly ? "img" : "slider"}
        aria-label={readOnly ? "Clock" : LABEL[onRegister && stopwatch ? "minute" : outerUnit]}
        aria-valuemin={0}
        aria-valuemax={outerUnit === "hour" ? 23 : 59}
        aria-valuenow={outerUnit === "hour" ? time.hour : outerUnit === "minute" ? time.minute : Math.round(time.second ?? 0)}
      >
        <div style={{ position: "absolute", inset: 0 }} aria-hidden="true">
          {numbers !== "numbers" && Array.from({ length: 60 }, (_, i) => (
            <span
              key={i}
              className={[styles.tick, i % 5 === 0 && styles.tickMajor].filter(Boolean).join(" ")}
              style={{ transform: `rotate(${i * TICK}deg)` }}
            />
          ))}
          {numbers !== "none" &&
            Array.from({ length: 12 }, (_, i) => {
              const n = i + 1;
              const p = polar(radius - 30, n * 30);
              return (
                <span key={n} className={styles.num} style={{ transform: `translate(${p.x}px, ${p.y}px)` }}>
                  {n}
                </span>
              );
            })}
        </div>

        {nest !== "stopwatch" && (
          <Hand deg={hourDeg} len={radius * 0.5} width={4} color={handColor("hour")} />
        )}
        {nest !== "stopwatch" && (
          <Hand deg={minuteDeg} len={radius * 0.74} width={3} color={handColor("minute")} />
        )}
        {showSecond && (
          <Hand
            deg={nest === "stopwatch" ? secondDeg + 180 : secondDeg}
            len={radius * 0.86}
            width={1.5}
            color={handColor("second")}
          />
        )}

        {stopwatch && (
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: subX - subRadius,
              top: subY - subRadius,
              width: subRadius * 2,
              height: subRadius * 2,
              borderRadius: breeze.radius.full,
              border: `1px solid ${activeInner ? breeze.color.brandStroke : breeze.color.stroke}`,
              // Translucent so the main dial (and its 6) reads through it.
              backgroundColor: activeInner ? breeze.color.brandSoft : "transparent",
              backdropFilter: "blur(1px)",
              WebkitBackdropFilter: "blur(1px)",
              transitionProperty: "background-color, border-color",
              transitionDuration: breeze.duration.fast,
            }}
          >
            {/* Register labels start at 30 on top, then 10 and 20 clockwise. */}
            {[
              { v: 30, deg: 0 },
              { v: 10, deg: 120 },
              { v: 20, deg: 240 },
            ].map(({ v, deg }) => {
              const lr = subRadius - 7;
              const p = polar(lr, deg);
              return (
                <span
                  key={v}
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "50%",
                    width: 12,
                    marginLeft: -6,
                    marginTop: -4,
                    textAlign: "center",
                    fontSize: 7,
                    lineHeight: "8px",
                    color: breeze.color.text2,
                    transform: `translate(${p.x}px, ${p.y}px)`,
                  }}
                >
                  {v}
                </span>
              );
            })}
            {/* 2.5-minute graduations (12 minor ticks around the 30-min dial) */}
            {Array.from({ length: 12 }, (_, i) => (
              <span
                key={i}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "2px",
                  width: 1,
                  height: 3,
                  marginLeft: -0.5,
                  backgroundColor: breeze.color.strokeStrong,
                  transformOrigin: `50% ${subRadius - 2}px`,
                  transform: `rotate(${i * 30}deg)`,
                }}
              />
            ))}
            {/* Register hand: 30 sits at 12 o'clock and counts down clockwise,
                so the angle inverts the label mapping used for clicks. */}
            <Hand
              deg={((30 - (time.minute % 30) - (time.second ?? 0) / 60) % 30) * 12}
              len={subRadius * 0.8}
              width={1.5}
              color={accent}
            />
            <span
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: 5,
                height: 5,
                marginLeft: -2.5,
                marginTop: -2.5,
                borderRadius: breeze.radius.full,
                backgroundColor: accent,
              }}
            />
          </div>
        )}

        <span className={styles.dot} style={{ backgroundColor: accent }} aria-hidden="true" />
        {center && <span className={styles.center}>{center}</span>}
      </div>

      {views.length > 1 && !readOnly && (
        <div className={styles.tabs} role="tablist">
          {views.map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={v === outerUnit}
              className={[styles.tab, v === outerUnit && styles.tabActive].filter(Boolean).join(" ")}
              onClick={() => {
                setOnRegister(false);
                setView(v);
              }}
            >
              {LABEL[v]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * A hand that always rotates the short way round. CSS transitions on a
 * wrapped 0-359deg value would sweep the long way (11 -> 1 jumps through
 * 180deg); keep an unwrapped angle and add the shortest signed delta on each
 * change, so the hand eases clockwise or counter-clockwise depending on which
 * path is shorter.
 */
function Hand({ deg, len, width, color }: { deg: number; len: number; width: number; color: string }) {
  const styles = useStyles();
  const [angle, setAngle] = useState(deg);
  const prev = useRef(deg);
  if (deg !== prev.current) {
    let delta = (deg - prev.current) % DEG;
    if (delta > DEG / 2) delta -= DEG;
    if (delta < -DEG / 2) delta += DEG;
    prev.current = deg;
    setAngle((a) => a + delta);
  }
  return (
    <div className={styles.handLayer} style={{ transform: `rotate(${angle}deg)` }} aria-hidden="true">
      <span className={styles.hand} style={{ width, height: len, backgroundColor: color }} />
    </div>
  );
}
