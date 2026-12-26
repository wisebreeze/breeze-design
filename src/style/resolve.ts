/**
 * Core CSS compiler shared by the runtime and compile-time paths.
 *
 * Given a Griffel-style object of slots, it produces atomic CSS rules and a
 * slot -> className map. Both backends insert/render the exact same rules, so
 * compile-time extraction and runtime rendering are interchangeable.
 */

import { hashClassName, hashString } from "./hash.ts";
import { styleSignature } from "./signature.ts";
import {
  STYLE_BUCKET_ORDER,
  type AtomicClassInfo,
  type CompiledRule,
  type CompiledSheet,
  type Direction,
  type KeyframesObject,
  type StyleBucketName,
  type StyleObject,
  type StylePrimitive,
  type StylesBySlots,
  type StyleValue,
} from "./types.ts";

const CLASS_PLACEHOLDER = "\u0000breeze-class\u0000";

const UNITLESS = new Set([
  "animationIterationCount",
  "aspectRatio",
  "borderImageOutset",
  "borderImageSlice",
  "borderImageWidth",
  "boxFlex",
  "boxFlexGroup",
  "boxOrdinalGroup",
  "columnCount",
  "columns",
  "flex",
  "flexGrow",
  "flexOrder",
  "flexPositive",
  "flexShrink",
  "flexNegative",
  "fontWeight",
  "gridArea",
  "gridColumn",
  "gridColumnEnd",
  "gridColumnSpan",
  "gridColumnStart",
  "gridRow",
  "gridRowEnd",
  "gridRowSpan",
  "gridRowStart",
  "lineClamp",
  "lineHeight",
  "opacity",
  "order",
  "orphans",
  "scale",
  "tabSize",
  "widows",
  "zIndex",
  "zoom",
  "fillOpacity",
  "floodOpacity",
  "stopOpacity",
  "strokeDasharray",
  "strokeDashoffset",
  "strokeMiterlimit",
  "strokeOpacity",
  "strokeWidth",
]);

const VENDOR_PREFIXES: Record<string, string[]> = {
  appearance: ["-webkit-appearance", "-moz-appearance"],
  backdropFilter: ["-webkit-backdrop-filter"],
  boxOrient: ["-webkit-box-orient"],
  clipPath: ["-webkit-clip-path"],
  hyphens: ["-webkit-hyphens", "-ms-hyphens"],
  lineClamp: ["-webkit-line-clamp"],
  mask: ["-webkit-mask"],
  maskImage: ["-webkit-mask-image"],
  maskRepeat: ["-webkit-mask-repeat"],
  maskSize: ["-webkit-mask-size"],
  textSizeAdjust: ["-webkit-text-size-adjust"],
  tapHighlightColor: ["-webkit-tap-highlight-color"],
  userSelect: ["-webkit-user-select", "-moz-user-select", "-ms-user-select"],
};

const RTL_PROPERTY_FLIP: Record<string, string> = {
  borderBottomLeftRadius: "borderBottomRightRadius",
  borderBottomRightRadius: "borderBottomLeftRadius",
  borderLeft: "borderRight",
  borderLeftColor: "borderRightColor",
  borderLeftStyle: "borderRightStyle",
  borderLeftWidth: "borderRightWidth",
  borderRight: "borderLeft",
  borderRightColor: "borderLeftColor",
  borderRightStyle: "borderLeftStyle",
  borderRightWidth: "borderLeftWidth",
  borderTopLeftRadius: "borderTopRightRadius",
  borderTopRightRadius: "borderTopLeftRadius",
  left: "right",
  marginLeft: "marginRight",
  marginRight: "marginLeft",
  paddingLeft: "paddingRight",
  paddingRight: "paddingLeft",
  right: "left",
};

