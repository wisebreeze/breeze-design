/**
 * Compile-time style extractor.
 *
 * Parses source files with rolldown/parseAst (Oxc), evaluates static
 * makeStyles({...}) sheets, and feeds them through the exact same compiler
 * used at runtime. Produces:
 *   - dist/compile-time/breeze.css        tokens + all atomic component rules
 *   - dist/compile-time/precompiled.js    signature -> class map (ESM)
 *   - dist/compile-time/precompiled.cjs   signature -> class map (CJS)
 *   - dist/compile-time/manifest.json     diagnostic report
 *   - src/style/tokens.ts                 inlined tokens for automatic runtime injection
 *
 * Sheets that cannot be statically evaluated are skipped with a warning;
 * the runtime engine compiles them on demand as a fallback.
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseAst } from "rolldown/parseAst";
import { resolveStyles, shorthands, styleSignature } from "../src/style/index.ts";
import { breeze } from "../src/tokens.ts";

const ROOT = path.resolve(import.meta.dirname, "..");

async function loadConfig() {
  const configPath = path.join(ROOT, "breeze-style.config.mjs");
  let config = {};
  if (fs.existsSync(configPath)) {
    config = (await import(`${pathToFileURL(configPath).href}?t=${Date.now()}`)).default ?? {};
  }
  const args = process.argv.slice(2);
  for (const arg of args) {
    if (arg.startsWith("--prefix=")) config.prefix = arg.slice("--prefix=".length);
    else if (arg.startsWith("--dir=")) config.dir = arg.slice("--dir=".length);
    else if (arg.startsWith("--css=")) config.cssOutput = arg.slice("--css=".length);
    else if (arg.startsWith("--manifest=")) config.manifestOutput = arg.slice("--manifest=".length);
    else if (arg === "--no-precompiled") config.precompiled = false;
  }
  return {
    include: ["src/**/*.{ts,tsx}"],
    exclude: ["src/style/**"],
    prefix: "b",
    dir: "ltr",
    includeTokensCss: true,
    tokensCss: "src/tokens.css",
    cssOutput: "dist/compile-time/breeze.css",
    manifestOutput: "dist/compile-time/precompiled.js",
    cjsManifestOutput: "dist/compile-time/precompiled.cjs",
    reportOutput: "dist/compile-time/manifest.json",
    tokensModule: "src/style/tokens.ts",
    precompiled: true,
    globals: {},
    ...config,
  };
}

function globToRegExp(pattern) {
  let source = "";
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === "*") {
      if (pattern[i + 1] === "*") {
        i++;
        if (pattern[i + 1] === "/") {
          i++;
          source += "(?:.*/)?";
        } else {
          source += ".*";
        }
      } else {
        source += "[^/]*";
      }
    } else if (ch === "{") {
      const end = pattern.indexOf("}", i);
      if (end !== -1) {
        source += `(?:${pattern.slice(i + 1, end).split(",").map(escapeRegex).join("|")})`;
        i = end;
      } else {
        source += "\\{";
      }
    } else {
      source += escapeRegex(ch);
    }
  }
  return new RegExp(`^${source}$`);
}

function escapeRegex(text) {
  return text.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
}

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

function matches(relative, pattern) {
  return globToRegExp(pattern.replace(/\\/g, "/")).test(relative.replace(/\\/g, "/"));
}

function scanFiles(config) {
  const includes = config.include.map(globToRegExp);
  const excludes = config.exclude.map(globToRegExp);
  const candidates = walkFiles(path.join(ROOT, "src"));
  return candidates
    .map((file) => path.relative(ROOT, file).replace(/\\/g, "/"))
    .filter((rel) => includes.some((re) => re.test(rel)) && !excludes.some((re) => re.test(rel)))
    .sort();
}

