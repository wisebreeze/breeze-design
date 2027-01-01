/**
 * Framework-agnostic renderers and public style APIs.
 *
 * The same compiled rules feed both the DOM renderer (atomic insertion with
 * deduplication and SSR rehydration) and the SSR renderer (CSS extraction and
 * critical CSS). Compile-time precompiled class maps are consulted before
 * dynamic compilation so both modes share identical class names.
 */

import { hashString } from "./hash.ts";
import { resolveResetStyles, resolveStaticStyles, resolveStyles, ruleToCSS, rulesToCSS } from "./resolve.ts";
import { styleSignature } from "./signature.ts";
import { TOKENS_CSS } from "./tokens.ts";
import {
  STYLE_BUCKET_ORDER,
  type AtomicClassInfo,
  type CompiledRule,
  type Direction,
  type KeyframesObject,
  type StyleBucketName,
  type StyleObject,
  type StyleRenderOptions,
  type StyleRenderer,
  type StylesBySlots,
} from "./types.ts";

export interface EngineConfig {
  prefix: string;
  dir: Direction;
  /** "auto" uses precompiled classes when breeze.css is present and a map was registered. */
  usePrecompiled: "auto" | boolean;
  renderer?: StyleRenderer;
}

interface EngineState {
  config: EngineConfig;
  precompiled: Record<string, Record<string, string>>;
  defaultRenderer: StyleRenderer | null;
}

const state: EngineState = {
  config: { prefix: "b", dir: "ltr", usePrecompiled: "auto" },
  precompiled: {},
  defaultRenderer: null,
};

export function configureEngine(config: Partial<EngineConfig>): void {
  Object.assign(state.config, config);
}

export function getEngineConfig(): Readonly<EngineConfig> {
  return { ...state.config };
}

export function registerPrecompiledStyles(
  map: Record<string, Record<string, string>>,
): void {
  Object.assign(state.precompiled, map);
}

export function setDefaultRenderer(renderer: StyleRenderer | null): void {
  state.defaultRenderer = renderer;
}

export function getDefaultRenderer(): StyleRenderer {
  if (state.config.renderer) return state.config.renderer;
  if (state.defaultRenderer) return state.defaultRenderer;
  const renderer =
    typeof document !== "undefined" ? createDOMRenderer(document) : createSSRRenderer();
  state.defaultRenderer = renderer;
  return renderer;
}

function precompiledCSSPresent(): boolean {
  if (Object.keys(state.precompiled).length === 0) return false;
  if (state.config.usePrecompiled === true) return true;
  if (state.config.usePrecompiled === false) return false;
  if (typeof document === "undefined") return false;
  return Boolean(
    document.querySelector('link[href*="breeze.css"]') ||
      document.querySelector('style[data-breeze-precompiled]'),
  );
}

function fingerprint(css: string): string {
  return hashString(css);
}

abstract class BaseRenderer implements StyleRenderer {
  abstract readonly kind: "dom" | "ssr";
  /** Design tokens are always present so importing a component needs no CSS import. */
  protected readonly staticCSS: string[] = [TOKENS_CSS];
  protected readonly rulesByKey = new Map<string, CompiledRule>();
  protected readonly fingerprints = new Set<string>();
  protected readonly classInfo = new Map<string, AtomicClassInfo>();
  protected readonly special = new Map<string, string>();

  insert(rules: readonly CompiledRule[]): boolean {
    let added = false;
    for (const rule of rules) {
      if (this.rulesByKey.has(rule.key)) continue;
      this.rulesByKey.set(rule.key, rule);
      const css = ruleToCSS(rule);
      const fp = fingerprint(css);
      if (!this.fingerprints.has(fp)) {
        this.fingerprints.add(fp);
        if (rule.className && rule.atomicKey) {
          this.classInfo.set(rule.className, {
            atomicKey: rule.atomicKey,
            bucket: rule.bucket,
          });
        }
        const isSpecial =
          rule.bucket === "k" || rule.bucket === "f" || !rule.className;
        if (isSpecial) this.special.set(rule.key, css);
        this.commit(rule, css);
        added = true;
      }
    }
    return added;
  }

  protected abstract commit(rule: CompiledRule, css: string): void;

  hasRule(key: string): boolean {
    return this.rulesByKey.has(key);
  }

  getClassInfo(className: string): AtomicClassInfo | undefined {
    return this.classInfo.get(className);
  }

  getSpecialCSS(): string[] {
    return [...this.special.values()];
  }

  cssRules(): string {
    return [...this.staticCSS, rulesToCSS([...this.rulesByKey.values()])]
      .filter(Boolean)
      .join("\n");
  }

  renderToString(): string {
    const css = this.cssRules();
    const extra = [...this.special.values()].filter((item) => !css.includes(item));
    return [css, ...extra].filter(Boolean).join("\n");
  }

  renderStyleTags(): string {
    const css = this.renderToString();
    return css ? `<style data-breeze-style="ssr" data-breeze-tokens="true">${css}</style>` : "";
  }

