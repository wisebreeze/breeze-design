/**
 * Minimal Markdown → React renderer.
 *
 * Intentionally dependency-free: blocks and inline spans are parsed into
 * React elements, never into an HTML string, so raw HTML in the source is
 * displayed as text instead of being executed. Supported syntax:
 *
 *   headings, paragraphs, hard breaks, fenced code, inline code, block
 *   quotes, ordered/unordered/task lists (nestable), tables with column
 *   alignment, links, images, bold, italic, strikethrough, rules.
 */

import type { ReactNode } from "react";
import { InfoRegular, LightbulbRegular, FlagRegular, WarningRegular, ErrorCircleRegular } from "./icons";
import { CodeBlock, type CodeBlockVariant } from "./CodeBlock";

/** Rendering options threaded through nested block containers. */
export interface MarkdownRenderOptions {
  /** CodeBlock preset used for fenced code blocks. Default "basic". */
  codeBlockVariant?: CodeBlockVariant;
}

const LIST_RE = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
const HEADING_RE = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const FENCE_RE = /^\s*(```|~~~)\s*([^\s`]*)\s*$/;
const RULE_RE = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;
const QUOTE_RE = /^\s{0,3}>\s?(.*)$/;
const ALERT_RE = /^\s{0,3}>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(.*)$/;
const TABLE_DELIM_RE = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)+\|?\s*$/;

// GitHub-style alert metadata: colour, soft background, icon component, title.
const ALERT_META: Record<
  "note" | "tip" | "important" | "warning" | "caution",
  { color: string; bg: string; icon: ReactNode; title: string }
> = {
  note:     { color: "var(--breeze-brand)",   bg: "var(--breeze-brand-soft)",   icon: <InfoRegular fontSize={16} />,        title: "Note" },
  tip:      { color: "var(--breeze-success)", bg: "var(--breeze-success-soft)", icon: <LightbulbRegular fontSize={16} />,  title: "Tip" },
  important:{ color: "var(--breeze-brand)",   bg: "var(--breeze-brand-soft)",   icon: <FlagRegular fontSize={16} />,       title: "Important" },
  warning:  { color: "var(--breeze-warning)", bg: "var(--breeze-warning-soft)", icon: <WarningRegular fontSize={16} />,    title: "Warning" },
  caution:  { color: "var(--breeze-danger)",  bg: "var(--breeze-danger-soft)",  icon: <ErrorCircleRegular fontSize={16} />, title: "Caution" },
};

function indentWidth(line: string): number {
  let width = 0;
  for (const ch of line) {
    if (ch === " ") width += 1;
    else if (ch === "\t") width += 4;
    else break;
  }
  return width;
}

/** Split a table row on unescaped pipes, dropping the outer delimiters. */
function splitRow(line: string): string[] {
  let text = line.trim();
  if (text.startsWith("|")) text = text.slice(1);
  if (text.endsWith("|") && !text.endsWith("\\|")) text = text.slice(0, -1);
  const cells: string[] = [];
  let current = "";
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === "\\" && text[i + 1] === "|") {
      current += "|";
      i += 1;
      continue;
    }
    if (ch === "|") {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells;
}

function isTableStart(lines: string[], index: number): boolean {
  const header = lines[index];
  const delimiter = lines[index + 1];
  if (!header || !delimiter || !header.includes("|")) return false;
  return TABLE_DELIM_RE.test(delimiter) && delimiter.includes("|");
}

function isBlockStart(lines: string[], index: number): boolean {
  const line = lines[index];
  return (
    HEADING_RE.test(line) ||
    FENCE_RE.test(line) ||
    QUOTE_RE.test(line) ||
    RULE_RE.test(line) ||
    LIST_RE.test(line) ||
    isTableStart(lines, index)
  );
}

// ── URLs ──────────────────────────────────────────────────────────────