function evaluate(node, scope) {
  if (!node) return undefined;
  switch (node.type) {
    case "Literal":
      return node.value;
    case "TemplateLiteral": {
      let result = "";
      for (let i = 0; i < node.quasis.length; i++) {
        result += node.quasis[i].value?.cooked ?? node.quasis[i].value?.raw ?? "";
        if (i < node.expressions.length) {
          result += String(evaluate(node.expressions[i], scope) ?? "");
        }
      }
      return result;
    }
    case "BinaryExpression": {
      const left = evaluate(node.left, scope);
      const right = evaluate(node.right, scope);
      if (node.operator === "+") return left + right;
      if (node.operator === "-") return left - right;
      if (node.operator === "*") return left * right;
      if (node.operator === "/") return left / right;
      throw new Error(`Unsupported binary operator ${node.operator}`);
    }
    case "UnaryExpression": {
      const value = evaluate(node.argument, scope);
      if (node.operator === "-") return -value;
      if (node.operator === "+") return +value;
      if (node.operator === "!") return !value;
      throw new Error(`Unsupported unary operator ${node.operator}`);
    }
    case "Identifier": {
      if (Object.prototype.hasOwnProperty.call(scope, node.name)) return scope[node.name];
      throw new Error(`Unknown identifier ${node.name}`);
    }
    case "MemberExpression": {
      const object = evaluate(node.object, scope);
      const prop = node.computed
        ? evaluate(node.property, scope)
        : node.property?.name ?? node.property?.value;
      if (object == null) throw new Error(`Cannot read ${String(prop)} of null`);
      return object[prop];
    }
    case "CallExpression": {
      const fn = evaluate(node.callee, scope);
      if (typeof fn !== "function") throw new Error("Callee is not a function");
      const args = node.arguments.map((arg) => evaluate(arg, scope));
      return fn(...args);
    }
    case "ArrayExpression":
      return node.elements.map((el) => evaluate(el, scope));
    case "ObjectExpression": {
      const result = {};
      for (const prop of node.properties) {
        if (prop.type === "SpreadElement") {
          Object.assign(result, evaluate(prop.argument, scope));
          continue;
        }
        if (prop.type !== "Property") throw new Error(`Unsupported property ${prop.type}`);
        const key = prop.key?.type === "Literal"
          ? String(prop.key.value)
          : prop.key?.name ?? prop.key?.value;
        if (key === undefined) throw new Error("Unsupported property key");
        result[key] = evaluate(prop.value, scope);
      }
      return result;
    }
    case "TSAsExpression":
    case "TSSatisfiesExpression":
    case "TSTypeAssertion":
    case "TSNonNullExpression":
    case "ParenthesizedExpression":
      return evaluate(node.expression, scope);
    case "ConditionalExpression":
      return evaluate(node.test, scope)
        ? evaluate(node.consequent, scope)
        : evaluate(node.alternate, scope);
    case "LogicalExpression": {
      const left = evaluate(node.left, scope);
      if (node.operator === "&&") return left ? evaluate(node.right, scope) : left;
      if (node.operator === "||") return left ? left : evaluate(node.right, scope);
      if (node.operator === "??") return left ?? evaluate(node.right, scope);
      throw new Error(`Unsupported logical operator ${node.operator}`);
    }
    default:
      throw new Error(`Unsupported expression ${node.type}`);
  }
}

function walkAst(node, visit) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) walkAst(item, visit);
    return;
  }
  visit(node);
  for (const key of Object.keys(node)) {
    if (key === "span" || key === "start" || key === "end") continue;
    walkAst(node[key], visit);
  }
}

