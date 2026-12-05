/**
 * BreezeMarkdown — rendered Markdown, no chrome.
 *
 * Pairs with MarkdownEditor: the editor owns the toolbar and panes, this
 * component only renders. Pass raw Markdown in `value`; raw HTML is shown
 * as text, never executed.
 *
 * Usage:
 *   <Markdown value={doc} />
 */

import {
  forwardRef,
  useCallback,
  type CSSProperties,
  type MouseEvent,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { renderMarkdown } from "./markdownParser";

export interface MarkdownProps {
  /** Markdown source. */
  value: string;
  className?: string;
  style?: CSSProperties;
}

export const useMarkdownStyles = makeStyles({
  root: {
    fontSize: "14px",
    lineHeight: "1.7",
    color: breeze.color.text,
    wordBreak: "break-word",
    overflowWrap: "break-word",
    "& > :first-child": { marginTop: "0" },
    "& > :last-child": { marginBottom: "0" },

    "& h1, & h2, & h3, & h4, & h5, & h6": {
      margin: "24px 0 12px",
      fontWeight: breeze.weight.semibold,
      lineHeight: "1.3",
      color: breeze.color.text,
    },
    "& h1": { fontSize: "24px" },
    "& h2": {
      fontSize: "20px",
      paddingBottom: "6px",
      borderBottom: `1px solid ${breeze.color.stroke}`,
    },
    "& h3": { fontSize: "16px" },
    "& h4": { fontSize: "14px" },
    "& h5": { fontSize: "13px" },
    "& h6": {
      fontSize: "12px",
      letterSpacing: "0.04em",
      textTransform: "uppercase",
      color: breeze.color.text2,
    },

    "& p": { margin: "0 0 12px" },
    "& a": {
      color: breeze.color.brand,
      textDecoration: "none",
      "&:hover": { textDecoration: "underline" },
    },
    "& strong": { fontWeight: breeze.weight.semibold },
    "& em": { fontStyle: "italic" },
    "& del": { color: breeze.color.text3 },

    "& code": {
      padding: "2px 5px",
      borderRadius: breeze.radius.sm,
      backgroundColor: breeze.color.surface2,
      fontFamily: breeze.font.mono,
      fontSize: "0.88em",
    },
    "& pre": {
      margin: "0 0 14px",
      padding: "14px 16px",
      overflowX: "auto",
      borderRadius: breeze.radius.md,
      backgroundColor: breeze.color.surface2,
      fontFamily: breeze.font.mono,
      fontSize: "12.5px",
      lineHeight: "1.6",
    },
    "& pre code": {
      padding: "0",
      borderRadius: "0",
      backgroundColor: "transparent",
      fontSize: "inherit",
    },

    "& blockquote": {
      margin: "0 0 14px",
      padding: "2px 0 2px 14px",
      borderLeft: `3px solid ${breeze.color.strokeStrong}`,
      color: breeze.color.text2,
    },
    "& blockquote p:last-child": { marginBottom: "0" },

    "& ul, & ol": {
      margin: "0 0 12px",
      paddingLeft: "24px",
    },
    "& li": { margin: "4px 0" },
    "& li > p": { margin: "0 0 6px" },
    "& li > ul, & li > ol": { margin: "4px 0 0" },
    "& input[type='checkbox']": {
      width: "14px",
      height: "14px",
      margin: "0 8px 0 0",
      verticalAlign: "middle",
      accentColor: breeze.color.brand,
    },

    // `collapse` cannot be rounded — the border model merges cells and
    // ignores border-radius on every participant. Switching to `separate`
    // with zero spacing keeps the grid tight while letting the outer four
    // corners round. Each cell draws only its right and bottom edge and the
    // first row/column add the top and left, so every internal line stays
    // exactly one pixel wide instead of doubling up at the joins.
    "& table": {
      display: "block",
      width: "100%",
      margin: "0 0 16px",
      overflowX: "auto",
      borderCollapse: "separate",
      borderSpacing: "0",
      fontSize: "13px",
    },
    "& th, & td": {
      padding: "7px 12px",
      borderRight: `1px solid ${breeze.color.stroke}`,
      borderBottom: `1px solid ${breeze.color.stroke}`,
      textAlign: "left",
      verticalAlign: "top",
    },
    "& th": {
      backgroundColor: breeze.color.surface2,
      fontWeight: breeze.weight.semibold,
    },
    // Header-only tables have no tbody, so the head row is also the last one.
    "& table > thead > tr:first-child > th": {
      borderTop: `1px solid ${breeze.color.stroke}`,
    },
    "& tr > :first-child": {
      borderLeft: `1px solid ${breeze.color.stroke}`,
    },
    "& thead > tr:first-child > :first-child": {
      borderTopLeftRadius: breeze.radius.md,
    },
    "& thead > tr:first-child > :last-child": {
      borderTopRightRadius: breeze.radius.md,
    },
    "& tbody > tr:last-child > :first-child": {
      borderBottomLeftRadius: breeze.radius.md,
    },
    "& tbody > tr:last-child > :last-child": {
      borderBottomRightRadius: breeze.radius.md,
    },
    "& thead:last-child > tr:last-child > :first-child": {
      borderBottomLeftRadius: breeze.radius.md,
    },
    "& thead:last-child > tr:last-child > :last-child": {
      borderBottomRightRadius: breeze.radius.md,
    },

    "& img": {
      display: "block",
      maxWidth: "100%",
      height: "auto",
      margin: "8px 0",
      borderRadius: breeze.radius.md,
    },
    "& hr": {
      margin: "20px 0",
      border: "none",
      borderTop: `1px solid ${breeze.color.stroke}`,
    },
  },
  empty: {
    margin: "0",
    color: breeze.color.text3,
    fontStyle: "italic",
  },
});

export const Markdown = forwardRef<HTMLDivElement, MarkdownProps>(
  function Markdown({ value, className, style }, ref) {
    const styles = useMarkdownStyles();

    // Intercept clicks on footnote links (both the inline reference and the
    // "↩" back-link in the footnotes section) and smooth-scroll to the target
    // instead of the browser's instant jump. The hash target lives inside
    // this same container, so we resolve it via getElementById.
    const handleClick = useCallback((e: MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;
      const anchor = target.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href") ?? "";
      if (!href.startsWith("#")) return;
      // Only smooth-scroll for footnote links (class breeze-fn-ref or the
      // ↩ back-link whose href starts with #fnref-).
      const isFnRef = anchor.classList.contains("breeze-fn-ref");
      const isFnBack = href.startsWith("#fnref-");
      if (!isFnRef && !isFnBack) return;
      const dest = document.getElementById(href.slice(1));
      if (!dest) return;
      e.preventDefault();
      dest.scrollIntoView({ behavior: "smooth", block: "start" });
    }, []);

    return (
      <div
        ref={ref}
        className={[styles.root, className].filter(Boolean).join(" ")}
        style={style}
        onClick={handleClick}
      >
        {value.trim() ? renderMarkdown(value) : (
          <p className={styles.empty}>Nothing to preview</p>
        )}
      </div>
    );
  },
);
