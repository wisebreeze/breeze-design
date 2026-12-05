/**
 * BreezeMarkdownEditor — split Markdown workspace.
 *
 *   - Three modes: write, split, preview. `mode` is controlled, `defaultMode`
 *     is uncontrolled.
 *   - Toolbar wraps the current selection (bold, italic, strike, inline code)
 *     or prefixes the selected lines (heading, quote, bullet/numbered list).
 *     `tools` trims the set; `toolbar={false}` removes it entirely.
 *   - Ctrl/Cmd+B / I / K shortcuts, Tab inserts two spaces.
 *   - The right pane is the same Markdown renderer used by `<Markdown>`, so a
 *     preview-only page can skip the editor completely.
 *
 * Usage:
 *   <MarkdownEditor value={doc} onChange={setDoc} />
 *
 *   <MarkdownEditor defaultValue={doc} defaultMode="split" height={520} />
 */

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { Button } from "./Button";
import { Segmented } from "./Segmented";
import { Markdown } from "./Markdown";
import { LinkRegular, ImageRegular, TableRegular } from "./icons";
import { Dropdown } from "./Dropdown";
import type { MenuItem } from "./Menu";
import { Tooltip } from "./Tooltip";

export type MarkdownViewMode = "edit" | "split" | "preview";

export type MarkdownTool =
  | "bold"
  | "italic"
  | "strike"
  | "code"
  | "heading"
  | "quote"
  | "ul"
  | "ol"
  | "link"
  | "image"
  | "table"
  | "hr"
  | "footnote"
  | "alert";

export interface MarkdownEditorProps {
  /** Controlled Markdown source. */
  value?: string;
  /** Initial source when `value` is omitted. */
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Controlled view mode. */
  mode?: MarkdownViewMode;
  /** Initial view mode. Default "edit". */
  defaultMode?: MarkdownViewMode;
  onModeChange?: (mode: MarkdownViewMode) => void;
  /** Toolbar buttons to show. Defaults to all of them. */
  tools?: MarkdownTool[];
  /** Hide the formatting toolbar. Default true (shown). */
  toolbar?: boolean;
  /** Extra controls on the header's right side. */
  actions?: ReactNode;
  /**
   * Sync the editor and preview scroll positions in split mode. Default true.
   * Scrolling one pane moves the other proportionally.
   */
  syncScroll?: boolean;
  /** Editor pane height. Default 420. */
  height?: number | string;
  placeholder?: string;
  /** Accessible label for the source textarea. */
  editorLabel?: string;
  className?: string;
  style?: CSSProperties;
}

const TOOL_META: Record<MarkdownTool, { label: string; glyph: ReactNode }> = {
  bold: { label: "Bold", glyph: <strong>B</strong> },
  italic: { label: "Italic", glyph: <em>I</em> },
  strike: {
    label: "Strikethrough",
    glyph: <span style={{ textDecoration: "line-through" }}>S</span>,
  },
  code: {
    label: "Inline code",
    glyph: <span style={{ fontFamily: "var(--breeze-font-mono)" }}>{"<>"}</span>,
  },
  heading: { label: "Heading", glyph: "H" },
  quote: { label: "Quote", glyph: "❝" },
  ul: { label: "Bullet list", glyph: "•" },
  ol: { label: "Numbered list", glyph: "1." },
  link: { label: "Link", glyph: <LinkRegular fontSize={16} /> },
  image: { label: "Image", glyph: <ImageRegular fontSize={16} /> },
  table: { label: "Table", glyph: <TableRegular fontSize={16} /> },
  hr: { label: "Divider", glyph: "—" },
  footnote: { label: "Footnote", glyph: <span style={{ fontSize: "0.8em", verticalAlign: "super" }}>[^]</span> },
  alert: { label: "Alert", glyph: <span style={{ fontWeight: 600 }}>!</span> },
};

