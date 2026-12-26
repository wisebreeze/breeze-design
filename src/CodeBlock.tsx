/**
 * BreezeCodeBlock — framed source snippet with a header, line numbers and
 * optional editing.
 *
 *   - `variant`: "basic" (default) keeps the header, line-number gutter and
 *     copy action; "bare" drops them so only the framed source remains.
 *   - Header shows `filename` and/or `language`, plus an `actions` slot on
 *     the right. A copy button is built in (`copyable`, default true).
 *   - Body renders line numbers that stay aligned when `wrap` is enabled:
 *     each logical line can occupy several visual rows, and the number sits
 *     on its first row.
 *   - `editable` swaps the static text for a textarea with the same font
 *     metrics, so the caret, line numbers and wrapping agree. Tab inserts
 *     two spaces instead of moving focus.
 *   - `wrap` toggles soft wrapping; when off, long lines scroll
 *     horizontally with the gutter pinned to the left.
 *
 * Usage:
 *   <CodeBlock filename="app.tsx" language="tsx" code={source} />
 *
 *   <CodeBlock
 *     language="json"
 *     code={payload}
 *     editable
 *     wrap
 *     maxHeight={240}
 *     onChange={setPayload}
 *   />
 */

import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { makeStyles } from "./style/react";
import { breeze } from "./tokens";
import { Button } from "./Button";
import { CheckmarkRegular, ClipboardRegular } from "./icons";

// Fixed line box so the gutter, mirror and textarea all agree without
// reading computed styles on every keystroke.
const LINE_HEIGHT = 20;
const FONT_SIZE = "13px";
// Horizontal padding of the code cell — the mirror has to wrap at the same
// width the text layer actually gets, not the raw scroll viewport.
const CODE_PADDING_X = 16;

export type CodeBlockVariant = "basic" | "bare";

export interface CodeBlockProps {
  /** Visual preset. "basic" shows the header, gutter and copy action;
   *  "bare" drops the header, line numbers and copy button by default. */
  variant?: CodeBlockVariant;
  /** Controlled source text. */
  code?: string;
  /** Initial text when `code` is not supplied. */
  defaultCode?: string;
  /** File name shown at the start of the header. */
  filename?: string;
  /** Language label shown after the file name (or alone). */
  language?: string;
  /** Extra controls rendered to the right of the header, before the copy button. */
  actions?: ReactNode;
  /** Show the built-in copy button. Default true for "basic", false for "bare". */
  copyable?: boolean;
  /** Render the line-number gutter. Default true for "basic", false for "bare". */
  lineNumbers?: boolean;
  /** Replace the static text with an editable textarea. Default false. */
  editable?: boolean;
  /** Soft-wrap long lines. Default false (horizontal scroll). */
  wrap?: boolean;
  /** Scroll container cap. Default 360. */
  maxHeight?: number | string;
  /** Fires on every edit when `editable` is set. */
  onChange?: (code: string) => void;
  /** Fires after a successful copy. */
  onCopy?: (code: string) => void;
  className?: string;
  style?: CSSProperties;
  /** Accessible label for the editable textarea. */
  editorLabel?: string;
}