  extractCritical(html: string): string {
    const used = new Set<string>();
    const classAttr = /\bclass\s*=\s*["']([^"']*)["']/g;
    let match: RegExpExecArray | null;
    while ((match = classAttr.exec(html)) !== null) {
      for (const cls of match[1].split(/\s+/)) {
        if (cls) used.add(cls);
      }
    }
    const rules = [...this.rulesByKey.values()].filter(
      (rule) => rule.className && used.has(rule.className),
    );
    const css = rulesToCSS(rules);
    const keyframeNames = new Set<string>();
    const kfRef = /animation-name:\s*([^;]+);/g;
    let kfMatch: RegExpExecArray | null;
    while ((kfMatch = kfRef.exec(css)) !== null) {
      for (const name of kfMatch[1].split(",")) {
        keyframeNames.add(name.trim());
      }
    }
    const keyframes = [...this.rulesByKey.values()].filter(
      (rule) => rule.bucket === "k" && keyframeNames.has(rule.selector),
    );
    return [...this.staticCSS, css, ...keyframes.map(ruleToCSS)]
      .filter(Boolean)
      .join("\n");
  }

  rehydrate(): void {
    // Overridden by the DOM renderer.
  }
}

export interface DOMRendererOptions {
  /** Attributes applied to generated <style> elements (e.g. nonce). */
  styleTagAttributes?: Record<string, string>;
  /** Container for style elements; defaults to document.head. */
  container?: HTMLElement;
  /** Reuse existing SSR style tags without duplicating rules. Default true. */
  rehydrate?: boolean;
}

/** DOM renderer inserting atomic rules into one <style> tag per bucket. */
export class DOMRenderer extends BaseRenderer {
  readonly kind = "dom" as const;
  private readonly doc: Document;
  private readonly options: DOMRendererOptions;
  private readonly tags = new Map<StyleBucketName, HTMLStyleElement>();
  private readonly bucketText = new Map<StyleBucketName, string[]>();
  private tokenTag: HTMLStyleElement | null = null;

  constructor(doc: Document = document, options: DOMRendererOptions = {}) {
    super();
    this.doc = doc;
    this.options = options;
    if (options.rehydrate !== false) this.rehydrate();
    this.ensureTokens();
  }

  private ensureTokens(): void {
    const existing = this.doc.querySelector('style[data-breeze-tokens="true"]');
    if (existing) {
      this.tokenTag = existing as HTMLStyleElement;
      return;
    }
    const tag = this.doc.createElement("style");
    tag.setAttribute("data-breeze-tokens", "true");
    (this.options.container ?? this.doc.head ?? this.doc.documentElement).appendChild(tag);
    tag.textContent = TOKENS_CSS;
    this.tokenTag = tag;
  }

  private tagFor(bucket: StyleBucketName): HTMLStyleElement {
    let tag = this.tags.get(bucket);
    if (!tag) {
      tag = this.doc.createElement("style");
      tag.setAttribute("data-breeze-style", "dom");
      tag.setAttribute("data-breeze-bucket", bucket);
      const attrs = this.options.styleTagAttributes;
      if (attrs) {
        for (const [key, value] of Object.entries(attrs)) {
          tag.setAttribute(key, value);
        }
      }
      (this.options.container ?? this.doc.head ?? this.doc.documentElement).appendChild(tag);
      this.tags.set(bucket, tag);
    }
    return tag;
  }

  protected commit(rule: CompiledRule, css: string): void {
    const bucket = rule.bucket;
    // Create the bucket tag BEFORE reading bucketText: tagFor seeds the
    // bucket's list, and reading first would keep a reference that tagFor
    // immediately replaces — silently dropping the bucket's first rule.
    const tag = this.tagFor(bucket);
    const list = this.bucketText.get(bucket) ?? [];
    list.push(css);
    this.bucketText.set(bucket, list);
    tag.textContent = list.join("\n");
  }

  override rehydrate(): void {
    const tags = this.doc.querySelectorAll('style[data-breeze-style="ssr"]');
    for (const tag of tags) {
      const text = tag.textContent ?? "";
      for (const line of text.split("\n")) {
        const trimmed = line.trim();
        if (trimmed) this.fingerprints.add(fingerprint(trimmed));
      }
    }
  }

  /** Remove all generated style elements and clear caches. */
  dispose(): void {
    this.tokenTag?.remove();
    this.tokenTag = null;
    for (const tag of this.tags.values()) tag.remove();
    this.tags.clear();
    this.bucketText.clear();
    this.rulesByKey.clear();
    this.fingerprints.clear();
    this.classInfo.clear();
    this.special.clear();
  }
}

export function createDOMRenderer(
  doc?: Document,
  options?: DOMRendererOptions,
): DOMRenderer {
  return new DOMRenderer(doc, options);
}

/** SSR renderer that collects CSS in memory without touching the DOM. */
export class SSRRenderer extends BaseRenderer {
  readonly kind = "ssr" as const;
  protected commit(): void {
    // Rules stay in memory and are emitted by renderToString / renderStyleTags.
  }
}

