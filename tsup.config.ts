import { defineConfig } from "tsup";

export default defineConfig({
  // Entry point — the barrel export in src/index.ts
  entry: ["src/index.ts"],

  // Output both ESM (for Vite/Webpack/Rollup) and CJS (for Node/Jest/SSR)
  format: ["esm", "cjs"],

  // Generate .d.ts type declaration files alongside the JS output.
  // This is what lets consumers write TypeScript without needing the source.
  dts: true,

  // Clean the dist/ folder before each build
  clean: true,

  // Generate source maps for easier debugging in consumer projects
  sourcemap: false,

  // Keep the original file structure (preserves tree-shaking granularity)
  // instead of bundling everything into one file.
  splitting: false,

  // Externalize peer deps and runtime deps — consumers provide these.
  // Do NOT bundle them into the output.
  external: [
    "react",
    "react-dom",
    "react/jsx-runtime",
    "@griffel/react",
  ],
});
