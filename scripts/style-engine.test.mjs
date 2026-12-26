/**
 * Smoke tests for the Breeze style engine — no external test runner required.
 * Run with: node scripts/style-engine.test.mjs
 */

import assert from "node:assert/strict";
import {
  configureEngine,
  createDOMRenderer,
  createSSRRenderer,
  keyframes,
  makeResetStyles,
  makeStaticStyles,
  makeStyles,
  mergeClasses,
  registerPrecompiledStyles,
  resolveStyles,
  shorthands,
  styleSignature,
} from "../src/style/index.ts";

const renderer = createSSRRenderer();

// 1. Atomic rules, nested selectors, && specificity, media queries.
const useButton = makeStyles(
  {
    root: {
      display: "inline-flex",
      paddingInline: "12px",
      border: "1px solid transparent",
      ":hover": { color: "red" },
      "&&": { border: "1px solid blue" },
      "@media (prefers-reduced-motion: reduce)": { transition: "none" },
    },
    primary: { backgroundColor: "var(--breeze-brand)" },
  },
  undefined,
);

const classes = useButton({ renderer });
assert.match(classes.root, /b-\w+/);
assert.notEqual(classes.root, classes.primary);
const css = renderer.renderToString();
assert.ok(css.includes("display: inline-flex;"));
assert.ok(css.includes("padding-inline: 12px;"));
assert.ok(css.includes(".b-") && css.includes(":hover { color: red; }"));
assert.ok(css.includes("@media (prefers-reduced-motion: reduce)"));
assert.ok(/\{ color: red; \}/.test(css));
assert.ok(css.includes("border: 1px solid blue;"));
assert.ok(css.includes("border: 1px solid transparent;"));
// Design tokens are injected automatically — no CSS import needed.
assert.ok(css.includes("--breeze-color-primary: #0153cc;"));
assert.ok(renderer.renderStyleTags().includes('data-breeze-tokens="true"'));

// 2. && doubles the class selector for higher specificity.
const doubled = [...renderer["rulesByKey"].values()].find((r) =>
  r.declaration === "border: 1px solid blue;",
);
assert.ok(doubled);
const [cls] = doubled.className.split(" ");
assert.ok(doubled.selector.includes(`.${cls}.${cls}`), `expected doubled class in ${doubled.selector}`);

// 3. Same declarations produce the same atomic class across sheets.
const sheetA = resolveStyles({ a: { color: "red", ":hover": { color: "blue" } } });
const sheetB = resolveStyles({ b: { ":hover": { color: "blue" }, color: "red" } });
assert.equal(sheetA.classes.a.split(" ").sort().join(" "), sheetB.classes.b.split(" ").sort().join(" "));

// 4. shorthands compatibility.
const shorthandSheet = resolveStyles({
  root: { ...shorthands.padding("8px", "12px"), ...shorthands.gap("4px") },
});
assert.ok(shorthandSheet.rules.some((r) => r.declaration === "padding-top: 8px;"));
assert.ok(shorthandSheet.rules.some((r) => r.declaration === "column-gap: 4px;"));

// 5. RTL flipping and vendor prefixes.
const rtl = resolveStyles(
  { root: { marginLeft: "8px", textAlign: "left", userSelect: "none" } },
  { dir: "rtl" },
);
assert.ok(rtl.rules.some((r) => r.declaration === "margin-right: 8px;"));
assert.ok(rtl.rules.some((r) => r.declaration === "text-align: right;"));
assert.ok(rtl.rules.some((r) => r.declaration === "-webkit-user-select: none;"));

// 6. Keyframes via animationName object and explicit helper.
const kfSheet = resolveStyles({
  spin: { animationName: { from: { transform: "rotate(0deg)" }, to: { transform: "rotate(360deg)" } } },
});
assert.ok(kfSheet.rules.some((r) => r.bucket === "k" && r.declaration.includes("rotate(360deg)")));
assert.ok(kfSheet.rules.some((r) => r.declaration.startsWith("animation-name: b-kf-")));
const kfRenderer = createSSRRenderer();
kfRenderer.insert(kfSheet.rules);
assert.ok(kfRenderer.renderToString().includes("@keyframes b-kf-"), "animationName keyframes must emit an @keyframes block");
const kfName = keyframes({ from: { opacity: 0 }, to: { opacity: 1 } }, { renderer });
assert.ok(kfName.startsWith("b-kf-"));
assert.ok(renderer.renderToString().includes(`@keyframes ${kfName} {`), "keyframes() helper must emit an @keyframes block");

// 7. mergeClasses last-wins conflict resolution.
const sheet = resolveStyles({ a: { color: "red" }, b: { color: "blue" } });
const mergeRenderer = createSSRRenderer();
mergeRenderer.insert(sheet.rules);
const merged = mergeClasses(mergeRenderer, sheet.classes.a, sheet.classes.b);
assert.equal(merged.split(" ").length, 1);
assert.equal(merged, sheet.classes.b);

