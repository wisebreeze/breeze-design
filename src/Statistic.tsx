/**
 * BreezeStatistic — display a single statistic value with animation.
 *
 * Shows a title, a large numeric value, and optional prefix/suffix. When the
 * value prop changes, the displayed number eases from the previous value to
 * the new one using requestAnimationFrame (an antd-style count-up). While
 * `loading` is true, a Skeleton block stands in for the value so the layout
 * does not jump when data arrives.
 *
 * The value can be a number or a numeric string; `precision` rounds the
 * animated display, `groupSeparator` inserts thousand separators, and
 * `formatter` lets the caller fully own the rendered string (e.g. currency
 * symbols, unit conversion) while still benefiting from the count-up tween.
 */

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { Skeleton } from "./Skeleton";

// ── Types ─────────────────────────────────────────────────────────────

export interface StatisticProps {
  /** Numeric value to display. Accepts number or numeric string. */
  value?: number | string;
  /** Title/label above the value. */
  title?: ReactNode;
  /** Node rendered before the value (e.g. "¥", an icon). */
  prefix?: ReactNode;
  /** Node rendered after the value (e.g. "%", "k"). */
  suffix?: ReactNode;
  /** Decimal places to show. Default 0. */
  precision?: number;
  /** Thousands separator. Default ",". Set "" to disable. */
  groupSeparator?: string;
  /** Decimal separator. Default ".". */
  decimalSeparator?: string;
  /** Animation duration in ms. Default 1000. Set 0 to disable. */
  duration?: number;
  /** Easing function name. Default "cubic-bezier(0.22, 1, 0.36, 1)". */
  easing?: string;
  /** Show a Skeleton placeholder for the value. */
  loading?: boolean;
  /** Custom formatter; receives the rounded number, returns a string.
   *  When provided, groupSeparator/decimalSeparator/precision are ignored. */
  formatter?: (value: number) => string;
  /** Value text alignment. Default "left". */
  align?: "left" | "center" | "right";
  /** Font size scale. Default "md". */
  size?: "sm" | "md" | "lg";
  /** Override the value colour (e.g. brand/success/danger). */
  valueStyle?: CSSProperties;
  className?: string;
  style?: CSSProperties;
}

// ── Helpers ───────────────────────────────────────────────────────────

const DEFAULT_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

function toNumber(v: number | string | undefined): number {
  if (v === undefined || v === null || v === "") return 0;
  const n = typeof v === "number" ? v : parseFloat(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

/** Insert group separators into the integer part. */
function withGroups(intPart: string, sep: string): string {
  if (!sep) return intPart;
  // Handle negative sign.
  const neg = intPart.startsWith("-");
  const digits = neg ? intPart.slice(1) : intPart;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  return (neg ? "-" : "") + grouped;
}

/** Format a number with precision, group and decimal separators. */
function formatNumber(
  n: number,
  precision: number,
  groupSep: string,
  decimalSep: string,
): string {
  const fixed = Math.abs(n) < 1e-12 ? (0).toFixed(precision) : n.toFixed(precision);
  const [intPart, fracPart] = fixed.split(".");
  const intStr = withGroups(intPart, groupSep);
  return fracPart !== undefined ? `${intStr}${decimalSep}${fracPart}` : intStr;
}

// ── Styles ────────────────────────────────────────────────────────────

const sizeMap = {
  sm: { value: breeze.text.xl, title: breeze.text.xs },
  md: { value: breeze.text.xxxl, title: breeze.text.sm },
  lg: { value: "48px", title: breeze.text.base },
} as const;

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
  title: {
    color: breeze.color.text2,
    fontWeight: breeze.weight.normal,
    lineHeight: 1.4,
  },
  valueRow: {
    display: "flex",
    alignItems: "baseline",
    gap: "4px",
    flexWrap: "wrap",
    color: breeze.color.text,
    fontWeight: breeze.weight.semibold,
    lineHeight: 1.2,
    fontVariantNumeric: "tabular-nums",
  },
  prefix: {
    fontSize: "0.6em",
    fontWeight: breeze.weight.medium,
    color: breeze.color.text2,
  },
  suffix: {
    fontSize: "0.5em",
    fontWeight: breeze.weight.normal,
    color: breeze.color.text2,
  },
});

// ── Count-up hook ─────────────────────────────────────────────────────

