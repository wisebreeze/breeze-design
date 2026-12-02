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

export function hexToColor(hex: string, alpha = 1): BreezeColor | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
  return { h: hsv.h, s: hsv.s, v: hsv.v, a: alpha };
}

// ── CSS output ───────────────────────────────────────────────────────

export function colorToCss(c: BreezeColor): string {
  const { r, g, b } = hsvToRgb(c.h, c.s, c.v);
  if (c.a >= 1) return rgbToHex(r, g, b);
  return `rgba(${r}, ${g}, ${b}, ${round(c.a)})`;
}

export function colorToHex(c: BreezeColor): string {
  const { r, g, b } = hsvToRgb(c.h, c.s, c.v);
  return rgbToHex(r, g, b);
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
