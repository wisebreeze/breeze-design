import { defineConfig } from "tsdown";
import { extractStyles } from "./scripts/extract-styles.mjs";

export default defineConfig({
  // Compile-time extraction shares the runtime compiler and emits optional
  // dist/compile-time/* assets plus the inlined tokens module before bundling.
  plugins: [
    {
      name: "breeze-style-extract",
      buildStart: async () => {
        await extractStyles();
      },
    },
  ],
  // TypeScript 7 always emits declarations through its native compiler, which
  // the dts plugin still labels experimental. Nothing to act on per build.
  suppressWarnings: [/TypeScript Go is experimental/],

  // Single self-contained entry — no hashed shared chunks, no CSS imports.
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

  // Self-contained entries: no hashed shared chunks to manage or import.
  outputOptions: { codeSplitting: false },

  // Rolldown prints a per-hook timing table on every build; it is noise for
  // a single-entry library build.
  inputOptions: {
    checks: { bundlerTimings: false },
  },

  // Peer deps and runtime deps are provided by the consumer — never bundle
  // them into the output.
  deps: {
    neverBundle: ["react", "react-dom", "react/jsx-runtime"],
  },
});
