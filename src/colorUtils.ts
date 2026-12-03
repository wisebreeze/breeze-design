/**
 * Breeze Design — color ramp generator.
 *
 * Takes a single accent hex and derives the full brand token family
 * (brand, hover, pressed, soft, stroke) for the current theme mode.
 * Inspired by Material Design 3's tonal palette idea: one seed color
 * generates a family of related tones via HSL lightness shifts.
 *
 * The generated values are CSS custom property strings ready to set
 * on the BreezeProvider wrapper div, overriding the defaults in
 * tokens.css.
 */

export interface BrandRamp {
  "--breeze-brand": string;
  "--breeze-brand-hover": string;
  "--breeze-brand-pressed": string;
  "--breeze-brand-soft": string;
  "--breeze-brand-stroke": string;
}

interface HSL { h: number; s: number; l: number; }

function hexToHsl(hex: string): HSL {
  const cleaned = hex.replace("#", "");
  const r = parseInt(cleaned.slice(0, 2), 16) / 255;
  const g = parseInt(cleaned.slice(2, 4), 16) / 255;
  const b = parseInt(cleaned.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { h, s: s * 100, l: l * 100 };
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (v: number) =>
    Math.round((v + m) * 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const c = hex.replace("#", "");
  return {
    r: parseInt(c.slice(0, 2), 16),
    g: parseInt(c.slice(2, 4), 16),
    b: parseInt(c.slice(4, 6), 16),
  };
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Generate the brand ramp from a single accent color.
 *
 * Light mode: the accent is used as-is for brand; hover/pressed are
 * darker tones. Soft and stroke are low-opacity tints.
 *
 * Dark mode: the accent is lightened for brand (so it pops on dark
 * backgrounds); hover is even lighter, pressed is slightly darker
 * than brand. Soft and stroke use the lightened accent at low opacity.
 */
export function generateBrandRamp(
  accentHex: string,
  mode: "light" | "dark",
): BrandRamp {
  const { h, s, l } = hexToHsl(accentHex);

  if (mode === "dark") {
    // Lighten the accent so it reads well on dark surfaces.
    const brandL = Math.min(l + 15, 72);
    const brand = hslToHex(h, s, brandL);
    const hover = hslToHex(h, s, Math.min(brandL + 8, 80));
    const pressed = hslToHex(h, s, Math.max(brandL - 8, 45));
    return {
      "--breeze-brand": brand,
      "--breeze-brand-hover": hover,
      "--breeze-brand-pressed": pressed,
      "--breeze-brand-soft": rgba(brand, 0.14),
      "--breeze-brand-stroke": rgba(brand, 0.30),
    };
  }

  // Light mode: use the accent directly, darken for hover/pressed.
  const brand = accentHex;
  const hover = hslToHex(h, s, Math.max(l - 10, 25));
  const pressed = hslToHex(h, s, Math.max(l - 18, 18));
  return {
    "--breeze-brand": brand,
    "--breeze-brand-hover": hover,
    "--breeze-brand-pressed": pressed,
    "--breeze-brand-soft": rgba(brand, 0.10),
    "--breeze-brand-stroke": rgba(brand, 0.35),
  };
}
