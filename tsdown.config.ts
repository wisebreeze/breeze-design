import { defineConfig } from "tsdown";

export default defineConfig({
  // TypeScript 7 always emits declarations through its native compiler, which
  // the dts plugin still labels experimental. Nothing to act on per build.
  suppressWarnings: [/TypeScript Go is experimental/],

  // Entry point — the barrel export in src/index.ts
  entry: ["src/index.ts"],

  // Output both ESM (for Vite/Webpack/Rollup) and CJS (for Node/Jest/SSR)
  format: ["esm", "cjs"],

  // Emit .d.ts declarations so consumers get types without the source.
  dts: true,

  // Wipe dist/ before each build.
  clean: true,

  // Source maps are opt-in for consumers; skip them in the published build.
  sourcemap: false,

  // Match the library tsconfig target instead of down-levelling to the
  // tool's default.
  target: "es2022",

  // Keep the CJS entry as index.cjs and the ESM entry as index.js so the
  // package.json exports map stays valid.
  outExtensions: ({ format }) => ({
    js: format === "cjs" ? ".cjs" : ".js",
  }),

  // Rolldown prints a per-hook timing table on every build; it is noise for
  // a single-entry library build.
  inputOptions: {
    checks: { bundlerTimings: false },
  },

  // Peer deps and runtime deps are provided by the consumer — never bundle
  // them into the output.
  deps: {
    neverBundle: ["react", "react-dom", "react/jsx-runtime", "@griffel/react"],
  },
});
