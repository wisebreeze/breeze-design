/**
 * BreezeProvider — theme + responsive provider for the Breeze design system.
 *
 * Wraps the app (or a subtree) and drives two independent context layers:
 *
 * 1. Theme (BreezeThemeContext)
 *    - mode: "light" / "dark" / "system" (resolved via prefers-color-scheme)
 *    - accentColor: a single hex seed. The provider generates the full MD3
 *      style tonal scheme (primary/secondary/tertiary/surfaces/outlines,
 *      light or dark tones) from it via OKLCH palettes, so every Breeze
 *      component follows the user's custom accent automatically.
 *
 * 2. Window size (BreezeWindowContext)
 *    - Tracks the viewport width and exposes a discrete bucket
 *      ("small" | "medium" | "large") plus the raw pixel width, so Breeze
 *      components can adapt their layout/density without each one spinning
 *      up its own resize listener. The bucket boundaries live in
 *      BREEZE_BREAKPOINTS and are mirrored on the wrapper as
 *      data-breeze-size="small|medium|large" so CSS can respond too.
 *
 * The two contexts are split on purpose: theme-only consumers don't
 * re-render on resize, and size-only consumers don't re-render on theme
 * flips.
 *
 * Sets data-breeze-theme + data-breeze-size on a wrapper div and injects
 * the generated `--breeze-color-*` role tokens as a stylesheet keyed on
 * data-breeze-accent. The component-facing `--breeze-*` tokens in
 * tokens.css are aliases of those roles.
 *
 * Usage:
 *   <BreezeProvider mode="system" accentColor="#0a6cff">
 *     <App />
 *   </BreezeProvider>
 */

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { generateColorScheme } from "./utils/colorUtils";

export type BreezeThemeMode = "light" | "dark" | "system";
export type BreezeResolvedTheme = "light" | "dark";

/**
 * Discrete window-size buckets for responsive Breeze components.
 *
 *   - "small"  : < 600px   — overlay sidebar, single-column, compact density
 *   - "medium" : 600–1023px — inline collapsed rail, standard density
 *   - "large"  : >= 1024px  — inline expanded, spacious density
 *
 * The 600px boundary matches App.tsx's NARROW sidebar breakpoint so the
 * provider's bucket and the shell's sidebar mode stay in sync. 1024px is
 * the common desktop "comfortable" threshold (iPad landscape, small laptop).
 */
export type BreezeWindowSize = "small" | "medium" | "large";

export const BREEZE_BREAKPOINTS = {
  /** Viewports strictly below this width are "small". */
  smallMax: 600,
  /** Viewports strictly below this width (and >= smallMax) are "medium". */
  mediumMax: 1024,
} as const;

interface BreezeThemeContextValue {
  mode: BreezeThemeMode;
  resolved: BreezeResolvedTheme;
  accentColor: string;
}

interface BreezeWindowContextValue {
  /** Discrete responsive bucket. */
  size: BreezeWindowSize;
  /** Raw viewport width in px (0 during SSR / before mount). */
  width: number;
}

const BreezeThemeContext = createContext<BreezeThemeContextValue | null>(null);
const BreezeWindowContext = createContext<BreezeWindowContextValue | null>(null);

const DEFAULT_ACCENT = "#0a6cff";

function systemPrefersDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function resolveWindowSize(width: number): BreezeWindowSize {
  if (width < BREEZE_BREAKPOINTS.smallMax) return "small";
  if (width < BREEZE_BREAKPOINTS.mediumMax) return "medium";
  return "large";
}

export interface BreezeProviderProps {
  mode?: BreezeThemeMode;
  /** Seed accent color (hex). The brand ramp is derived from this. */
  accentColor?: string;
  children: ReactNode;
}

