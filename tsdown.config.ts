import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "tsdown";

// TypeScript 7 emits declarations with a native binary that writes to the OS
// temp folder first. On Windows that folder can reject directory creation for
// the binary, so keep the scratch directory inside the project instead.
if (process.platform === "win32") {
  const scratch = join(process.cwd(), "node_modules", ".dts-tmp");
  mkdirSync(scratch, { recursive: true });
  process.env.TMPDIR = scratch;
  process.env.TMP = scratch;
  process.env.TEMP = scratch;
}

export default defineConfig({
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
