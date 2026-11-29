/**
 * Breeze Design — token constants for makeStyles.
 *
 * These mirror the CSS custom properties in tokens.css so that makeStyles
 * rules can reference typed values instead of raw strings. When a token
 * needs to adapt to light/dark, use the CSS variable (var(--breeze-*))
 * directly in the style object instead of the constant.
 */

export const breeze = {
  color: {
    brand: "var(--breeze-brand)",
    brandHover: "var(--breeze-brand-hover)",
    brandPressed: "var(--breeze-brand-pressed)",
    brandSoft: "var(--breeze-brand-soft)",
    brandStroke: "var(--breeze-brand-stroke)",
    bg: "var(--breeze-bg)",
    surface: "var(--breeze-surface)",
    surface2: "var(--breeze-surface-2)",
    card: "var(--breeze-card)",
    cardHover: "var(--breeze-card-hover)",
    elevated: "var(--breeze-elevated)",
    stroke: "var(--breeze-stroke)",
    strokeStrong: "var(--breeze-stroke-strong)",
    text: "var(--breeze-text)",
    text2: "var(--breeze-text-2)",
    text3: "var(--breeze-text-3)",
    textOnBrand: "var(--breeze-text-on-brand)",
    success: "var(--breeze-success)",
    successSoft: "var(--breeze-success-soft)",
    warning: "var(--breeze-warning)",
    warningSoft: "var(--breeze-warning-soft)",
    danger: "var(--breeze-danger)",
    dangerHover: "var(--breeze-danger-hover)",
    dangerPressed: "var(--breeze-danger-pressed)",
    dangerSoft: "var(--breeze-danger-soft)",
    accent: "var(--breeze-accent)",
    accentSoft: "var(--breeze-accent-soft)",
  },
  font: {
    family: "var(--breeze-font)",
    mono: "var(--breeze-font-mono)",
  },
  space: {
    xs: "var(--breeze-space-xs)",
    sm: "var(--breeze-space-sm)",
    md: "var(--breeze-space-md)",
    lg: "var(--breeze-space-lg)",
    xl: "var(--breeze-space-xl)",
    xxl: "var(--breeze-space-2xl)",
  },
  radius: {
    sm: "var(--breeze-radius-sm)",
    md: "var(--breeze-radius-md)",
    lg: "var(--breeze-radius-lg)",
    full: "var(--breeze-radius-full)",
  },
  text: {
    xs: "var(--breeze-text-xs)",
    sm: "var(--breeze-text-sm)",
    base: "var(--breeze-text-base)",
    md: "var(--breeze-text-md)",
    lg: "var(--breeze-text-lg)",
    xl: "var(--breeze-text-xl)",
    xxl: "var(--breeze-text-2xl)",
    xxxl: "var(--breeze-text-3xl)",
  },
  weight: {
    normal: "var(--breeze-weight-normal)",
    medium: "var(--breeze-weight-medium)",
    semibold: "var(--breeze-weight-semibold)",
    bold: "var(--breeze-weight-bold)",
  },
  shadow: {
    sm: "var(--breeze-shadow-sm)",
    md: "var(--breeze-shadow-md)",
    lg: "var(--breeze-shadow-lg)",
  },
  duration: {
    fast: "var(--breeze-duration-fast)",
    normal: "var(--breeze-duration-normal)",
    slow: "var(--breeze-duration-slow)",
  },
  ease: {
    standard: "var(--breeze-ease)",
    out: "var(--breeze-ease-out)",
  },
} as const;