export function BreezeProvider({
  mode = "system",
  accentColor = DEFAULT_ACCENT,
  children,
}: BreezeProviderProps) {
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const resolved: BreezeResolvedTheme = useMemo(() => {
    if (mode === "system") return systemDark ? "dark" : "light";
    return mode;
  }, [mode, systemDark]);

  // Normalise the accent hex into a compact key for the data-breeze-accent
  // attribute (lowercase, no #, padded to 6 digits).
  const accentKey = useMemo(() => {
    const clean = accentColor.replace("#", "").toLowerCase().padStart(6, "0");
    return clean;
  }, [accentColor]);

  // Generate the full MD3-style color scheme from the accent + resolved mode.
  // The result is injected via a <style> tag (keyed on data-breeze-accent)
  // rather than inline style, so the wrapper div's style attribute stays
  // short. Mirrors how Fluent UI applies its theme via a stylesheet.
  const schemeVars = useMemo(
    () => generateColorScheme(accentColor, resolved),
    [accentColor, resolved],
  );

  const schemeCss = useMemo(() => {
    const entries = Object.entries(schemeVars)
      .map(([k, v]) => `${k}: ${v};`)
      .join(" ");
    return `[data-breeze-accent="${accentKey}"]{${entries}}`;
  }, [schemeVars, accentKey]);

  // Mirror data-breeze-theme + data-breeze-accent onto <html> so
  // portal-rendered Breeze components (Menu, Dialog, etc. that mount on
  // document.body via createPortal and escape the wrapper div below)
  // still resolve the theme-scoped CSS variables from tokens.css and
  // the scheme roles injected via the <style> tag.
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.setAttribute("data-breeze-theme", resolved);
    root.setAttribute("data-breeze-accent", accentKey);
    return () => {
      root.removeAttribute("data-breeze-theme");
      root.removeAttribute("data-breeze-accent");
    };
  }, [resolved, accentKey]);

  // ── Window size tracking ──────────────────────────────────────────
  // rAF-throttled like App.tsx's sidebar resize handler: coalesce bursts
  // of resize events into one update per frame so dragging the window
  // edge doesn't flood React with renders.
  const [windowWidth, setWindowWidth] = useState(() =>
    typeof window === "undefined" ? 0 : window.innerWidth,
  );
  const resizeRaf = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onResize = () => {
      if (resizeRaf.current) cancelAnimationFrame(resizeRaf.current);
      resizeRaf.current = requestAnimationFrame(() => {
        resizeRaf.current = undefined;
        setWindowWidth(window.innerWidth);
      });
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (resizeRaf.current) cancelAnimationFrame(resizeRaf.current);
    };
  }, []);

  const windowSize = useMemo(
    () => resolveWindowSize(windowWidth),
    [windowWidth],
  );

  const themeValue = useMemo(
    () => ({ mode, resolved, accentColor }),
    [mode, resolved, accentColor],
  );

  const windowValue = useMemo<BreezeWindowContextValue>(
    () => ({ size: windowSize, width: windowWidth }),
    [windowSize, windowWidth],
  );

  return (
    <BreezeThemeContext.Provider value={themeValue}>
      <BreezeWindowContext.Provider value={windowValue}>
        <style>{schemeCss}</style>
        <div
          data-breeze-theme={resolved}
          data-breeze-size={windowSize}
          data-breeze-accent={accentKey}
          style={{ display: "contents" }}
        >
          {children}
        </div>
      </BreezeWindowContext.Provider>
    </BreezeThemeContext.Provider>
  );
}

/** Read the current Breeze theme inside a <BreezeProvider>. */
export function useBreezeTheme(): BreezeThemeContextValue {
  const ctx = useContext(BreezeThemeContext);
  if (!ctx) {
    throw new Error("useBreezeTheme must be used within a <BreezeProvider>");
  }
  return ctx;
}

/**
 * Read the current window size bucket + raw width inside a <BreezeProvider>.
 *
 * Components that only need the discrete bucket can destructure `{ size }`;
 * those that need pixel-precise decisions can also read `{ width }`. Because
 * this lives in its own context, it won't cause re-renders when the theme
 * or accent color changes.
 */
export function useBreezeWindowSize(): BreezeWindowContextValue {
  const ctx = useContext(BreezeWindowContext);
  if (!ctx) {
    throw new Error("useBreezeWindowSize must be used within a <BreezeProvider>");
  }
  return ctx;
}