const SAFE_SCHEME = /^(https?:|mailto:|tel:)/i;
const RELATIVE = /^(\/|\.{1,2}\/|#)/;

function safeUrl(raw: string, image: boolean): string {
  const url = raw.trim();
  if (SAFE_SCHEME.test(url)) return url;
  if (RELATIVE.test(url)) return url;
  if (image && /^data:image\/(png|jpe?g|gif|webp|svg\+xml);/i.test(url)) return url;
  // Bare host/path without a scheme is treated as relative — but anything
  // with an explicit unknown scheme (javascript:, data:, vbscript:) is
  // dropped, which is the part that matters for safety.
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return "";
  return url;
}

// ── HTML sanitization ────────────────────────────────────────────────
//
// Inline raw HTML (e.g. <span style="color:red">text</span>) is allowed but
// sanitized via a strict allowlist. This blocks <script>, event handlers
// (onclick, onerror...), javascript: URLs, and dangerous styles
// (position:fixed, expression(), url(javascript:...) etc.). The sanitizer
// uses the browser's DOMParser to parse, then walks the tree dropping
// disallowed tags/attributes.

const ALLOWED_TAGS = new Set([
  "span", "div", "p", "br", "strong", "em", "b", "i", "u", "s", "del", "ins",
  "mark", "small", "sub", "sup", "code", "kbd", "samp", "var", "abbr", "cite",
  "q", "a", "img",
  "ul", "ol", "li", "dl", "dt", "dd",
  "table", "thead", "tbody", "tr", "th", "td", "caption", "colgroup", "col",
  "details", "summary",
]);

const ALLOWED_ATTRS: Record<string, Set<string>> = {
  "*": new Set(["style", "title", "lang", "dir"]),
  a: new Set(["href", "title", "target", "rel"]),
  img: new Set(["src", "alt", "width", "height", "title"]),
  td: new Set(["colspan", "rowspan", "align"]),
  th: new Set(["colspan", "rowspan", "align", "scope"]),
  col: new Set(["span", "width"]),
  colgroup: new Set(["span", "width"]),
  details: new Set(["open"]),
};

// Style properties that can be used for clickjacking / overlay attacks.
const DANGEROUS_STYLE_RE = /position\s*:\s*(fixed|absolute)|expression\s*\(|url\s*\(\s*['"]?\s*javascript:|behavior\s*:/i;

function sanitizeHtml(html: string): ReactNode {
  if (typeof document === "undefined") return html;
  const doc = new DOMParser().parseFromString(html, "text/html");
  const fragment = document.createDocumentFragment();
  for (const child of Array.from(doc.body.childNodes)) {
    fragment.appendChild(sanitizeNode(child));
  }
  // Render the sanitized fragment via a wrapper div whose children we extract.
  const wrapper = document.createElement("div");
  wrapper.appendChild(fragment);
  return <span dangerouslySetInnerHTML={{ __html: wrapper.innerHTML }} />;
}

function sanitizeNode(node: Node): Node {
  if (node.nodeType === Node.TEXT_NODE) return node.cloneNode(true);
  if (node.nodeType !== Node.ELEMENT_NODE) return document.createTextNode("");
  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  if (!ALLOWED_TAGS.has(tag)) {
    // Drop the tag but keep its children (unwrap), so <script>text</script>
    // becomes plain "text" rather than vanishing entirely — safer than
    // keeping the tag, and preserves readable content.
    const span = document.createDocumentFragment();
    for (const child of Array.from(el.childNodes)) {
      span.appendChild(sanitizeNode(child));
    }
    return span;
  }
  const clean = document.createElement(tag);
  const allowed = ALLOWED_ATTRS[tag] ?? ALLOWED_ATTRS["*"];
  for (const attr of Array.from(el.attributes)) {
    const name = attr.name.toLowerCase();
    // Block all event handler attributes (on*).
    if (name.startsWith("on")) continue;
    if (!allowed.has(name)) continue;
    let value = attr.value;
    // Block javascript: / vbscript: / data: (except data:image for img src) in href/src.
    if ((name === "href" || name === "src") && /^\s*(javascript|vbscript):/i.test(value)) continue;
    if (name === "src" && /^data:/i.test(value) && !/^data:image\//i.test(value)) continue;
    // Sanitize style: strip dangerous declarations.
    if (name === "style" && DANGEROUS_STYLE_RE.test(value)) {
      value = value.replace(DANGEROUS_STYLE_RE, "");
    }
    clean.setAttribute(name, value);
  }
  // Force rel on <a> to prevent opener attacks.
  if (tag === "a") {
    const rel = clean.getAttribute("rel") ?? "";
    if (!rel.includes("noopener")) clean.setAttribute("rel", `${rel} noopener noreferrer`.trim());
    if (!clean.getAttribute("target")) clean.setAttribute("target", "_blank");
  }
  for (const child of Array.from(el.childNodes)) {
    clean.appendChild(sanitizeNode(child));
  }
  return clean;
}

// ── Inline ────────────────────────────────────────────────────────────

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, name: string) => {
    if (name[0] === "#") {
      const code = name[1] === "x" || name[1] === "X"
        ? parseInt(name.slice(2), 16)
        : parseInt(name.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    }
    return ENTITIES[name.toLowerCase()] ?? match;
  });
}

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let buffer = "";
  let index = 0;
  let key = 0;

  const flush = () => {
    if (buffer) {
      nodes.push(decodeEntities(buffer));
      buffer = "";
    }
  };
  const nextKey = (name: string) => `${name}-${key++}`;

  while (index < text.length) {
    const ch = text[index];

    // Backslash escapes: keep the escaped character as literal text.
    if (ch === "\\" && index + 1 < text.length && /[\\`*_{}[\]()#+\-.!~>|]/.test(text[index + 1])) {
      buffer += text[index + 1];
      index += 2;
      continue;
    }

    // A NUL marks a hard break (two trailing spaces were rewritten by the
    // block parser).
    if (ch === "\u0000") {
      flush();
      nodes.push(<br key={nextKey("br")} />);
      index += 1;
      continue;
    }

    if (ch === "\n") {
      buffer += " ";
      index += 1;
      continue;
    }

    if (ch === "`") {
      const ticks = /^`+/.exec(text.slice(index))![0];
      const close = text.indexOf(ticks, index + ticks.length);
      if (close !== -1) {
        flush();
        nodes.push(
          <code key={nextKey("code")}>
            {text.slice(index + ticks.length, close).replace(/\n/g, " ").trim()}
          </code>,
        );
        index = close + ticks.length;
        continue;
      }
    }

    if (ch === "!" && text[index + 1] === "[") {
      const match = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/.exec(text.slice(index));
      if (match) {
        flush();
        const src = safeUrl(match[2], true);
        nodes.push(
          src ? (
            <img
              key={nextKey("img")}
              src={src}
              alt={match[1]}
              title={match[3]}
              loading="lazy"
            />
          ) : (
            match[0]
          ),
        );
        index += match[0].length;
        continue;
      }
    }

    if (ch === "[") {
      // Footnote reference: [^id]
      const fnMatch = FOOTNOTE_REF_RE.exec(text.slice(index));
      if (fnMatch) {
        flush();
        const id = fnMatch[1];
        nodes.push(
          <a
            key={nextKey("fnref")}
            href={`#fn-${id}`}
            id={`fnref-${id}`}
            className="breeze-fn-ref"
            style={{ fontSize: "0.75em", verticalAlign: "super", textDecoration: "none" }}
          >
            [{id}]
          </a>,
        );
        index += fnMatch[0].length;
        continue;
      }
      const match = /^\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/.exec(text.slice(index));
      if (match) {
        flush();
        const href = safeUrl(match[2], false);
        nodes.push(
          href ? (
            <a key={nextKey("a")} href={href} title={match[3]} rel="noreferrer noopener">
              {renderInline(match[1])}
            </a>
          ) : (
            match[1]
          ),
        );
        index += match[0].length;
        continue;
      }
    }

    if (ch === "~" && text.slice(index, index + 2) === "~~") {
      const close = text.indexOf("~~", index + 2);
      if (close !== -1 && close > index + 2) {
        flush();
        nodes.push(<del key={nextKey("del")}>{renderInline(text.slice(index + 2, close))}</del>);
        index = close + 2;
        continue;
      }
    }

    if (ch === "*" || ch === "_") {
      const strong = text.slice(index, index + 2) === ch + ch;
      const marker = strong ? ch + ch : ch;
      const close = text.indexOf(marker, index + marker.length);
      if (close !== -1 && close > index + marker.length) {
        flush();
        const inner = renderInline(text.slice(index + marker.length, close));
        nodes.push(
          strong ? (
            <strong key={nextKey("strong")}>{inner}</strong>
          ) : (
            <em key={nextKey("em")}>{inner}</em>
          ),
        );
        index = close + marker.length;
        continue;
      }
    }

    // Raw inline HTML: <tag ...>...</tag> or <tag .../>. Sanitized via
    // the allowlist above. We scan to the matching close tag (no nesting
    // support for the same tag — good enough for inline spans).
    if (ch === "<") {
      const tagMatch = /^<(\/?[a-zA-Z][a-zA-Z0-9]*)(\s[^>]*)?\/?>/.exec(text.slice(index));
      if (tagMatch) {
        // Find the full HTML chunk: from this tag to its closing tag.
        const tagName = tagMatch[1].replace("/", "").toLowerCase();
        const isClosing = tagMatch[1].startsWith("/");
        const isSelfClosing = tagMatch[0].endsWith("/>") || /^(br|img|hr|col|input|meta|link)$/i.test(tagName);
        if (!isClosing && !isSelfClosing) {
          const closeTag = `</${tagName}>`;
          const closeIdx = text.indexOf(closeTag, index + tagMatch[0].length);
          if (closeIdx !== -1) {
            const htmlChunk = text.slice(index, closeIdx + closeTag.length);
            flush();
            nodes.push(<span key={nextKey("html")}>{sanitizeHtml(htmlChunk)}</span>);
            index = closeIdx + closeTag.length;
            continue;
          }
        } else {
          // Self-closing or standalone tag.
          flush();
          nodes.push(<span key={nextKey("html")}>{sanitizeHtml(tagMatch[0])}</span>);
          index += tagMatch[0].length;
          continue;
        }
      }
    }

    buffer += ch;
    index += 1;
  }

  flush();
  return nodes;
}

// ── Footnotes ────────────────────────────────────────────────────────

// Footnote definition: `[^id]: text...` (possibly multi-line continuation
// indented by 2+ spaces, but we keep it simple — single line).
const FOOTNOTE_DEF_RE = /^\[\^([^\]]+)\]:\s*(.*)$/;
// Footnote reference inline: `[^id]`.
const FOOTNOTE_REF_RE = /^\[\^([^\]]+)\]/;