export function camelToKebab(property: string): string {
  if (property.startsWith("--")) return property;
  return property.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`);
}

function normalizeValue(property: string, value: StyleValue): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (Array.isArray(value)) {
    return value
      .map((item) => normalizeValue(property, item))
      .filter((item): item is string => item !== undefined)
      .join(", ");
  }
  if (typeof value === "number") {
    if (value === 0 || UNITLESS.has(property) || property.startsWith("--")) {
      return String(value);
    }
    return `${value}px`;
  }
  return value;
}

function flipRtl(value: string): string {
  // Swap bare "left"/"right" tokens while preserving var()/calc() contents.
  return value.replace(/\b(left|right)\b/g, (match) =>
    match === "left" ? "RIGHT_TOKEN" : "LEFT_TOKEN",
  ).replace(/RIGHT_TOKEN/g, "right").replace(/LEFT_TOKEN/g, "left");
}

function resolveDirection(
  property: string,
  value: string,
  dir: Direction,
): { property: string; value: string } {
  if (dir !== "rtl") return { property, value };
  const flipped = RTL_PROPERTY_FLIP[property];
  if (flipped) return { property: flipped, value };
  if (property === "textAlign" || property === "float" || property === "clear") {
    return { property, value: flipRtl(value) };
  }
  if (property === "backgroundPosition" || property === "boxShadow") {
    return { property, value: flipRtl(value) };
  }
  return { property, value };
}

function declarationsFor(
  property: string,
  value: StyleValue,
  dir: Direction,
): Array<{ property: string; value: string }> {
  const normalized = normalizeValue(property, value);
  if (normalized === undefined) return [];
  const { property: finalProp, value: finalValue } = resolveDirection(
    property,
    normalized,
    dir,
  );
  const prefixed = VENDOR_PREFIXES[finalProp];
  const result: Array<{ property: string; value: string }> = [];
  if (prefixed) {
    for (const prefixedProp of prefixed) {
      result.push({ property: prefixedProp, value: finalValue });
    }
  }
  result.push({ property: camelToKebab(finalProp), value: finalValue });
  return result;
}

function bucketForAtRule(atRule: string): StyleBucketName {
  if (atRule.startsWith("@media")) return "m";
  if (atRule.startsWith("@container")) return "c";
  if (atRule.startsWith("@supports")) return "s";
  if (atRule.startsWith("@keyframes") || atRule.startsWith("@-webkit-keyframes")) return "k";
  if (atRule.startsWith("@font-face")) return "f";
  return "d";
}

function bucketForSelector(selector: string): StyleBucketName {
  if (selector.includes("::")) return "e";
  if (selector.includes(":")) return "p";
  return "a";
}

function buildSelector(key: string, parent: string): string {
  if (key.includes("&")) return key.replace(/&/g, parent);
  if (key.startsWith(":")) return `${parent}${key}`;
  if (key.startsWith("[") || key.startsWith(">") || key.startsWith("+") || key.startsWith("~")) {
    return `${parent}${key.startsWith(">") || key.startsWith("+") || key.startsWith("~") ? ` ${key}` : key}`;
  }
  return `${parent} ${key.trim()}`;
}

type Emit = (
  property: string,
  value: StyleValue,
  selector: string,
  atRules: readonly string[],
  bucket: StyleBucketName,
) => void;

function isKeyframes(value: unknown): value is KeyframesObject {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function keyframesDeclarations(
  frames: KeyframesObject,
  dir: Direction,
): string {
  const blocks: string[] = [];
  for (const [stop, frameStyle] of Object.entries(frames)) {
    if (!frameStyle || typeof frameStyle !== "object") continue;
    const decls: string[] = [];
    for (const [prop, value] of Object.entries(frameStyle)) {
      if (value === undefined || value === null || typeof value === "object") continue;
      for (const decl of declarationsFor(prop, value as StyleValue, dir)) {
        decls.push(`${decl.property}: ${decl.value};`);
      }
    }
    if (decls.length) blocks.push(`${stop} { ${decls.join(" ")} }`);
  }
  return blocks.join(" ");
}

function walk(
  style: StyleObject,
  selector: string,
  atRules: readonly string[],
  bucket: StyleBucketName,
  dir: Direction,
  emit: Emit,
): void {
  for (const [key, value] of Object.entries(style)) {
    if (value === undefined || value === null) continue;

    if (key.startsWith("@")) {
      if (key.startsWith("@keyframes") || key.startsWith("@-webkit-keyframes")) {
        if (isKeyframes(value)) {
          emit(key, value as unknown as StyleValue, selector, atRules, "k");
        }
        continue;
      }
      if (key.startsWith("@font-face")) {
        if (isKeyframes(value)) {
          emit(key, value as unknown as StyleValue, selector, atRules, "f");
        }
        continue;
      }
      const nextAtRules = [...atRules, key];
      const nextBucket = bucketForAtRule(key);
      if (Array.isArray(value)) {
        for (const item of value) {
          if (isKeyframes(item)) walk(item, selector, nextAtRules, nextBucket, dir, emit);
        }
      } else if (isKeyframes(value)) {
        walk(value, selector, nextAtRules, nextBucket, dir, emit);
      }
      continue;
    }

    if (key === "animationName" && isKeyframes(value)) {
      // animationName: { from: {...}, to: {...} } shorthand for keyframes.
      emit("__keyframes__", value as unknown as StyleValue, selector, atRules, "k");
      continue;
    }

    if (Array.isArray(value) && value.length > 0 && isKeyframes(value[0])) {
      // Nested selectors supplied as an array of style objects.
      const nextSelector = buildSelector(key, selector);
      const nextBucket = key.includes("&") || /^[a-z]/.test(key) ? "a" : bucketForSelector(key);
      for (const item of value as StyleObject[]) {
        walk(item, nextSelector, atRules, nextBucket, dir, emit);
      }
      continue;
    }

    if (isKeyframes(value)) {
      const nextSelector = buildSelector(key, selector);
      const nextBucket = bucketForSelector(nextSelector);
      walk(value, nextSelector, atRules, nextBucket, dir, emit);
      continue;
    }

    if (typeof value === "string" || typeof value === "number" || Array.isArray(value)) {
      emit(key, value as StyleValue, selector, atRules, bucket);
    }
  }
}

export interface ResolveOptions {
  prefix?: string;
  dir?: Direction;
}

/** Compile a slot -> style object definition into atomic rules and classes. */
export function resolveStyles(
  styles: StylesBySlots,
  options: ResolveOptions = {},
): CompiledSheet {
  const prefix = options.prefix ?? "b";
  const dir = options.dir ?? "ltr";
  const rules = new Map<string, CompiledRule>();
  const classes: Record<string, string> = {};
  const conflicts = new Map<string, string>();

  for (const [slot, style] of Object.entries(styles)) {
    if (!style || typeof style !== "object") continue;
    const slotClasses: string[] = [];
    const seenForSlot = new Set<string>();

    walk(style, CLASS_PLACEHOLDER, [], "d", dir, (property, value, selector, atRules, bucket) => {
      if (property === "__keyframes__") {
        const frames = value as unknown as KeyframesObject;
        const name = `b-kf-${hashString(JSON.stringify(frames)).padStart(7, "0")}`;
        const body = keyframesDeclarations(frames, dir);
        const key = `kf|${dir}|${name}`;
        if (!rules.has(key)) {
          rules.set(key, {
            key,
            bucket: "k",
            selector: name,
            declaration: body,
            atRules: [],
          });
        }
        // Emit animationName declaration referencing the generated keyframe.
        const animClass = hashClassName(
          `${prefix}|${dir}|${atRules.join("|")}|${selector}|animationName|${name}`,
          prefix,
        );
        const animSelector = selector.replaceAll(CLASS_PLACEHOLDER, `.${animClass}`);
        const animKey = `${dir}|${animSelector}|animation-name: ${name};|${atRules.join("|")}`;
        if (!rules.has(animKey)) {
          rules.set(animKey, {
            key: animKey,
            className: animClass,
            bucket: "d",
            selector: animSelector,
            declaration: `animation-name: ${name};`,
            atRules,
            atomicKey: `animation-name|${selector}|${atRules.join("|")}`,
          });
        }
        if (!seenForSlot.has(animClass)) {
          seenForSlot.add(animClass);
          slotClasses.push(animClass);
        }
        return;
      }

      if (property.startsWith("@keyframes") || property.startsWith("@-webkit-keyframes")) {
        const frames = value as unknown as KeyframesObject;
        const name = property.replace(/^@(-webkit-)?keyframes\s+/, "").trim() ||
          `b-kf-${hashString(JSON.stringify(frames)).padStart(7, "0")}`;
        const body = keyframesDeclarations(frames, dir);
        const key = `kf|${dir}|${name}`;
        if (!rules.has(key)) {
          rules.set(key, {
            key,
            bucket: "k",
            selector: name,
            declaration: body,
            atRules: [],
          });
        }
        return;
      }

      if (property.startsWith("@font-face")) {
        const face = value as unknown as StyleObject;
        const decls: string[] = [];
        for (const [prop, faceValue] of Object.entries(face)) {
          if (faceValue === undefined || faceValue === null || typeof faceValue === "object") continue;
          for (const decl of declarationsFor(prop, faceValue as StyleValue, dir)) {
            decls.push(`${decl.property}: ${decl.value};`);
          }
        }
        const key = `font|${dir}|${decls.join("")}`;
        if (!rules.has(key)) {
          rules.set(key, {
            key,
            bucket: "f",
            selector: "@font-face",
            declaration: decls.join(" "),
            atRules: [],
          });
        }
        return;
      }

      const effectiveBucket = atRules.length ? bucketForAtRule(atRules[0]) : bucket;
      const decls = declarationsFor(property, value, dir);
      if (!decls.length) return;

      for (const decl of decls) {
        const atomicKey = `${decl.property}|${selector}|${atRules.join("|")}`;
        const className = hashClassName(
          `${prefix}|${dir}|${atRules.join("|")}|${selector}|${decl.property}|${decl.value}`,
          prefix,
        );
        const finalSelector = selector.replaceAll(CLASS_PLACEHOLDER, `.${className}`);
        const key = `${dir}|${finalSelector}|${decl.property}: ${decl.value};|${atRules.join("|")}`;
        if (!rules.has(key)) {
          rules.set(key, {
            key,
            className,
            bucket: effectiveBucket,
            selector: finalSelector,
            declaration: `${decl.property}: ${decl.value};`,
            atRules,
            atomicKey,
          });
        }
        // Deduplicate identical atomic declarations within a single slot.
        const previous = conflicts.get(`${slot}|${atomicKey}`);
        if (previous && previous !== className) {
          slotClasses.splice(slotClasses.indexOf(previous), 1);
        }
        conflicts.set(`${slot}|${atomicKey}`, className);
        if (!seenForSlot.has(className)) {
          seenForSlot.add(className);
          slotClasses.push(className);
        }
      }
    });

    classes[slot] = slotClasses.join(" ");
  }

  return {
    classes,
    rules: sortRules([...rules.values()]),
    signature: styleSignature(styles),
  };
}

/** Compile a non-atomic reset sheet into a single class. */
export function resolveResetStyles(
  style: StyleObject,
  options: ResolveOptions = {},
): { className: string; rules: CompiledRule[] } {
  const prefix = options.prefix ?? "b";
  const dir = options.dir ?? "ltr";
  const body = JSON.stringify(style);
  const className = hashClassName(`reset|${prefix}|${dir}|${body}`, prefix);
  const rules: CompiledRule[] = [];
  const seen = new Set<string>();

  walk(style, CLASS_PLACEHOLDER, [], "r", dir, (property, value, selector, atRules, bucket) => {
    if (property.startsWith("@") || property === "__keyframes__") return;
    const effectiveBucket: StyleBucketName = "r";
    const finalSelector = selector.replaceAll(CLASS_PLACEHOLDER, `.${className}`);
    const decls = declarationsFor(property, value, dir);
    for (const decl of decls) {
      const key = `reset|${dir}|${finalSelector}|${decl.property}: ${decl.value};|${atRules.join("|")}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rules.push({
        key,
        className,
        bucket: effectiveBucket,
        selector: finalSelector,
        declaration: `${decl.property}: ${decl.value};`,
        atRules,
      });
    }
  });

  return { className, rules: sortRules(rules) };
}