const ALL_TOOLS = Object.keys(TOOL_META) as MarkdownTool[];

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    border: `1px solid ${breeze.color.stroke}`,
    borderRadius: breeze.radius.lg,
    backgroundColor: breeze.color.surface,
    fontFamily: breeze.font.family,
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: "12px",
    padding: "8px 10px",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    backgroundColor: breeze.color.surface,
  },
  headerActions: {
    display: "flex",
    alignItems: "center",
    columnGap: "6px",
    flexShrink: 0,
  },
  toolbar: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: "2px",
    rowGap: "2px",
    padding: "6px 8px",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    backgroundColor: breeze.color.surface,
  },
  panes: {
    display: "flex",
    minHeight: "0",
    "@media (max-width: 720px)": {
      flexDirection: "column",
    },
  },
  editorPane: {
    display: "flex",
    flex: "1 1 0",
    minWidth: "0",
    minHeight: "0",
    backgroundColor: breeze.color.surface2,
  },
  editorPaneSplit: {
    borderRight: `1px solid ${breeze.color.stroke}`,
    "@media (max-width: 720px)": {
      borderRight: "none",
      borderBottom: `1px solid ${breeze.color.stroke}`,
    },
  },
  textarea: {
    flex: "1 1 auto",
    width: "100%",
    minHeight: "0",
    margin: "0",
    padding: "14px 16px",
    border: "none",
    outline: "none",
    resize: "none",
    backgroundColor: "transparent",
    color: breeze.color.text,
    fontFamily: breeze.font.mono,
    fontSize: "13px",
    lineHeight: "20px",
    tabSize: 2,
    caretColor: breeze.color.brand,
    "::placeholder": { color: breeze.color.text3 },
  },
  previewPane: {
    flex: "1 1 0",
    minWidth: "0",
    overflow: "auto",
    padding: "16px 20px",
    backgroundColor: breeze.color.surface,
  },
});