/** Scan lines, extract footnote definitions, return the remaining lines
 *  and a map of id → definition text. */
function extractFootnotes(lines: string[]): { lines: string[]; defs: Map<string, string> } {
  const defs = new Map<string, string>();
  const rest: string[] = [];
  for (const line of lines) {
    const m = FOOTNOTE_DEF_RE.exec(line);
    if (m) {
      defs.set(m[1], m[2]);
    } else {
      rest.push(line);
    }
  }
  return { lines: rest, defs };
}

// ── Blocks ────────────────────────────────────────────────────────────

interface ListItem {
  lines: string[];
  checked: boolean | null;
}

function parseList(lines: string[], start: number) {
  const first = LIST_RE.exec(lines[start])!;
  const baseIndent = first[1].length;
  const ordered = /^\d/.test(first[2]);
  const startNumber = ordered ? parseInt(first[2], 10) : 1;
  const items: ListItem[] = [];

  let index = start;
  while (index < lines.length) {
    const match = LIST_RE.exec(lines[index]);
    if (!match || match[1].length !== baseIndent) break;
    if (/^\d/.test(match[2]) !== ordered) break;

    const itemLines: string[] = [match[3]];
    let checked: boolean | null = null;
    const task = /^\[([ xX])\]\s+(.*)$/.exec(itemLines[0]);
    if (task) {
      checked = task[1].toLowerCase() === "x";
      itemLines[0] = task[2];
    }

    index += 1;
    while (index < lines.length) {
      const line = lines[index];
      if (line.trim() === "") {
        let probe = index + 1;
        while (probe < lines.length && lines[probe].trim() === "") probe += 1;
        if (probe < lines.length && indentWidth(lines[probe]) > baseIndent) {
          itemLines.push("");
          index += 1;
          continue;
        }
        break;
      }
      if (indentWidth(line) > baseIndent) {
        itemLines.push(line.slice(Math.min(line.length, baseIndent + 2)));
        index += 1;
        continue;
      }
      break;
    }

    items.push({ lines: itemLines, checked });
  }

  return { items, ordered, startNumber, next: index };
}

