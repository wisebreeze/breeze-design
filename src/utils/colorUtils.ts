/**
 * Breeze Design — MD3-style color scheme generator.
 *
 * A single accent seed expands into a Material Design 3 / Material You
 * style tonal scheme without adding any runtime dependency:
 *
 *   1. The seed is converted to OKLCH. Its hue/chroma seeds the "primary"
 *      tonal palette, and related palettes (secondary, tertiary, neutral,
 *      neutral-variant) are derived the same way Material's palettes are:
 *      secondary lower chroma, tertiary +60° hue, neutral/near-neutral gray
 *      tints that carry a hint of the seed hue.
 *   2. Each palette exposes a tone ramp where `tone` is the CIE L*
 *      lightness (0..100, so tone 40 == MD3 "tone 40"). Colors are gamut
 *      mapped into sRGB by reducing chroma at a fixed lightness and hue.
 *      Status palettes (error, success, warning) use fixed seeds so they
 *      stay consistent across accent colors.
 *   3. Semantic color roles (`--breeze-color-primary`, `--breeze-color-on-
 *      primary`, `--breeze-color-surface-container`, `--breeze-color-outline`,
 *      ...) are assigned the MD3 light/dark tones.
 *
 * The component-facing `--breeze-*` tokens in tokens.css are aliases of
 * these roles, so every Breeze component inherits the generated scheme.
 *
 * The generated values are CSS custom property maps ready to set on a
 * BreezeProvider wrapper (and mirrored onto <html> for portals).
 */

export type ColorSchemeMode = "light" | "dark";

/** CSS custom property map emitted for a scheme, keyed by `--breeze-color-*`. */
export type ColorScheme = Record<string, string>;

export interface BrandRamp {
  "--breeze-brand": string;
  "--breeze-brand-hover": string;
  "--breeze-brand-pressed": string;
  "--breeze-brand-soft": string;
  "--breeze-brand-stroke": string;
}

/** Fixed seeds for the extended status roles. */
const ERROR_SEED = "#b3261e";
const SUCCESS_SEED = "#16a34a";
const WARNING_SEED = "#ca7400";

