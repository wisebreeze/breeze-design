import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";

export default defineConfig(
  {
    ignores: ["dist/**", "demo/dist/**", "demo/**/node_modules/**", "changelogs/**"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: { ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // `_`-prefixed arguments are intentionally unused.
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      // Date formatting restores placeholder literals with NUL sentinels.
      "no-control-regex": "off",
      // These hit stable refs or deliberately scoped callbacks; flagging them
      // would force churn without changing behaviour.
      "react-hooks/exhaustive-deps": "off",
    },
  },
  {
    // File-list plumbing in Upload passes file descriptors around generically.
    files: ["src/Upload.tsx"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
  {
    // Chart-style demo helpers accept loosely-typed sample data.
    files: ["demo/src/demos/components/{Flex,Grid}.tsx"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
  {
    files: ["**/*.config.{ts,js}", "demo/vite.config.ts"],
    languageOptions: { globals: { ...globals.node } },
  },
);