/** Compile global / static CSS rules (e.g. body resets, @font-face). */
export function resolveStaticStyles(
  input: StyleObject | StyleObject[],
  options: ResolveOptions = {},
): CompiledRule[] {
  const dir = options.dir ?? "ltr";
  const sheets = Array.isArray(input) ? input : [input];
  const rules: CompiledRule[] = [];
  const seen = new Set<string>();

  function visit(style: StyleObject, selector: string, atRules: readonly string[]): void {
    for (const [key, value] of Object.entries(style)) {
      if (value === undefined || value === null) continue;
      if (key.startsWith("@")) {
        if (key.startsWith("@keyframes") || key.startsWith("@-webkit-keyframes")) {
          const body = keyframesDeclarations(value as KeyframesObject, dir);
          const ruleKey = `static|kf|${key}|${body}`;
          if (!seen.has(ruleKey)) {
            seen.add(ruleKey);
            rules.push({
              key: ruleKey,
              bucket: "k",
              selector: key,
              declaration: body,
              atRules: [],
            });
          }
        } else if (isKeyframes(value)) {
          visit(value, selector, [...atRules, key]);
        }
        continue;
      }
      if (isKeyframes(value)) {
        const nested = key.includes("&")
          ? key.replace(/&/g, selector)
          : `${selector} ${key}`.trim();
        visit(value, nested, atRules);
        continue;
      }
      const decls = declarationsFor(key, value as StyleValue, dir);
      for (const decl of decls) {
        const ruleKey = `static|${selector}|${decl.property}: ${decl.value};|${atRules.join("|")}`;
        if (seen.has(ruleKey)) continue;
        seen.add(ruleKey);
        rules.push({
          key: ruleKey,
          bucket: atRules.length ? bucketForAtRule(atRules[0]) : "r",
          selector,
          declaration: `${decl.property}: ${decl.value};`,
          atRules,
        });
      }
    }
  }

  for (const sheet of sheets) {
    visit(sheet, "", []);
  }
  return sortRules(rules);
}