const useStyles = makeStyles({
  root: {
    display: "block",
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
    padding: "8px 12px",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    backgroundColor: breeze.color.surface,
  },
  heading: {
    display: "flex",
    alignItems: "center",
    columnGap: "8px",
    minWidth: "0",
  },
  filename: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    fontFamily: breeze.font.mono,
    fontSize: breeze.text.xs,
    fontWeight: breeze.weight.medium,
    color: breeze.color.text2,
  },
  language: {
    flexShrink: 0,
    padding: "1px 6px",
    border: `1px solid ${breeze.color.stroke}`,
    borderRadius: breeze.radius.sm,
    fontFamily: breeze.font.mono,
    fontSize: "10px",
    lineHeight: "16px",
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    color: breeze.color.text3,
  },
  headerActions: {
    display: "flex",
    alignItems: "center",
    columnGap: "4px",
    flexShrink: 0,
  },
  copied: {
    color: breeze.color.success,
  },
  body: {
    overflow: "auto",
    backgroundColor: breeze.color.surface2,
    overscrollBehavior: "contain",
  },
  inner: {
    display: "flex",
    alignItems: "stretch",
    minWidth: "max-content",
  },
  gutter: {
    position: "sticky",
    left: "0",
    zIndex: 1,
    flexShrink: 0,
    padding: "12px 10px 12px 12px",
    borderRight: `1px solid ${breeze.color.stroke}`,
    backgroundColor: breeze.color.surface2,
    textAlign: "right",
    userSelect: "none",
    cursor: "default",
  },
  lineNumber: {
    display: "block",
    height: `${LINE_HEIGHT}px`,
    lineHeight: `${LINE_HEIGHT}px`,
    fontFamily: breeze.font.mono,
    fontSize: "12px",
    color: breeze.color.text3,
    fontVariantNumeric: "tabular-nums",
  },
  code: {
    flex: "1 1 auto",
    position: "relative",
    padding: "12px 16px",
    minWidth: "0",
  },
  pre: {
    margin: "0",
    fontFamily: breeze.font.mono,
    fontSize: FONT_SIZE,
    lineHeight: `${LINE_HEIGHT}px`,
    color: breeze.color.text,
    tabSize: 2,
  },
  // Non-editable code uses a <code> child; pin its font explicitly because
  // the UA stylesheet switches <code> to its own generic monospace, which
  // would diverge from the textarea/pre metrics when `editable` is on.
  codeText: {
    fontFamily: breeze.font.mono,
    fontSize: "inherit",
    fontWeight: "inherit",
    lineHeight: "inherit",
  },
  textarea: {
    display: "block",
    boxSizing: "border-box",
    margin: "0",
    padding: "0",
    border: "none",
    outline: "none",
    resize: "none",
    overflow: "hidden",
    backgroundColor: "transparent",
    color: breeze.color.text,
    fontFamily: breeze.font.mono,
    fontSize: FONT_SIZE,
    lineHeight: `${LINE_HEIGHT}px`,
    tabSize: 2,
    caretColor: breeze.color.brand,
    whiteSpace: "pre",
    overflowWrap: "break-word",
  },
  // Hidden twin of the text layer. Its per-line blocks give the exact
  // height of every logical line after wrapping, which is what keeps the
  // gutter in sync without scroll listeners.
  mirror: {
    position: "absolute",
    top: "12px",
    left: "16px",
    visibility: "hidden",
    pointerEvents: "none",
    fontFamily: breeze.font.mono,
    fontSize: FONT_SIZE,
    lineHeight: `${LINE_HEIGHT}px`,
    tabSize: 2,
    whiteSpace: "pre",
    overflowWrap: "break-word",
  },
  mirrorLine: {
    minHeight: `${LINE_HEIGHT}px`,
  },
});

interface Metrics {
  heights: number[];
  width: number;
}