/** Tween a number from its previous value to the target using rAF. */
function useCountUp(target: number, duration: number, easing: string): number {
  const [display, setDisplay] = useState(target);
  const fromRef = useRef(target);
  const startRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (duration <= 0) {
      setDisplay(target);
      fromRef.current = target;
      return;
    }
    fromRef.current = display;
    startRef.current = null;

    // Parse a cubic-bezier(a,b,c,d) string into a solver; fall back to a
    // simple ease-out if the string is not parseable.
    const ease = parseEasing(easing);

    const tick = (now: number) => {
      if (startRef.current === null) startRef.current = now;
      const elapsed = now - startRef.current;
      const t = Math.min(elapsed / duration, 1);
      const eased = ease(t);
      const current = fromRef.current + (target - fromRef.current) * eased;
      setDisplay(current);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setDisplay(target);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, duration, easing]);

  return display;
}

/** Build an easing function from a CSS easing string. Supports
 *  cubic-bezier(a,b,c,d) and the named easings linear/ease/ease-out. */
function parseEasing(easing: string): (t: number) => number {
  const cb = easing.match(/cubic-bezier\(([^)]+)\)/);
  if (cb) {
    const [a, b, c, d] = cb[1].split(",").map((s) => parseFloat(s.trim()));
    if ([a, b, c, d].every((n) => Number.isFinite(n))) {
      return makeCubicBezier(a, b, c, d);
    }
  }
  if (easing === "linear") return (t) => t;
  if (easing === "ease-out") return (t) => 1 - Math.pow(1 - t, 3);
  return (t) => 1 - Math.pow(1 - t, 3);
}

/** Evaluate a cubic-bezier curve at t∈[0,1] via Newton-Raphson. */
function makeCubicBezier(p1x: number, p1y: number, p2x: number, p2y: number) {
  const cx = 3 * p1x;
  const bx = 3 * (p2x - p1x) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * p1y;
  const by = 3 * (p2y - p1y) - cy;
  const ay = 1 - cy - by;

  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;

  return (t: number) => {
    // Solve sampleX(t)=given via Newton, then return sampleY.
    let x = t;
    for (let i = 0; i < 8; i++) {
      const current = sampleX(x) - t;
      if (Math.abs(current) < 1e-6) return sampleY(x);
      const dx = sampleDX(x);
      if (Math.abs(dx) < 1e-6) break;
      x -= current / dx;
    }
    // Fallback: bisection.
    let lo = 0;
    let hi = 1;
    x = t;
    for (let i = 0; i < 24; i++) {
      const mid = sampleX(x);
      if (Math.abs(mid - t) < 1e-6) return sampleY(x);
      if (t > mid) lo = x;
      else hi = x;
      x = (lo + hi) / 2;
    }
    return sampleY(x);
  };
}

// ── Component ─────────────────────────────────────────────────────────

export function Statistic({
  value,
  title,
  prefix,
  suffix,
  precision = 0,
  groupSeparator = ",",
  decimalSeparator = ".",
  duration = 1000,
  easing = DEFAULT_EASING,
  loading = false,
  formatter,
  align = "left",
  size = "md",
  valueStyle,
  className,
  style,
}: StatisticProps) {
  const styles = useStyles();
  const target = toNumber(value);
  const display = useCountUp(target, duration, easing);

  const rendered = formatter
    ? formatter(display)
    : formatNumber(display, precision, groupSeparator, decimalSeparator);

  const sizeTokens = sizeMap[size];

  const alignStyle: CSSProperties =
    align === "center"
      ? { alignItems: "center", textAlign: "center" as const }
      : align === "right"
        ? { alignItems: "flex-end", textAlign: "right" as const }
        : { alignItems: "flex-start", textAlign: "left" as const };

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      style={{ ...alignStyle, ...style }}
    >
      {title !== undefined && (
        <div className={styles.title} style={{ fontSize: sizeTokens.title }}>
          {title}
        </div>
      )}
      <div className={styles.valueRow} style={{ fontSize: sizeTokens.value }}>
        {prefix && <span className={styles.prefix}>{prefix}</span>}
        {loading ? (
          <Skeleton width={80} height={size === "lg" ? 44 : size === "sm" ? 24 : 32} />
        ) : (
          <span style={valueStyle}>{rendered}</span>
        )}
        {suffix && <span className={styles.suffix}>{suffix}</span>}
      </div>
    </div>
  );
}
