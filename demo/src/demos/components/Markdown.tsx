import { useState } from "react";
import { Button, Markdown, MarkdownEditor } from "@breeze-design/react";

const sectionTitle: React.CSSProperties = {
  margin: "0 0 8px",
  fontSize: "15px",
  fontWeight: 600,
  color: "var(--breeze-text)",
};
const sectionDesc: React.CSSProperties = {
  margin: "0 0 12px",
  fontSize: "13px",
  color: "var(--breeze-text-2)",
};

const SAMPLE = [
  "# Markdown preview",
  "",
  "A **rendered** document with `inline code`, an [external link](https://example.com), and a few *italics* for good measure.",
  "",
  "![Gradient cover](/markdown-cover.svg)",
  "",
  "## Tables",
  "",
  "| Feature | Status | Notes |",
  "| :--- | :---: | ---: |",
  "| Tables | Done | Alignment via `:` |",
  "| Images | Done | Relative and remote URLs |",
  "| Raw HTML | Ignored | Shown as text, never executed |",
  "",
  "## Lists",
  "",
  "- Supports nesting",
  "  - Second level",
  "  - Sibling item",
  "- Back to the top",
  "",
  "1. Ordered items",
  "2. Keep the source numbers",
  "3. Or start at any number",
  "",
  "- [x] Preview pane",
  "- [ ] Export to HTML",
  "",
  "> Quotes keep their accent line, and **inline formatting** still works inside.",
  "",
  "~~~tsx",
  "export function greet(name: string) {",
  "  return `Hello, ${name}`;",
  "}",
  "~~~",
  "",
  "---",
  "",
  "That is the whole surface: headings, paragraphs, hard breaks, code, quotes, lists, tables, links, images and rules.",
].join("\n");

const CODE_SAMPLE = [
  "Fenced blocks render through `CodeBlock`; `codeBlockVariant` picks its preset.",
  "",
  "```tsx",
  "export function greet(name: string) {",
  "  return `Hello, ${name}`;",
  "}",
  "```",
].join("\n");

export default function MarkdownDemo() {
  const [doc, setDoc] = useState(SAMPLE);

  return (
    <div style={{ maxWidth: "960px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Markdown</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Dependency-free Markdown renderer plus a split editor with a formatting toolbar and live preview.
        </p>
      </header>

      <section
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "32px",
          background: "var(--breeze-surface)",
          border: "1px solid var(--breeze-stroke)",
          borderRadius: "12px",
          padding: "24px",
        }}
      >
        <div>
          <h3 style={sectionTitle}>Preview only</h3>
          <p style={sectionDesc}>
            `Markdown` renders a string and nothing else — no header, no toolbar, no mode switch. Raw HTML stays
            text.
          </p>
          <div
            style={{
              padding: "8px 24px",
              border: "1px solid var(--breeze-stroke)",
              borderRadius: "12px",
              background: "var(--breeze-surface)",
            }}
          >
            <Markdown value={SAMPLE} />
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Code block presets</h3>
          <p style={sectionDesc}>
            Fenced code uses `CodeBlock`. Pass `codeBlockVariant="basic"` for the header, gutter and copy button,
            or `"bare"` for just the framed source.
          </p>
          <div style={{ display: "grid", gap: "16px" }}>
            <Markdown value={CODE_SAMPLE} />
            <Markdown value={CODE_SAMPLE} codeBlockVariant="bare" />
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Editor</h3>
          <p style={sectionDesc}>
            Write / Split / Preview in the header. The toolbar wraps selections, and Ctrl/Cmd + B, I, K work on the
            focused textarea.
          </p>
          <MarkdownEditor
            value={doc}
            onChange={setDoc}
            height={380}
            actions={
              <Button variant="text" size="sm" onClick={() => setDoc(SAMPLE)}>
                Reset
              </Button>
            }
          />
        </div>

        <div>
          <h3 style={sectionTitle}>Split workspace</h3>
          <p style={sectionDesc}>
            `defaultMode="split"` opens source and preview side by side; the panes stack on narrow screens.
          </p>
          <MarkdownEditor value={doc} onChange={setDoc} defaultMode="split" height={460} />
        </div>

        <div>
          <h3 style={sectionTitle}>Trimmed toolbar</h3>
          <p style={sectionDesc}>
            `tools` keeps only the buttons a screen needs. Set `toolbar={"{false}"}` to remove the row entirely.
          </p>
          <MarkdownEditor
            value={doc}
            onChange={setDoc}
            tools={["bold", "italic", "link", "code"]}
            height={300}
            placeholder="Start typing Markdown…"
          />
        </div>
      </section>
    </div>
  );
}
