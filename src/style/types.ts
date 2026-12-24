/**
 * Framework-agnostic atomic CSS engine types.
 *
 * The style authoring format mirrors Griffel's object syntax: camelCase CSS
 * properties, nested pseudo selectors, at-rules, CSS custom properties and
 * keyframe objects. Nothing in this module imports React or any other
 * framework.
 */

export type StylePrimitive = string | number;
export type StyleValue = StylePrimitive | StylePrimitive[] | undefined | null;
export type StyleObject = {
  [property: string]: StyleValue | StyleObject | StyleObject[] | undefined | null;
};

export type StylesBySlots<Slots extends string | number = string> = Record<
  Slots,
  StyleObject
>;

export type KeyframesObject = Record<string, StyleObject>;

export type Direction = "ltr" | "rtl";

/** Style buckets in ascending cascade order. */
export type StyleBucketName =
  | "r" // reset / static rules
  | "d" // default declarations
  | "p" // pseudo-classes
  | "e" // pseudo-elements
  | "a" // attribute / combinator selectors
  | "m" // @media
  | "c" // @container
  | "s" // @supports
  | "k" // @keyframes
  | "f"; // @font-face

export const STYLE_BUCKET_ORDER: readonly StyleBucketName[] = [
  "r",
  "d",
  "p",
  "e",
  "a",
  "m",
  "c",
  "s",
  "k",
  "f",
];

export interface CompiledRule {
  /** Stable identity of the rule; used for deduplication and cache rehydration. */
  key: string;
  /** Optional generated class name (undefined for static / global rules). */
  className?: string;
  /** Bucket controlling insertion order. */
  bucket: StyleBucketName;
  /** Full selector including the generated class (or global selector). */
  selector: string;
  /** Semicolon-terminated CSS declarations. */
  declaration: string;
  /** Wrapping at-rules from outermost to innermost, e.g. ["@media ..."]. */
  atRules: readonly string[];
  /** Identity of the atomic declaration, used by mergeClasses for last-wins. */
  atomicKey?: string;
}

export interface AtomicClassInfo {
  atomicKey: string;
  bucket: StyleBucketName;
}

export interface CompiledSheet {
  /** Slot name -> space-separated atomic class names. */
  classes: Record<string, string>;
  /** All atomic / keyframe / font-face rules produced by the sheet. */
  rules: CompiledRule[];
  /** Canonical signature of the input style object. */
  signature: string;
}

export interface StyleEngineOptions {
  /** Class name prefix. Default "b". */
  prefix?: string;
  /** Text direction for RTL flipping. Default "ltr". */
  dir?: Direction;
}

export interface StyleRenderOptions extends StyleEngineOptions {
  /** Renderer target. Defaults to the engine's active renderer. */
  renderer?: StyleRenderer;
}

/**
 * Renderer contract implemented by both the DOM and SSR backends.
 * Both backends consume the exact same CompiledRule output.
 */
export interface StyleRenderer {
  readonly kind: "dom" | "ssr";
  /** Insert rules idempotently; returns true when new rules were added. */
  insert(rules: readonly CompiledRule[]): boolean;
  /** Whether a rule key is already registered. */
  hasRule(key: string): boolean;
  /** Metadata for an atomic class, used by mergeClasses. */
  getClassInfo(className: string): AtomicClassInfo | undefined;
  /** Registered keyframe / font-face / static rule CSS. */
  getSpecialCSS(): string[];
  /** All CSS text in bucket order. */
  cssRules(): string;
  /** Concatenated stylesheet text. */
  renderToString(): string;
  /** Stylesheet wrapped in <style> tags suitable for SSR document head. */
  renderStyleTags(): string;
  /** Filter CSS to rules whose class appears in rendered HTML. */
  extractCritical(html: string): string;
  /** Import rules already present in the document (SSR handoff). */
  rehydrate(): void;
}