const INITIAL_METRICS: Metrics = { heights: [], width: 0 };

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path (insecure origins, denied permission).
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export const CodeBlock = forwardRef<HTMLDivElement, CodeBlockProps>(
  function CodeBlock(
    {
      variant = "basic",
      code,
      defaultCode,
      filename,
      language,
      actions,
      copyable,
      lineNumbers,
      editable = false,
      wrap = false,
      maxHeight = 360,
      onChange,
      onCopy,
      className,
      style,
      editorLabel,
    },
    ref,
  ) {
    const styles = useStyles();
    const resolvedCopyable = copyable ?? variant !== "bare";
    const resolvedLineNumbers = lineNumbers ?? variant !== "bare";
    const [draft, setDraft] = useState(defaultCode ?? code ?? "");
    const [copied, setCopied] = useState(false);
    const [metrics, setMetrics] = useState<Metrics>(INITIAL_METRICS);

    const scrollRef = useRef<HTMLDivElement>(null);
    const gutterRef = useRef<HTMLDivElement>(null);
    const mirrorRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Treat `code` as the source of truth whenever the caller changes it,
    // but keep local edits alive if the caller does not echo them back.
    useEffect(() => {
      if (code !== undefined) setDraft(code);
    }, [code]);

    useEffect(() => {
      return () => {
        if (copyTimer.current) clearTimeout(copyTimer.current);
      };
    }, []);

    const lines = useMemo(() => draft.split("\n"), [draft]);

    const commit = useCallback(
      (next: string) => {
        setDraft(next);
        onChange?.(next);
      },
      [onChange],
    );

    // Measure wrapped line boxes. The mirror element shares the text layer's
    // font, padding box and available width, so its block children report
    // the same heights the textarea/pre will use.
    useLayoutEffect(() => {
      const scroll = scrollRef.current;
      const mirror = mirrorRef.current;
      if (!scroll || !mirror) return;

      const measure = () => {
        const available = Math.max(
          40,
          scroll.clientWidth -
            (gutterRef.current?.offsetWidth ?? 0) -
            CODE_PADDING_X * 2,
        );
        mirror.style.whiteSpace = wrap ? "pre-wrap" : "pre";
        mirror.style.width = wrap ? `${available}px` : "max-content";
        // Forcing a layout read here is intentional: the width change above
        // must be applied before the heights are read.
        const heights = Array.from(mirror.children).map((child) =>
          Math.max(LINE_HEIGHT, (child as HTMLElement).offsetHeight),
        );
        const width = wrap
          ? available
          : Math.max(available, mirror.scrollWidth);
        setMetrics((prev) =>
          prev.width === width &&
          prev.heights.length === heights.length &&
          prev.heights.every((h, i) => h === heights[i])
            ? prev
            : { heights, width },
        );
      };

      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(scroll);
      if (gutterRef.current) observer.observe(gutterRef.current);
      return () => observer.disconnect();
    }, [draft, wrap, resolvedLineNumbers]);

    const totalHeight = resolvedLineNumbers
      ? metrics.heights.reduce((sum, h) => sum + h, 0)
      : lines.length * LINE_HEIGHT;

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key !== "Tab" || event.shiftKey) return;
      event.preventDefault();
      const area = event.currentTarget;
      const start = area.selectionStart;
      const end = area.selectionEnd;
      const next = `${draft.slice(0, start)}  ${draft.slice(end)}`;
      commit(next);
      requestAnimationFrame(() => {
        area.selectionStart = start + 2;
        area.selectionEnd = start + 2;
      });
    };

    const handleCopy = async () => {
      const ok = await copyToClipboard(draft);
      if (!ok) return;
      setCopied(true);
      onCopy?.(draft);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1500);
    };

    const hasHeader =
      filename !== undefined ||
      language !== undefined ||
      actions !== undefined ||
      resolvedCopyable;

    const textWidth = wrap ? "100%" : `${metrics.width}px`;

    return (
      <div
        ref={ref}
        className={[styles.root, className].filter(Boolean).join(" ")}
        style={style}
      >
        {hasHeader && (
          <div className={styles.header}>
            <div className={styles.heading}>
              {filename && <span className={styles.filename}>{filename}</span>}
              {language && <span className={styles.language}>{language}</span>}
            </div>
            <div className={styles.headerActions}>
              {actions}
              {resolvedCopyable && (
                <Button
                  variant="text"
                  size="sm"
                  icon={
                    copied ? (
                      <CheckmarkRegular className={styles.copied} />
                    ) : (
                      <ClipboardRegular />
                    )
                  }
                  aria-label={copied ? "Copied" : "Copy code"}
                  title={copied ? "Copied" : "Copy code"}
                  onClick={handleCopy}
                />
              )}
            </div>
          </div>
        )}

        <div
          ref={scrollRef}
          className={styles.body}
          style={{ maxHeight }}
        >
          <div className={styles.inner}>
            {resolvedLineNumbers && (
              <div
                ref={gutterRef}
                className={styles.gutter}
                aria-hidden="true"
              >
                {metrics.heights.map((height, index) => (
                  <span
                    key={index}
                    className={styles.lineNumber}
                    style={{ height: `${height}px` }}
                  >
                    {index + 1}
                  </span>
                ))}
              </div>
            )}

            <div
              className={styles.code}
              style={wrap ? undefined : { minWidth: metrics.width || undefined }}
            >
              {editable ? (
                <textarea
                  ref={textareaRef}
                  className={styles.textarea}
                  value={draft}
                  onChange={(event) => commit(event.target.value)}
                  onKeyDown={handleKeyDown}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  wrap={wrap ? "soft" : "off"}
                  aria-label={editorLabel ?? (filename ? `${filename} code` : "Code editor")}
                  style={{
                    width: textWidth,
                    height: `${Math.max(totalHeight, LINE_HEIGHT)}px`,
                    whiteSpace: wrap ? "pre-wrap" : "pre",
                  }}
                />
              ) : (
                <pre
                  className={styles.pre}
                  style={{
                    whiteSpace: wrap ? "pre-wrap" : "pre",
                    minHeight: `${Math.max(totalHeight, LINE_HEIGHT)}px`,
                  }}
                >
                  <code className={styles.codeText}>{draft}</code>
                </pre>
              )}

              <div ref={mirrorRef} className={styles.mirror} aria-hidden="true">
                {lines.map((line, index) => (
                  <div key={index} className={styles.mirrorLine}>
                    {line === "" ? "\u200b" : line}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  },
);