/** Programmable extraction API; callers can pass custom config overrides. */
export async function extractStyles(overrides = {}) {
  const config = { ...(await loadConfig()), ...overrides };
  const baseScope = { breeze, shorthands, ...config.globals };
  const rulesByKey = new Map();
  const precompiled = {};
  const warnings = [];
  let sheets = 0;

  for (const rel of scanFiles(config)) {
    const file = path.join(ROOT, rel);
    const code = fs.readFileSync(file, "utf8");
    const lang = rel.endsWith(".tsx") ? "tsx" : "ts";
    const ast = parseAst(code, { lang }, rel);

    const scope = { ...baseScope };

    // Import pure local helper modules referenced by style objects (e.g.
    // checkerboardCss, getArrowStyle). Any non-static import is ignored.
    const localImports = [];
    for (const stmt of ast.body ?? []) {
      if (stmt.type !== "ImportDeclaration" || stmt.importKind === "type") continue;
      const source = stmt.source?.value;
      if (typeof source !== "string" || !source.startsWith(".")) continue;
      const names = (stmt.specifiers ?? [])
        .filter((spec) => spec.type === "ImportSpecifier")
        .map((spec) => spec.imported?.name ?? spec.local?.name)
        .filter(Boolean);
      if (names.length) localImports.push({ source, names });
    }
    for (const entry of localImports) {
      const target = path.resolve(path.dirname(file), entry.source);
      const candidates = [`${target}.ts`, `${target}.tsx`, path.join(target, "index.ts")];
      const resolved = candidates.find((candidate) => fs.existsSync(candidate));
      if (!resolved) continue;
      try {
        const mod = await import(`${pathToFileURL(resolved).href}?t=${Date.now()}`);
        for (const name of entry.names) {
          if (name in mod) scope[name] = mod[name];
        }
      } catch {
        // Modules with browser-only side effects are skipped; runtime fallback applies.
      }
    }

    // Collect simple top-level const declarations for local style constants.
    for (const stmt of ast.body ?? []) {
      if (stmt.type !== "VariableDeclaration") continue;
      for (const decl of stmt.declarations ?? []) {
        if (decl.id?.type !== "Identifier" || !decl.init) continue;
        try {
          scope[decl.id.name] = evaluate(decl.init, scope);
        } catch {
          // Non-static top-level bindings are not needed for style evaluation.
        }
      }
    }

    walkAst(ast, (node) => {
      if (node.type !== "CallExpression") return;
      const callee = node.callee;
      if (callee?.type !== "Identifier" || callee.name !== "makeStyles") return;
      const arg = node.arguments?.[0];
      if (!arg || arg.type !== "ObjectExpression") return;
      try {
        const styles = evaluate(arg, scope);
        if (!styles || typeof styles !== "object") return;
        const compiled = resolveStyles(styles, { prefix: config.prefix, dir: config.dir });
        for (const rule of compiled.rules) {
          if (!rulesByKey.has(rule.key)) rulesByKey.set(rule.key, rule);
        }
        precompiled[compiled.signature] = compiled.classes;
        sheets++;
      } catch (error) {
        warnings.push(`${rel}: ${error.message}`);
      }
    });
  }

  const ordered = [...rulesByKey.values()].sort((a, b) => {
    const order = ["r", "d", "p", "e", "a", "m", "c", "s", "k", "f"];
    const ra = order.indexOf(a.bucket);
    const rb = order.indexOf(b.bucket);
    if (ra !== rb) return ra - rb;
    return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
  });

  const tokensPath = path.join(ROOT, config.tokensCss);
  const tokens = config.includeTokensCss && fs.existsSync(tokensPath)
    ? fs.readFileSync(tokensPath, "utf8").trim()
    : "";

  // Keep the inlined runtime tokens in sync with tokens.css so consumers
  // need zero CSS imports when they import components.
  if (config.tokensModule && fs.existsSync(tokensPath)) {
    const tokensModulePath = path.join(ROOT, config.tokensModule);
    fs.mkdirSync(path.dirname(tokensModulePath), { recursive: true });
    const moduleSource = [
      "/**",
      " * Generated from src/tokens.css by scripts/extract-styles.mjs.",
      " * Inlined so importing a component injects design tokens automatically.",
      " */",
      `export const TOKENS_CSS: string = ${JSON.stringify(fs.readFileSync(tokensPath, "utf8").replace(/\r\n/g, "\n"))};`,
      "",
    ].join("\n");
    const existing = fs.existsSync(tokensModulePath)
      ? fs.readFileSync(tokensModulePath, "utf8")
      : "";
    if (existing !== moduleSource) fs.writeFileSync(tokensModulePath, moduleSource, "utf8");
  }
  const header = [
    "/* Generated by scripts/extract-styles.mjs — do not edit directly. */",
    "/* Configure via breeze-style.config.mjs; runtime falls back to dynamic compilation. */",
  ].join("\n");
  const css = [header, tokens, ordered.map(ruleToCssSimple).join("\n")].filter(Boolean).join("\n\n");

  const cssPath = path.join(ROOT, config.cssOutput);
  fs.mkdirSync(path.dirname(cssPath), { recursive: true });
  fs.writeFileSync(cssPath, css + "\n", "utf8");

  if (tokens) {
    fs.writeFileSync(path.join(path.dirname(cssPath), "tokens.css"), tokens + "\n", "utf8");
  }

  if (config.precompiled) {
    const manifestPath = path.join(ROOT, config.manifestOutput);
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    const entries = Object.keys(precompiled).sort().map((sig) =>
      `  ${JSON.stringify(sig)}: ${JSON.stringify(precompiled[sig])},`,
    );
    const doc = [
      "/**",
      " * Generated by scripts/extract-styles.mjs. Maps canonical style signatures",
      " * to precompiled atomic class names. Regenerated on `npm run build`.",
      " *",
      " * Opt in by importing this module alongside breeze.css; the default",
      " * library build stays fully dynamic at runtime.",
      " */",
      "",
    ].join("\n");
    fs.writeFileSync(
      manifestPath,
      [
        doc,
        'import { registerPrecompiledStyles } from "../index.js";',
        "",
        "export const precompiledStyles = {",
        ...entries,
        "};",
        "",
        "registerPrecompiledStyles(precompiledStyles);",
        "",
      ].join("\n"),
      "utf8",
    );
    if (config.cjsManifestOutput) {
      const cjsPath = path.join(ROOT, config.cjsManifestOutput);
      fs.mkdirSync(path.dirname(cjsPath), { recursive: true });
      fs.writeFileSync(
        cjsPath,
        [
          doc,
          'const { registerPrecompiledStyles } = require("../index.cjs");',
          "",
          "const precompiledStyles = {",
          ...entries,
          "};",
          "",
          "module.exports = { precompiledStyles };",
          "",
          "registerPrecompiledStyles(precompiledStyles);",
          "",
        ].join("\n"),
        "utf8",
      );
    }
  }

  const reportPath = path.join(ROOT, config.reportOutput);
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(
    reportPath,
    JSON.stringify(
      {
        prefix: config.prefix,
        dir: config.dir,
        sheets,
        rules: ordered.length,
        signatures: Object.keys(precompiled).length,
        warnings,
      },
      null,
      2,
    ) + "\n",
    "utf8",
  );

  return { sheets, rules: ordered.length, signatures: Object.keys(precompiled).length, warnings };
}

function ruleToCssSimple(rule) {
  const body = rule.selector ? `${rule.selector} { ${rule.declaration} }` : rule.declaration;
  return rule.atRules.reduceRight((inner, atRule) => `${atRule} { ${inner} }`, body);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const result = await extractStyles();
  console.log(
    `Extracted ${result.sheets} style sheets -> ${result.rules} CSS rules, ${result.signatures} precompiled signatures.`,
  );
  if (result.warnings.length) {
    console.warn(`${result.warnings.length} sheets skipped (runtime fallback):`);
    for (const warning of result.warnings) console.warn(`  ${warning}`);
  }
}
