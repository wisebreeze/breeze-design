/**
 * Breeze Style Engine — compile-time extraction configuration.
 *
 * Customize this file to control static CSS generation and precompiled class
 * maps. CLI flags override the fields below:
 *   --prefix=... --dir=... --css=... --manifest=... --no-precompiled
 *
 * The compile-time extractor and the runtime engine share the same compiler
 * (src/style/resolve.ts), so enabling or disabling precompilation never
 * changes class names or visual output.
 */

export default {
  /** Glob patterns scanned for makeStyles calls. */
  include: ["src/**/*.{ts,tsx}"],
  /** Patterns excluded from scanning. */
  exclude: ["src/style/**"],
  /** Class name prefix; must match configureEngine({ prefix }) if changed. */
  prefix: "b",
  /** Compilation direction ("ltr" | "rtl"). */
  dir: "ltr",
  /** Prepend src/tokens.css to the generated stylesheet. */
  includeTokensCss: true,
  tokensCss: "src/tokens.css",
  /** Combined stylesheet path (tokens + all component rules). */
  cssOutput: "dist/compile-time/breeze.css",
  /** Generated signature -> class map consumed by the runtime. */
  manifestOutput: "dist/compile-time/precompiled.js",
  cjsManifestOutput: "dist/compile-time/precompiled.cjs",
  /** Inlined tokens module for automatic runtime injection. */
  tokensModule: "src/style/tokens.ts",
  /** Build report path. */
  reportOutput: "dist/compile-time/manifest.json",
  /** Write the precompiled class manifest. Disable with --no-precompiled. */
  precompiled: true,
  /** Extra identifiers available when evaluating style objects at build time. */
  globals: {},
};