export function createSSRRenderer(): SSRRenderer {
  return new SSRRenderer();
}

/** Custom insertion factory signature, compatible with Griffel's second argument. */
export type StyleInsertionFactory = (rules: readonly CompiledRule[]) => void;

/** Create a framework-agnostic style hook from a style sheet definition. */
export function makeStyles<Slots extends string | number>(
  styles: StylesBySlots<Slots>,
  factory?: StyleInsertionFactory,
): (options?: StyleRenderOptions) => Record<Slots, string> {
  const signature = styleSignature(styles);
  const cache = new WeakMap<StyleRenderer, Map<string, Record<Slots, string>>>();

  return function useStyles(options: StyleRenderOptions = {}): Record<Slots, string> {
    const prefix = options.prefix ?? state.config.prefix;
    const dir = options.dir ?? state.config.dir;
    const renderer = options.renderer ?? getDefaultRenderer();

    if (precompiledCSSPresent()) {
      const compiled = state.precompiled[signature] as Record<Slots, string> | undefined;
      if (compiled) return compiled;
    }

    let perRenderer = cache.get(renderer);
    if (!perRenderer) {
      perRenderer = new Map();
      cache.set(renderer, perRenderer);
    }
    const cacheKey = `${prefix}|${dir}|${factory ? "factory" : "renderer"}`;
    const cached = perRenderer.get(cacheKey);
    if (cached) return cached;

    const sheet = resolveStyles(styles, { prefix, dir });
    if (factory) {
      factory(sheet.rules);
    } else {
      renderer.insert(sheet.rules);
    }
    const classes = sheet.classes as Record<Slots, string>;
    perRenderer.set(cacheKey, classes);
    return classes;
  };
}

/** Create a framework-agnostic reset style hook (single non-atomic class). */
export function makeResetStyles(
  styles: StyleObject,
): (options?: StyleRenderOptions) => string {
  const cache = new WeakMap<StyleRenderer, Map<string, string>>();
  return function useResetStyles(options: StyleRenderOptions = {}): string {
    const prefix = options.prefix ?? state.config.prefix;
    const dir = options.dir ?? state.config.dir;
    const renderer = options.renderer ?? getDefaultRenderer();
    let perRenderer = cache.get(renderer);
    if (!perRenderer) {
      perRenderer = new Map();
      cache.set(renderer, perRenderer);
    }
    const key = `${prefix}|${dir}`;
    const cached = perRenderer.get(key);
    if (cached) return cached;
    const compiled = resolveResetStyles(styles, { prefix, dir });
    renderer.insert(compiled.rules);
    perRenderer.set(key, compiled.className);
    return compiled.className;
  };
}

/** Register global CSS rules immediately (also works on the server). */
export function makeStaticStyles(
  styles: StyleObject | StyleObject[],
  options: StyleRenderOptions = {},
): string {
  const renderer = options.renderer ?? getDefaultRenderer();
  const rules = resolveStaticStyles(styles, {
    prefix: options.prefix ?? state.config.prefix,
    dir: options.dir ?? state.config.dir,
  });
  renderer.insert(rules);
  return rulesToCSS(rules);
}

/** Generate and register a keyframes rule, returning its animation name. */
export function keyframes(
  frames: KeyframesObject,
  options: { name?: string; renderer?: StyleRenderer } = {},
): string {
  const name = options.name ?? `b-kf-${hashString(JSON.stringify(frames)).padStart(7, "0")}`;
  const renderer = options.renderer ?? getDefaultRenderer();
  renderer.insert([
    {
      key: `kf|${name}`,
      bucket: "k",
      selector: name,
      declaration: Object.entries(frames)
        .map(([stop, frame]) => {
          const decls = Object.entries(frame)
            .filter(([, value]) => value !== undefined && value !== null)
            .map(([prop, value]) => `${prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${value};`)
            .join(" ");
          return `${stop} { ${decls} }`;
        })
        .join(" "),
      atRules: [],
    },
  ]);
  return name;
}

/**
 * Merge atomic class names with last-wins conflict resolution. Non-atomic
 * classes (user classes, reset classes) are always preserved.
 */
export function mergeClasses(
  renderer: StyleRenderer,
  ...values: Array<string | false | null | undefined>
): string {
  const winners = new Map<string, { className: string; order: number }>();
  const extras: string[] = [];
  let order = 0;

  for (const value of values) {
    if (!value) continue;
    for (const className of value.split(/\s+/)) {
      if (!className) continue;
      const info = renderer.getClassInfo(className);
      if (info) {
        winners.set(info.atomicKey, { className, order: order++ });
      } else {
        extras.push(className);
      }
    }
  }

  return [...winners.values()]
    .sort((a, b) => a.order - b.order)
    .map((entry) => entry.className)
    .concat(extras)
    .join(" ");
}

/** Convenience wrapper merging classes through the active default renderer. */
export function mergeClassNames(
  ...values: Array<string | false | null | undefined>
): string {
  return mergeClasses(getDefaultRenderer(), ...values);
}

export { STYLE_BUCKET_ORDER };