function clamp(min: number, value: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function srgbToLinear(channel: number): number {
  return channel <= 0.04045
    ? channel / 12.92
    : Math.pow((channel + 0.055) / 1.055, 2.4);
}

function linearToSrgb(channel: number): number {
  return channel <= 0.0031308
    ? channel * 12.92
    : 1.055 * Math.pow(channel, 1 / 2.4) - 0.055;
}

function hexToRgb(hex: string): [number, number, number] {
  let clean = hex.trim().replace(/^#/, "");
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((ch) => ch + ch)
      .join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) =>
    Math.round(clamp(0, v, 1) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** sRGB hex -> OKLCH (Björn Ottosson's perceptual space). */
function hexToOklch(hex: string): { l: number; c: number; h: number } {
  const [r, g, b] = hexToRgb(hex).map(srgbToLinear) as [
    number,
    number,
    number,
  ];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bLab = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  let h = (Math.atan2(bLab, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { l: L, c: Math.hypot(a, bLab), h };
}

/** Unclamped linear sRGB for an OKLCH color. */
function oklchToLinearRgb(
  L: number,
  C: number,
  h: number,
): [number, number, number] {
  const rad = (h * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const b = C * Math.sin(rad);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function inGamut(rgb: [number, number, number]): boolean {
  const tolerance = 1e-4;
  return rgb.every((v) => v >= -tolerance && v <= 1 + tolerance);
}

/** Convert CIE L* lightness (0..100) to OKLab lightness for an achromatic gray. */
function toneToOklabL(tone: number): number {
  const fy = (tone + 16) / 116;
  const y =
    tone > 8 ? fy * fy * fy : 3 * (6 / 29) * (6 / 29) * (fy - 4 / 29);
  return Math.cbrt(clamp(0, y, 1));
}

/**
 * Resolve an OKLCH color at a given CIE L* tone, reducing chroma until it
 * fits in sRGB while preserving lightness and hue.
 */
function toneToHex(L: number, c: number, h: number): string {
  let rgb = oklchToLinearRgb(L, c, h);
  if (!inGamut(rgb)) {
    let lo = 0;
    let hi = c;
    for (let i = 0; i < 28; i++) {
      const mid = (lo + hi) / 2;
      rgb = oklchToLinearRgb(L, mid, h);
      if (inGamut(rgb)) lo = mid;
      else hi = mid;
    }
    rgb = oklchToLinearRgb(L, lo, h);
  }
  return rgbToHex(
    linearToSrgb(clamp(0, rgb[0], 1)),
    linearToSrgb(clamp(0, rgb[1], 1)),
    linearToSrgb(clamp(0, rgb[2], 1)),
  );
}

/** A tone ramp: `palette(40)` is the palette color at CIE L* 40. */
type TonalPalette = (tone: number) => string;

function createPalette(
  seedHex: string,
  options: {
    hueShift?: number;
    chromaScale?: number;
    chromaMax?: number;
  } = {},
): TonalPalette {
  const seed = hexToOklch(seedHex);
  const hue = (seed.h + (options.hueShift ?? 0) + 360) % 360;
  const chroma = Math.min(
    seed.c * (options.chromaScale ?? 1),
    options.chromaMax ?? 0.2,
  );
  return (tone: number) => toneToHex(toneToOklabL(tone), chroma, hue);
}

/** Fixed status palettes shared by every scheme. */
const errorPalette = createPalette(ERROR_SEED, { chromaMax: 0.18 });
const successPalette = createPalette(SUCCESS_SEED, { chromaMax: 0.16 });
const warningPalette = createPalette(WARNING_SEED, { chromaMax: 0.17 });

interface TonalPalettes {
  primary: TonalPalette;
  secondary: TonalPalette;
  tertiary: TonalPalette;
  neutral: TonalPalette;
  neutralVariant: TonalPalette;
  error: TonalPalette;
  success: TonalPalette;
  warning: TonalPalette;
}

function createPalettes(seedHex: string): TonalPalettes {
  return {
    primary: createPalette(seedHex, { chromaMax: 0.2 }),
    secondary: createPalette(seedHex, { chromaScale: 0.34, chromaMax: 0.07 }),
    tertiary: createPalette(seedHex, { hueShift: 60, chromaMax: 0.16 }),
    neutral: createPalette(seedHex, { chromaScale: 0.1, chromaMax: 0.012 }),
    neutralVariant: createPalette(seedHex, {
      chromaScale: 0.25,
      chromaMax: 0.03,
    }),
    error: errorPalette,
    success: successPalette,
    warning: warningPalette,
  };
}

type RoleToneMap = Record<string, [keyof TonalPalettes, number]>;

/** MD3 light-scheme role assignments (role -> [palette, tone]). */
const LIGHT_ROLES: RoleToneMap = {
  primary: ["primary", 40],
  onPrimary: ["primary", 100],
  primaryContainer: ["primary", 90],
  onPrimaryContainer: ["primary", 10],
  inversePrimary: ["primary", 80],

  secondary: ["secondary", 40],
  onSecondary: ["secondary", 100],
  secondaryContainer: ["secondary", 90],
  onSecondaryContainer: ["secondary", 10],

  tertiary: ["tertiary", 40],
  onTertiary: ["tertiary", 100],
  tertiaryContainer: ["tertiary", 90],
  onTertiaryContainer: ["tertiary", 10],

  error: ["error", 40],
  onError: ["error", 100],
  errorContainer: ["error", 90],
  onErrorContainer: ["error", 10],

  success: ["success", 40],
  onSuccess: ["success", 100],
  successContainer: ["success", 90],
  onSuccessContainer: ["success", 10],

  warning: ["warning", 40],
  onWarning: ["warning", 100],
  warningContainer: ["warning", 90],
  onWarningContainer: ["warning", 10],

  surface: ["neutral", 98],
  surfaceDim: ["neutral", 87],
  surfaceBright: ["neutral", 98],
  surfaceContainerLowest: ["neutral", 100],
  surfaceContainerLow: ["neutral", 96],
  surfaceContainer: ["neutral", 94],
  surfaceContainerHigh: ["neutral", 92],
  surfaceContainerHighest: ["neutral", 90],
  surfaceVariant: ["neutralVariant", 90],
  onSurface: ["neutral", 10],
  onSurfaceVariant: ["neutralVariant", 30],
  inverseSurface: ["neutral", 20],
  inverseOnSurface: ["neutral", 95],
  background: ["neutral", 98],
  onBackground: ["neutral", 10],
  outline: ["neutralVariant", 50],
  outlineVariant: ["neutralVariant", 80],
  shadow: ["neutral", 0],
  scrim: ["neutral", 0],
  surfaceTint: ["primary", 40],
};

/** MD3 dark-scheme role assignments (role -> [palette, tone]). */
const DARK_ROLES: RoleToneMap = {
  primary: ["primary", 80],
  onPrimary: ["primary", 20],
  primaryContainer: ["primary", 30],
  onPrimaryContainer: ["primary", 90],
  inversePrimary: ["primary", 40],

  secondary: ["secondary", 80],
  onSecondary: ["secondary", 20],
  secondaryContainer: ["secondary", 30],
  onSecondaryContainer: ["secondary", 90],

  tertiary: ["tertiary", 80],
  onTertiary: ["tertiary", 20],
  tertiaryContainer: ["tertiary", 30],
  onTertiaryContainer: ["tertiary", 90],

  error: ["error", 80],
  onError: ["error", 20],
  errorContainer: ["error", 30],
  onErrorContainer: ["error", 90],

  success: ["success", 80],
  onSuccess: ["success", 20],
  successContainer: ["success", 30],
  onSuccessContainer: ["success", 90],

  warning: ["warning", 80],
  onWarning: ["warning", 20],
  warningContainer: ["warning", 30],
  onWarningContainer: ["warning", 90],

  surface: ["neutral", 6],
  surfaceDim: ["neutral", 6],
  surfaceBright: ["neutral", 24],
  surfaceContainerLowest: ["neutral", 4],
  surfaceContainerLow: ["neutral", 10],
  surfaceContainer: ["neutral", 12],
  surfaceContainerHigh: ["neutral", 17],
  surfaceContainerHighest: ["neutral", 22],
  surfaceVariant: ["neutralVariant", 30],
  onSurface: ["neutral", 90],
  onSurfaceVariant: ["neutralVariant", 80],
  inverseSurface: ["neutral", 90],
  inverseOnSurface: ["neutral", 20],
  background: ["neutral", 6],
  onBackground: ["neutral", 90],
  outline: ["neutralVariant", 60],
  outlineVariant: ["neutralVariant", 30],
  shadow: ["neutral", 0],
  scrim: ["neutral", 0],
  surfaceTint: ["primary", 80],
};

function kebab(role: string): string {
  return role.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`);
}

function cssVarName(role: string): string {
  return `--breeze-color-${kebab(role)}`;
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex).map((v) => Math.round(v * 255)) as [
    number,
    number,
    number,
  ];
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Generate the complete Breeze color scheme (MD3-style semantic roles)
 * from one accent seed and a light/dark mode.
 */
export function generateColorScheme(
  accentHex: string,
  mode: ColorSchemeMode,
): ColorScheme {
  const palettes = createPalettes(accentHex);
  const roles = mode === "dark" ? DARK_ROLES : LIGHT_ROLES;
  const scheme: ColorScheme = {};
  for (const [role, [paletteName, tone]] of Object.entries(roles)) {
    scheme[cssVarName(role)] = palettes[paletteName](tone);
  }
  return scheme;
}

/**
 * Generate the legacy brand ramp from a single accent color.
 *
 * Kept for backwards compatibility with consumers that read the five
 * `--breeze-brand*` variables directly. The values now come from the same
 * tonal palette as `generateColorScheme`, so they match the full scheme.
 */
export function generateBrandRamp(
  accentHex: string,
  mode: "light" | "dark",
): BrandRamp {
  const palettes = createPalettes(accentHex);
  if (mode === "dark") {
    const brand = palettes.primary(80);
    return {
      "--breeze-brand": brand,
      "--breeze-brand-hover": palettes.primary(86),
      "--breeze-brand-pressed": palettes.primary(91),
      "--breeze-brand-soft": rgba(brand, 0.14),
      "--breeze-brand-stroke": rgba(brand, 0.3),
    };
  }
  const brand = palettes.primary(40);
  return {
    "--breeze-brand": brand,
    "--breeze-brand-hover": palettes.primary(34),
    "--breeze-brand-pressed": palettes.primary(28),
    "--breeze-brand-soft": rgba(brand, 0.1),
    "--breeze-brand-stroke": rgba(brand, 0.35),
  };
}