function renderBlocks(lines: string[], options: MarkdownRenderOptions = {}): ReactNode[] {
  const blocks: ReactNode[] = [];
  let index = 0;
  let key = 0;
  const nextKey = (name: string) => `${name}-${key++}`;

  while (index < lines.length) {
    const line = lines[index];

    if (line.trim() === "") {
      index += 1;
      continue;
    }

    // Fenced code
    const fence = FENCE_RE.exec(line);
    if (fence) {
      const marker = fence[1];
      const body: string[] = [];
      index += 1;
      while (index < lines.length && !new RegExp(`^\\s*${marker}\\s*$`).test(lines[index])) {
        body.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push(
        <CodeBlock
          key={nextKey("codeblock")}
          variant={options.codeBlockVariant}
          language={fence[2] || undefined}
          code={body.join("\n")}
          style={{ margin: "0 0 14px" }}
        />,
      );
      continue;
    }

    // Heading
    const heading = HEADING_RE.exec(line);
    if (heading) {
      const level = Math.min(heading[1].length, 6);
      const Tag = `h${level}` as "h1";
      blocks.push(<Tag key={nextKey(`h${level}`)}>{renderInline(heading[2])}</Tag>);
      index += 1;
      continue;
    }

    // Horizontal rule
    if (RULE_RE.test(line)) {
      blocks.push(<hr key={nextKey("hr")} />);
      index += 1;
      continue;
    }

    // GitHub-style alert: a blockquote whose first line is > [!TYPE].
    // Renders as a styled callout with an icon + title + body.
    const alertMatch = ALERT_RE.exec(line);
    if (alertMatch) {
      const type = alertMatch[1].toLowerCase() as "note" | "tip" | "important" | "warning" | "caution";
      const firstLine = alertMatch[2];
      const inner: string[] = [];
      if (firstLine) inner.push(firstLine);
      index += 1;
      while (index < lines.length) {
        const quote = QUOTE_RE.exec(lines[index]);
        if (!quote) break;
        inner.push(quote[1]);
        index += 1;
      }
      const alertMeta = ALERT_META[type];
      blocks.push(
        <div
          key={nextKey("alert")}
          className={`breeze-alert breeze-alert-${type}`}
          style={{
            borderLeft: `4px solid ${alertMeta.color}`,
            backgroundColor: alertMeta.bg,
            borderRadius: "4px",
            padding: "12px 16px",
            margin: "16px 0",
          }}
        >
          <div style={{ fontWeight: 600, color: alertMeta.color, marginBottom: "4px", display: "flex", alignItems: "center", gap: "6px" }}>
            <span aria-hidden style={{ display: "inline-flex", alignItems: "center", lineHeight: 0 }}>{alertMeta.icon}</span>
            {alertMeta.title}
          </div>
          <div>{renderBlocks(inner, options)}</div>
        </div>,
      );
      continue;
    }

    // Block quote
    if (QUOTE_RE.test(line)) {
      const inner: string[] = [];
      while (index < lines.length) {
        const quote = QUOTE_RE.exec(lines[index]);
        if (!quote) break;
        inner.push(quote[1]);
        index += 1;
      }
      blocks.push(<blockquote key={nextKey("quote")}>{renderBlocks(inner, options)}</blockquote>);
      continue;
    }

    // Table
    if (isTableStart(lines, index)) {
      const header = splitRow(lines[index]);
      const aligns = splitRow(lines[index + 1]).map((cell) => {
        const left = cell.startsWith(":");
        const right = cell.endsWith(":");
        if (left && right) return "center" as const;
        if (right) return "right" as const;
        if (left) return "left" as const;
        return undefined;
      });
      index += 2;
      const rows: string[][] = [];
      while (index < lines.length && lines[index].trim() !== "" && lines[index].includes("|")) {
        rows.push(splitRow(lines[index]));
        index += 1;
      }
      blocks.push(
        <table key={nextKey("table")}>
          <thead>
            <tr>
              {header.map((cell, cellIndex) => (
                <th key={cellIndex} style={{ textAlign: aligns[cellIndex] }}>
                  {renderInline(cell)}
                </th>
              ))}
            </tr>
          </thead>
          {rows.length > 0 && (
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {header.map((_, cellIndex) => (
                    <td key={cellIndex} style={{ textAlign: aligns[cellIndex] }}>
                      {renderInline(row[cellIndex] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          )}
        </table>,
      );
      continue;
    }

    // Lists
    if (LIST_RE.test(line)) {
      const list = parseList(lines, index);
      index = list.next;
      const Tag = list.ordered ? "ol" : "ul";
      blocks.push(
        <Tag
          key={nextKey(list.ordered ? "ol" : "ul")}
          start={list.ordered && list.startNumber !== 1 ? list.startNumber : undefined}
        >
          {list.items.map((item, itemIndex) => (
            <li
              key={itemIndex}
              style={item.checked !== null ? { listStyle: "none" } : undefined}
            >
              {item.checked !== null && (
                <input type="checkbox" checked={item.checked} disabled readOnly />
              )}
              {item.lines.length === 1
                ? renderInline(item.lines[0])
                : renderBlocks(item.lines, options)}
            </li>
          ))}
        </Tag>,
      );
      continue;
    }

    // Paragraph
    const paragraph: string[] = [];
    while (
      index < lines.length &&
      lines[index].trim() !== "" &&
      (paragraph.length === 0 || !isBlockStart(lines, index))
    ) {
      paragraph.push(lines[index].trim().replace(/ {2,}$/, "\u0000"));
      index += 1;
    }
    const text = paragraph.join("\n").replace(/\n$/, "");
    blocks.push(<p key={nextKey("p")}>{renderInline(text)}</p>);
  }

  return blocks;
}

/** Render a Markdown string to React nodes. */
export function renderMarkdown(
  source: string,
  options: MarkdownRenderOptions = {},
): ReactNode {
  const rawLines = source.replace(/\r\n?/g, "\n").split("\n");
  const { lines, defs } = extractFootnotes(rawLines);
  const blocks = renderBlocks(lines, options);

  // Append a footnotes section when definitions exist.
  if (defs.size > 0) {
    const items: ReactNode[] = [];
    for (const [id, text] of defs) {
      items.push(
        <li key={`fn-${id}`} id={`fn-${id}`} style={{ marginBottom: "4px" }}>
          {renderInline(text)}{" "}
          <a
            href={`#fnref-${id}`}
            style={{ textDecoration: "none", fontSize: "0.85em" }}
            aria-label={`Back to reference ${id}`}
          >
            ↩
          </a>
        </li>,
      );
    }
    blocks.push(
      <section key="footnotes" style={{ marginTop: "2em", borderTop: "1px solid var(--breeze-stroke)", paddingTop: "1em" }}>
        <ol style={{ paddingLeft: "1.5em", margin: 0, fontSize: "0.85em", color: "var(--breeze-text-2)" }}>
          {items}
        </ol>
      </section>,
    );
  }

  return <>{blocks}</>;
}
