/**
 * Breeze Style Engine — framework-agnostic atomic CSS-in-JS.
 *
 * Use this entry from Vue, Svelte, Solid or vanilla TypeScript. React users
 * can import "@breeze-design/react/style/react" for the hook-based adapter.
 * Both compile-time extraction and runtime compilation share the core
 * compiler in ./resolve.
 */

export {
  configureEngine,
  createDOMRenderer,
  createSSRRenderer,
  DOMRenderer,
  SSRRenderer,
  getDefaultRenderer,
  getEngineConfig,
  keyframes,
  makeResetStyles,
  makeStaticStyles,
  makeStyles,
  mergeClasses,
  mergeClassNames,
  registerPrecompiledStyles,
  setDefaultRenderer,
} from "./renderer.ts";
export type {
  DOMRendererOptions,
  EngineConfig,
  StyleInsertionFactory,
} from "./renderer.ts";
export {
  camelToKebab,
  mergeClassNames as joinClassNames,
  resolveResetStyles,
  resolveStaticStyles,
  resolveStyles,
  ruleToCSS,
  rulesToCSS,
  sortRules,
} from "./resolve.ts";
export type { ResolveOptions } from "./resolve.ts";
export { shorthands } from "./shorthands.ts";
export { stableStringify, styleSignature } from "./signature.ts";
export { STYLE_BUCKET_ORDER } from "./types.ts";
export type {
  AtomicClassInfo,
  CompiledRule,
  CompiledSheet,
  Direction,
  KeyframesObject,
  StyleBucketName,
  StyleObject,
  StylePrimitive,
  StyleRenderOptions,
  StyleRenderer,
  StylesBySlots,
  StyleValue,
} from "./types.ts";

import {
  makeStyles as coreMakeStyles,
  type StyleInsertionFactory,
} from "./renderer.ts";
import type { Direction, StyleRenderOptions, StylesBySlots } from "./types.ts";

/**
 * Build a small framework-neutral hook from a style sheet definition.
 * Call the returned function with `{ dir, renderer }` whenever a component
 * renders; memoize it in your framework's reactivity/computed primitive.
 *
 * @example Vue
 * const useStyles = createStylesHook({ root: { color: "red" } });
 * const styles = computed(() => useStyles({ dir: "ltr" }));
 */
export function createStylesHook<Slots extends string | number>(
  styles: StylesBySlots<Slots>,
  factory?: StyleInsertionFactory,
): (options?: StyleRenderOptions & { dir?: Direction }) => Record<Slots, string> {
  return coreMakeStyles(styles, factory);
}
