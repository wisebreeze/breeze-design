/**
 * Breeze Design — color math for ColorPicker.
 *
 * Internal color model is HSVA (hue 0–360, saturation/value/alpha 0–1),
 * which maps naturally to the SV plane + hue bar + alpha bar UI. HEX and
 * RGB are derived views for the input fields.
 *
 * All conversions are pure and allocation-light; the picker calls them on
 * every pointer move so they must stay cheap.
 */

export interface BreezeColor {
  /** Hue 0–360. */
  h: number;
  /** Saturation 0–1. */
  s: number;
  /** Brightness / value 0–1. */
  v: number;
  /** Alpha 0–1. */
  a: number;
}

export interface BreezeGradientStop {
  color: BreezeColor;
  /** Stop position 0–100 (percent). */
  position: number;
}

export type BreezeColorValue =
  | { type: "solid"; color: BreezeColor }
  | { type: "gradient"; stops: BreezeGradientStop[]; angle: number };

export type BreezeColorFormat = "hex" | "hsb" | "rgb";

// ── Color value with convenience methods ──────────────────────────────
//
// BreezeColorValue is the raw data model (HSV). The helpers below add
// .toHex() / .toRgb() / .toCss() etc. directly on the value object so
// consumers don't need to import separate conversion functions. The
// methods are non-enumerable so they don't show up in JSON.stringify
// or for...in loops, keeping the value serialisable.

/** RGB triplet (0–255 each). */
export interface BreezeRgb {
  r: number;
  g: number;
  b: number;
}

/** Methods available on a solid color value created via createColorValue. */
export interface BreezeSolidValueMethods {
  /** Hex string, e.g. "#3b82f6". Alpha is ignored (use toRgba for alpha). */
  toHex(): string;
  /** RGB triplet { r, g, b } (0–255). */
  toRgb(): BreezeRgb;
  /** CSS rgb() or rgba() string, e.g. "rgb(59,130,246)" / "rgba(59,130,246,0.5)". */
  toRgbString(): string;
  /** CSS string: hex when opaque, rgba() when alpha < 1. */
  toCss(): string;
  /** HSB string, e.g. "hsb(210, 70%, 90%)". */
  toHsbString(): string;
}

/** Methods available on a gradient color value. */
export interface BreezeGradientValueMethods {
  /** CSS linear-gradient(...) string. */
  toCss(): string;
}

/** Solid value with convenience methods. */
export interface BreezeSolidValue extends BreezeSolidValueMethods {
  type: "solid";
  color: BreezeColor;
}

/** Gradient value with convenience methods. */
export interface BreezeGradientValue extends BreezeGradientValueMethods {
  type: "gradient";
  stops: BreezeGradientStop[];
  angle: number;
}

/** A color value (solid or gradient) with toCss/toHex/toRgb methods. */
export type BreezeColorValueWithMethods = BreezeSolidValue | BreezeGradientValue;

// ── HSV <-> RGB ──────────────────────────────────────────────────────