export const MarkdownEditor = forwardRef<HTMLDivElement, MarkdownEditorProps>(
  function MarkdownEditor(
    {
      value,
      defaultValue,
      onChange,
      mode,
      defaultMode = "edit",
      onModeChange,
      tools = ALL_TOOLS,
      toolbar = true,
      actions,
      syncScroll = true,
      height = 420,
      placeholder = "Write Markdown…",
      editorLabel = "Markdown source",
      className,
      style,
    },
    ref,
  ) {
    const styles = useStyles();
    const [draft, setDraft] = useState(defaultValue ?? value ?? "");
    const [innerMode, setInnerMode] = useState<MarkdownViewMode>(defaultMode);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const previewRef = useRef<HTMLDivElement>(null);
    // Guard against scroll-sync feedback loops: when we programmatically set
    // scrollTop on one pane, its scroll event fires and would re-sync the
    // other, which fires again, etc. The flag breaks that cycle.
    const syncingRef = useRef(false);

    useEffect(() => {
      if (value !== undefined) setDraft(value);
    }, [value]);

    const activeMode = mode ?? innerMode;

    const commit = (next: string) => {
      setDraft(next);
      onChange?.(next);
    };

    const changeMode = (next: string) => {
      setInnerMode(next as MarkdownViewMode);
      onModeChange?.(next as MarkdownViewMode);
    };

    const restoreSelection = (start: number, end: number) => {
      requestAnimationFrame(() => {
        const area = textareaRef.current;
        if (!area) return;
        // Focus() forces the textarea to scroll the caret into view, which
        // jumps to the bottom when the caret is near the end of a long doc.
        // Snapshot scrollTop before focus and restore it after, so the
        // viewport stays put; the caret is still set correctly off-screen.
        const savedScroll = area.scrollTop;
        area.focus();
        area.setSelectionRange(start, end);
        if (area.scrollTop !== savedScroll) area.scrollTop = savedScroll;
      });
    };

    // Proportional scroll sync between the editor textarea and the preview
    // pane. Each pane maps its scroll position to a 0..1 ratio of its own
    // scrollable range, then applies that ratio to the other pane — so a
    // short document and a long preview stay aligned top-to-bottom even
    // though their content heights differ.
    const syncScrollTo = useCallback(
      (from: "editor" | "preview") => {
        if (!syncScroll || activeMode !== "split" || syncingRef.current) return;
        const editor = textareaRef.current;
        const preview = previewRef.current;
        if (!editor || !preview) return;
        // During footnote navigation (Markdown.tsx sets data-breeze-fnnav on
        // the preview while smooth-scrolling it), allow preview→editor sync
        // so the editor follows along, but skip editor→preview sync so the
        // editor's cascading scroll event doesn't overwrite the preview's
        // smooth animation target.
        const fnnav = preview.hasAttribute("data-breeze-fnnav");
        if (fnnav && from === "editor") return;
        syncingRef.current = true;
        try {
          if (from === "editor") {
            const range = editor.scrollHeight - editor.clientHeight;
            const ratio = range > 0 ? editor.scrollTop / range : 0;
            const previewRange = preview.scrollHeight - preview.clientHeight;
            preview.scrollTop = Math.round(ratio * previewRange);
          } else {
            const range = preview.scrollHeight - preview.clientHeight;
            const ratio = range > 0 ? preview.scrollTop / range : 0;
            const editorRange = editor.scrollHeight - editor.clientHeight;
            editor.scrollTop = Math.round(ratio * editorRange);
          }
        } finally {
          // Release on the next frame so the triggered scroll event is
          // caught by the guard and doesn't bounce back.
          requestAnimationFrame(() => { syncingRef.current = false; });
        }
      },
      [syncScroll, activeMode],
    );

    const surround = (before: string, after: string, placeholderText: string) => {
      const area = textareaRef.current;
      if (!area) return;
      const start = area.selectionStart;
      const end = area.selectionEnd;
      const selected = draft.slice(start, end) || placeholderText;
      const next = draft.slice(0, start) + before + selected + after + draft.slice(end);
      commit(next);
      restoreSelection(start + before.length, start + before.length + selected.length);
    };

    const prefixLines = (kind: "heading" | "quote" | "ul" | "ol", headingLevel = 2) => {
      const area = textareaRef.current;
      if (!area) return;
      const start = area.selectionStart;
      const end = area.selectionEnd;
      const from = draft.lastIndexOf("\n", start - 1) + 1;
      const found = draft.indexOf("\n", end);
      const to = found === -1 ? draft.length : found;
      const markers = draft
        .slice(from, to)
        .split("\n")
        .map((line, index) => {
          if (kind === "heading") return `${"#".repeat(headingLevel)} ${line}`;
          if (kind === "quote") return `> ${line}`;
          if (kind === "ul") return `- ${line}`;
          return `${index + 1}. ${line}`;
        });
      const nextBlock = markers.join("\n");
      commit(draft.slice(0, from) + nextBlock + draft.slice(to));
      const firstMarker = kind === "ol" ? 3 : kind === "heading" ? headingLevel + 1 : 2;
      restoreSelection(start + firstMarker, end + firstMarker);
    };

    const insertBlock = (snippet: string) => {
      const area = textareaRef.current;
      if (!area) return;
      const start = area.selectionStart;
      const end = area.selectionEnd;
      const before = draft.slice(0, start);
      const after = draft.slice(end);
      const lead = before && !before.endsWith("\n") ? "\n\n" : "";
      const tail = after && !after.startsWith("\n") ? "\n\n" : "";
      const next = before + lead + snippet + tail + after;
      commit(next);
      restoreSelection(start + lead.length, start + lead.length + snippet.length);
    };

    // Insert a GitHub-style alert block: > [!TYPE]\n> body
    const insertAlert = (type: "note" | "tip" | "important" | "warning" | "caution") => {
      const snippet = `> [!${type.toUpperCase()}]\n> Alert content`;
      const area = textareaRef.current;
      if (!area) return;
      const start = area.selectionStart;
      const end = area.selectionEnd;
      const before = draft.slice(0, start);
      const after = draft.slice(end);
      const lead = before && !before.endsWith("\n") ? "\n\n" : "";
      const tail = after && !after.startsWith("\n") ? "\n\n" : "";
      const next = before + lead + snippet + tail + after;
      commit(next);
      // Select the "Alert content" placeholder so the user can type over it.
      const contentStart = start + lead.length + snippet.indexOf("Alert content");
      restoreSelection(contentStart, contentStart + "Alert content".length);
    };

    const insertLink = (image: boolean) => {
      const area = textareaRef.current;
      if (!area) return;
      const start = area.selectionStart;
      const end = area.selectionEnd;
      const selected = draft.slice(start, end) || (image ? "alt" : "link");
      const prefix = image ? "![" : "[";
      const snippet = `${prefix}${selected}](url)`;
      const next = draft.slice(0, start) + snippet + draft.slice(end);
      commit(next);
      const urlStart = start + prefix.length + selected.length + 2;
      restoreSelection(urlStart, urlStart + 3);
    };

    const runTool = (tool: MarkdownTool) => {
      switch (tool) {
        case "bold":
          surround("**", "**", "bold");
          break;
        case "italic":
          surround("*", "*", "italic");
          break;
        case "strike":
          surround("~~", "~~", "strike");
          break;
        case "code": {
          const area = textareaRef.current;
          const selected = area
            ? draft.slice(area.selectionStart, area.selectionEnd)
            : "";
          if (selected.includes("\n")) insertBlock(`\`\`\`\n${selected}\n\`\`\``);
          else surround("`", "`", "code");
          break;
        }
        case "heading":
          prefixLines("heading");
          break;
        case "quote":
          prefixLines("quote");
          break;
        case "ul":
          prefixLines("ul");
          break;
        case "ol":
          prefixLines("ol");
          break;
        case "link":
          insertLink(false);
          break;
        case "image":
          insertLink(true);
          break;
        case "table":
          insertBlock("| Column | Column |\n| --- | --- |\n| Cell | Cell |");
          break;
        case "hr":
          insertBlock("---");
          break;
        case "footnote": {
          // Insert a footnote reference [^n] at the caret and append a
          // matching definition at the end of the document. n is the next
          // unused footnote number.
          const area = textareaRef.current;
          if (!area) break;
          const existing = draft.match(/\[\^(\d+)\]/g) ?? [];
          const maxN = existing.reduce((m, s) => Math.max(m, parseInt(s.slice(2, -1), 10)), 0);
          const n = maxN + 1;
          const start = area.selectionStart;
          const end = area.selectionEnd;
          const ref = `[^${n}]`;
          const before = draft.slice(0, start);
          const after = draft.slice(end);
          const needsNewline = before.length > 0 && !before.endsWith("\n");
          const body = before + (needsNewline ? "" : "") + ref + after;
          const defLead = body.length > 0 && !body.endsWith("\n") ? "\n\n" : "";
          const next = body + defLead + `[^${n}]: footnote text`;
          commit(next);
          // Select the placeholder "footnote text" at the end.
          const defTextStart = next.length - "footnote text".length;
          restoreSelection(defTextStart, next.length);
          break;
        }
        case "alert": {
          // Handled by the Dropdown in the toolbar, not runTool. Kept here
          // for completeness; the toolbar renders a Dropdown that calls
          // insertAlert directly.
          break;
        }
      }
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === "Tab" && !event.shiftKey) {
        event.preventDefault();
        const area = event.currentTarget;
        const start = area.selectionStart;
        const end = area.selectionEnd;
        commit(`${draft.slice(0, start)}  ${draft.slice(end)}`);
        restoreSelection(start + 2, start + 2);
        return;
      }
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "b") {
        event.preventDefault();
        surround("**", "**", "bold");
      } else if (key === "i") {
        event.preventDefault();
        surround("*", "*", "italic");
      } else if (key === "k") {
        event.preventDefault();
        insertLink(false);
      }
    };

    const showEditor = activeMode !== "preview";
    const showPreview = activeMode !== "edit";

    return (
      <div
        ref={ref}
        className={[styles.root, className].filter(Boolean).join(" ")}
        style={style}
      >
        <div className={styles.header}>
          <Segmented
            size="sm"
            value={activeMode}
            onChange={changeMode}
            options={[
              { label: "Write", value: "edit" },
              { label: "Split", value: "split" },
              { label: "Preview", value: "preview" },
            ]}
          />
          {actions && <div className={styles.headerActions}>{actions}</div>}
        </div>

        {toolbar && showEditor && (
          <div className={styles.toolbar}>
            {tools.map((tool) => {
              if (tool === "heading") {
                const headingItems: MenuItem[] = [1, 2, 3, 4, 5, 6].map((level) => ({
                  key: `h${level}`,
                  label: `Heading ${level}`,
                  onClick: () => prefixLines("heading", level),
                }));
                return (
                  <Tooltip key="heading" content="Heading" placement="bottom">
                    <Dropdown
                      items={headingItems}
                      variant="text"
                      size="sm"
                      iconOnly
                      icon={<span style={{ color: breeze.color.text2 }}>H</span>}
                    />
                  </Tooltip>
                );
              }
              if (tool === "alert") {
                const alertItems: MenuItem[] = (
                  ["note", "tip", "important", "warning", "caution"] as const
                ).map((t) => ({
                  key: `alert-${t}`,
                  label: t.charAt(0).toUpperCase() + t.slice(1),
                  onClick: () => insertAlert(t),
                }));
                return (
                  <Tooltip key="alert" content="Alert" placement="bottom">
                    <Dropdown
                      items={alertItems}
                      variant="text"
                      size="sm"
                      iconOnly
                      icon={<span style={{ color: breeze.color.text2, fontWeight: 600 }}>!</span>}
                    />
                  </Tooltip>
                );
              }
              return (
                <Tooltip key={tool} content={TOOL_META[tool].label} placement="bottom">
                  <Button
                    variant="text"
                    size="sm"
                    // Inline so Button's size class cannot win the padding
                    // declaration through atomic-class order.
                    style={{ minWidth: "30px", paddingInline: "6px", color: breeze.color.text2 }}
                    aria-label={TOOL_META[tool].label}
                    onClick={() => runTool(tool)}
                  >
                    {TOOL_META[tool].glyph}
                  </Button>
                </Tooltip>
              );
            })}
          </div>
        )}

        <div className={styles.panes} style={{ height }}>
          {showEditor && (
            <div
              className={[
                styles.editorPane,
                showPreview ? styles.editorPaneSplit : "",
              ].filter(Boolean).join(" ")}
            >
              <textarea
                ref={textareaRef}
                className={styles.textarea}
                value={draft}
                onChange={(event) => commit(event.target.value)}
                onKeyDown={handleKeyDown}
                onScroll={() => syncScrollTo("editor")}
                placeholder={placeholder}
                aria-label={editorLabel}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
              />
            </div>
          )}
          {showPreview && (
            <div
              ref={previewRef}
              className={styles.previewPane}
              onScroll={() => syncScrollTo("preview")}
            >
              <Markdown value={draft} />
            </div>
          )}
        </div>
      </div>
    );
  },
);