export function sortRules(rules: readonly CompiledRule[]): CompiledRule[] {
  const rank = new Map(STYLE_BUCKET_ORDER.map((bucket, index) => [bucket, index]));
  return [...rules].sort((a, b) => {
    const ra = rank.get(a.bucket) ?? 99;
    const rb = rank.get(b.bucket) ?? 99;
    if (ra !== rb) return ra - rb;
    return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
  });
}

/** Serialize rules into CSS text with at-rule wrapping. */
export function ruleToCSS(rule: CompiledRule): string {
  let body: string;
  if (!rule.selector) {
    body = rule.declaration;
  } else if (rule.bucket === "k" && !/^@(?:-webkit-)?keyframes\b/.test(rule.selector)) {
    // Keyframe rules store the bare animation name in `selector`; wrap it
    // back into an @keyframes block so the animation-name reference resolves.
    body = `@keyframes ${rule.selector} { ${rule.declaration} }`;
  } else {
    body = `${rule.selector} { ${rule.declaration} }`;
  }
  return rule.atRules.reduceRight(
    (inner, atRule) => `${atRule} { ${inner} }`,
    body,
  );
}

export function rulesToCSS(rules: readonly CompiledRule[]): string {
  return sortRules(rules).map(ruleToCSS).join("\n");
}

export function ruleClassInfo(rule: CompiledRule): AtomicClassInfo | undefined {
  if (!rule.className || !rule.atomicKey) return undefined;
  return { atomicKey: rule.atomicKey, bucket: rule.bucket };
}

/** Simple class string joiner used when no renderer is available. */
export function mergeClassNames(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export type { StylePrimitive };