export function hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number } {
  const c = v * s;
  const hp = (h % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0, g = 0, b = 0;
  if (hp >= 0 && hp < 1) { r = c; g = x; }
  else if (hp < 2) { r = x; g = c; }
  else if (hp < 3) { g = c; b = x; }
  else if (hp < 4) { g = x; b = c; }
  else if (hp < 5) { r = x; b = c; }
  else { r = c; b = x; }
  const m = v - c;
  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

export function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

// ── RGB <-> HEX ──────────────────────────────────────────────────────

export function rgbToHex(r: number, g: number, b: number): string {
  const to2 = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${to2(r)}${to2(g)}${to2(b)}`;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  let c = hex.trim().replace(/^#/, "");
  if (c.length === 3) c = c.split("").map((x) => x + x).join("");
  if (c.length === 8) c = c.slice(0, 6);
  if (c.length !== 6 || !/^[0-9a-fA-F]{6}$/.test(c)) return null;
  return {
    r: parseInt(c.slice(0, 2), 16),
    g: parseInt(c.slice(2, 4), 16),
    b: parseInt(c.slice(4, 6), 16),
  };
}

/** Parse a hex string (#rgb, #rrggbb, or #rrggbbaa) into a BreezeColor.
 *  When an explicit `alpha` argument is provided it overrides any alpha
 *  encoded in the hex; otherwise the hex's aa suffix is used (default 1). */
export function hexToColor(hex: string, alpha?: number): BreezeColor | null {
  let c = hex.trim().replace(/^#/, "");
  if (c.length === 3) c = c.split("").map((x) => x + x).join("");
  // Extract alpha from 8-digit hex (#rrggbbaa) when no explicit alpha
  // argument was passed.
  let hexAlpha: number | undefined;
  if (c.length === 8) {
    hexAlpha = parseInt(c.slice(6, 8), 16) / 255;
    c = c.slice(0, 6);
  }
  const rgb = hexToRgb(`#${c}`);
  if (!rgb) return null;
  const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
  // Explicit alpha argument overrides hex-encoded alpha; otherwise use
  // the hex's aa suffix, defaulting to 1 for 6-digit hex.
  const finalAlpha = alpha !== undefined ? alpha : (hexAlpha ?? 1);
  return { h: hsv.h, s: hsv.s, v: hsv.v, a: finalAlpha };
}

// ── CSS output ───────────────────────────────────────────────────────

export function colorToCss(c: BreezeColor): string {
  const { r, g, b } = hsvToRgb(c.h, c.s, c.v);
  if (c.a >= 1) return rgbToHex(r, g, b);
  return `rgba(${r}, ${g}, ${b}, ${round(c.a)})`;
}

export function colorToHex(c: BreezeColor): string {
  const { r, g, b } = hsvToRgb(c.h, c.s, c.v);
  const base = rgbToHex(r, g, b);
  // Append 2-digit alpha hex when the color is not fully opaque, so the
  // hex string round-trips with the alpha slider (#rrggbbaa format).
  if (c.a >= 1) return base;
  const aHex = Math.round(c.a * 255).toString(16).padStart(2, "0");
  return `${base}${aHex}`;
}

export function colorToRgbString(c: BreezeColor): string {
  const { r, g, b } = hsvToRgb(c.h, c.s, c.v);
  return c.a >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${round(c.a)})`;
}

export function colorToHsbString(c: BreezeColor): string {
  const h = Math.round(c.h);
  const s = Math.round(c.s * 100);
  const v = Math.round(c.v * 100);
  return c.a >= 1 ? `hsb(${h}, ${s}%, ${v}%)` : `hsba(${h}, ${s}%, ${v}%, ${round(c.a)})`;
}

// ── Gradient CSS ─────────────────────────────────────────────────────

export function gradientToCss(g: { stops: BreezeGradientStop[]; angle: number }): string {
  const parts = g.stops
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((s) => `${colorToCss(s.color)} ${round(s.position)}%`);
  return `linear-gradient(${g.angle}deg, ${parts.join(", ")})`;
}

// ── Value CSS (solid or gradient) ────────────────────────────────────

export function valueToCss(v: BreezeColorValue): string {
  return v.type === "solid" ? colorToCss(v.color) : gradientToCss(v);
}

// ── Equality ─────────────────────────────────────────────────────────

export function colorEquals(a: BreezeColor, b: BreezeColor): boolean {
  return a.h === b.h && a.s === b.s && a.v === b.v && a.a === b.a;
}

// ── Helpers ──────────────────────────────────────────────────────────

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/** Checkerboard background for the alpha slider / preview, so transparency
 *  is visible. Returns a CSS background string. */
export function checkerboardCss(): string {
  return "repeating-conic-gradient(#d9d9d9 0% 25%, #ffffff 0% 50%) 50% / 10px 10px";
}

// ── Gradient sampling ────────────────────────────────────────────────

/**
 * Sample the color of a gradient at a given position (0–100).
 *
 * Finds the two stops bracketing `position`, converts both to RGB,
 * linearly interpolates, and converts back to HSV. Interpolating in RGB
 * (not HSV) avoids hue-band jumps when the endpoints have different hues.
 * If `position` is before the first / after the last stop, that edge
 * stop's color is returned (CSS gradient clamps to the nearest stop).
 */
export function sampleGradient(stops: BreezeGradientStop[], position: number): BreezeColor {
  if (stops.length === 0) return { h: 0, s: 0, v: 1, a: 1 };
  const sorted = stops.slice().sort((a, b) => a.position - b.position);
  if (position <= sorted[0].position) return { ...sorted[0].color };
  if (position >= sorted[sorted.length - 1].position) return { ...sorted[sorted.length - 1].color };
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (position >= a.position && position <= b.position) {
      const t = (position - a.position) / (b.position - a.position);
      const ra = hsvToRgb(a.color.h, a.color.s, a.color.v);
      const rb = hsvToRgb(b.color.h, b.color.s, b.color.v);
      const r = Math.round(ra.r + (rb.r - ra.r) * t);
      const g = Math.round(ra.g + (rb.g - ra.g) * t);
      const bl = Math.round(ra.b + (rb.b - ra.b) * t);
      const al = a.color.a + (b.color.a - a.color.a) * t;
      const hsv = rgbToHsv(r, g, bl);
      return { h: hsv.h, s: hsv.s, v: hsv.v, a: al };
    }
  }
  return { ...sorted[sorted.length - 1].color };
}

// ── Factory: color value with methods ─────────────────────────────────

/**
 * Create a color value that carries .toHex() / .toRgb() / .toCss() etc.
 * directly on the object, so consumers don't need to import separate
 * conversion functions.
 *
 * @example
 * const v = createColorValue({ type: "solid", color: { h: 210, s: 0.7, v: 0.9, a: 1 } });
 * v.toHex();        // "#3b82f6"
 * v.toRgb();        // { r: 59, g: 130, b: 246 }
 * v.toRgbString();  // "rgb(59, 130, 246)"
 * v.toCss();        // "#3b82f6"
 *
 * const g = createColorValue({ type: "gradient", angle: 90, stops: [...] });
 * g.toCss();        // "linear-gradient(90deg, ...)"
 */
export function createColorValue(value: BreezeColorValue): BreezeColorValueWithMethods {
  if (value.type === "solid") {
    // Create a fresh object so we never mutate the caller's value (which
    // may be React state). Methods are non-enumerable so the object stays
    // JSON-serialisable.
    const solid = {
      type: "solid" as const,
      color: { ...value.color },
    };
    Object.defineProperties(solid, {
      toHex: { value: () => colorToHex(solid.color), enumerable: false, configurable: true },
      toRgb: { value: () => hsvToRgb(solid.color.h, solid.color.s, solid.color.v), enumerable: false, configurable: true },
      toRgbString: { value: () => colorToRgbString(solid.color), enumerable: false, configurable: true },
      toCss: { value: () => colorToCss(solid.color), enumerable: false, configurable: true },
      toHsbString: { value: () => colorToHsbString(solid.color), enumerable: false, configurable: true },
    });
    return solid as BreezeSolidValue;
  }
  const grad = {
    type: "gradient" as const,
    angle: value.angle,
    stops: value.stops.map((s) => ({ ...s, color: { ...s.color } })),
  };
  Object.defineProperty(grad, "toCss", {
    value: () => gradientToCss(grad),
    enumerable: false,
    configurable: true,
  });
  return grad as BreezeGradientValue;
}