// 8. Reset and static styles.
const reset = makeResetStyles({ boxSizing: "border-box" })({ renderer });
assert.ok(reset.startsWith("b-"));
assert.ok(renderer.renderToString().includes("box-sizing: border-box;"));
makeStaticStyles({ body: { margin: "0" } }, { renderer });
assert.ok(renderer.renderToString().includes("body { margin: 0; }"));

// 9. Critical CSS extraction.
const critical = renderer.extractCritical(`<div class="${classes.root}"></div>`);
assert.ok(critical.includes("display: inline-flex;"));
assert.ok(critical.includes("--breeze-color-primary: #0153cc;"));
assert.ok(!critical.includes("box-sizing: border-box;"));

// 10. Compile-time precompiled map compatibility.
const compiledStyles = { root: { color: "green" }, item: { display: "block" } };
const sig = styleSignature(compiledStyles);
registerPrecompiledStyles({ [sig]: { root: "b-precompiled-root", item: "b-precompiled-item" } });
const preRenderer = createSSRRenderer();
const useCompiled = makeStyles(compiledStyles);
configureEngine({ usePrecompiled: true });
assert.deepEqual(useCompiled({ renderer: preRenderer }), {
  root: "b-precompiled-root",
  item: "b-precompiled-item",
});
assert.ok(!preRenderer.renderToString().includes("color: green;"));
configureEngine({ usePrecompiled: "auto" });

// 11. DOM renderer inserts per-bucket style tags and rehydrates SSR output.
const createdTags = [];
const mockDoc = {
  head: {
    appendChild(tag) {
      createdTags.push(tag);
      return tag;
    },
  },
  createElement() {
    return {
      attributes: {},
      textContent: "",
      setAttribute(key, value) {
        this.attributes[key] = value;
      },
      remove() {
        const index = createdTags.indexOf(this);
        if (index !== -1) createdTags.splice(index, 1);
      },
    };
  },
  querySelector(selector) {
    const match = selector.match(/^style\[([a-z-]+)="([^"]+)"\]$/);
    if (!match) return null;
    const [, key, value] = match;
    return createdTags.find((tag) => tag.attributes[key] === value) ?? null;
  },
  querySelectorAll() {
    return [];
  },
};
const dom = createDOMRenderer(mockDoc);
const useDom = makeStyles({ root: { color: "purple", ":hover": { color: "orange" } } });
useDom({ renderer: dom });
assert.ok(createdTags.some((tag) => tag.textContent.includes("color: purple;")));
assert.ok(createdTags.some((tag) => tag.textContent.includes("color: orange;")));
assert.ok(createdTags.some((tag) => tag.attributes["data-breeze-tokens"] === "true" && tag.textContent.includes("--breeze-color-primary: #0153cc;")));
assert.ok(createdTags.every((tag) => !tag.attributes["data-breeze-style"] || tag.attributes["data-breeze-style"] === "dom"));
const tokenTagsBefore = createdTags.filter((tag) => tag.attributes["data-breeze-tokens"] === "true").length;
createDOMRenderer(mockDoc);
assert.equal(createdTags.filter((tag) => tag.attributes["data-breeze-tokens"] === "true").length, tokenTagsBefore);
dom.insert(resolveStyles({ root: { color: "purple", ":hover": { color: "orange" } } }).rules);
assert.equal(createdTags.reduce((n, tag) => n + (tag.textContent.match(/color: purple;/g) ?? []).length, 0), 1);

// 12. MD3-style color scheme generation.
const { generateBrandRamp, generateColorScheme } = await import("../src/utils/colorUtils.ts");
const lightScheme = generateColorScheme("#0a6cff", "light");
const darkScheme = generateColorScheme("#0a6cff", "dark");
assert.equal(lightScheme["--breeze-color-primary"], "#0153cc");
assert.equal(darkScheme["--breeze-color-primary"], "#a7c8ff");
assert.equal(lightScheme["--breeze-color-on-primary"], "#ffffff");
assert.equal(darkScheme["--breeze-color-on-primary"], "#002a70");
assert.equal(Object.keys(lightScheme).length, Object.keys(darkScheme).length);
assert.match(lightScheme["--breeze-color-surface"], /^#[0-9a-f]{6}$/);
// Static tokens.css fallbacks match the generated default seed.
assert.equal(
  generateBrandRamp("#0a6cff", "light")["--breeze-brand"],
  lightScheme["--breeze-color-primary"],
);
// A different seed produces a different scheme in the same shape.
const otherScheme = generateColorScheme("#16a34a", "light");
assert.notEqual(otherScheme["--breeze-color-primary"], lightScheme["--breeze-color-primary"]);
assert.equal(otherScheme["--breeze-color-error"], lightScheme["--breeze-color-error"]);

console.log("All style engine smoke tests passed.");
