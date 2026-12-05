/**
 * BreezeDescriptions — term / definition list.
 *
 * A two-column layout: the left column holds the terms (labels), the right
 * column holds the definitions (values). Like a glossary or a detail panel
 * — "名词解释". Supports a title, a border, column count, label alignment
 * and width, and a colon suffix on labels.
 *
 * Usage:
 *   <Descriptions title="Server info" column={2} bordered>
 *     <Descriptions.Item label="IP">192.168.1.1</Descriptions.Item>
 *     <Descriptions.Item label="Port">25565</Descriptions.Item>
 *   </Descriptions>
 */

import { type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

// ── Types ─────────────────────────────────────────────────────────────

export interface DescriptionsProps {
  /** Optional title rendered above the list. */
  title?: ReactNode;
  /** Number of label/value pairs per row. Default 1. */
  column?: number;
  /** Show a border around the list and between cells. Default false. */
  bordered?: boolean;
  /** Label column width (px or CSS length). Default 120px. */
  labelWidth?: number | string;
  /** Label text alignment. Default "left". */
  labelAlign?: "left" | "center" | "right";
  /** Append a colon after each label. Default true. */
  colon?: boolean;
  /** Label text colour. Defaults to text2 (muted). */
  labelStyle?: CSSProperties;
  /** Value text colour. Defaults to text (primary). */
  contentStyle?: CSSProperties;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export interface DescriptionItemProps {
  /** The term / label. */
  label: ReactNode;
  /** The definition / value. */
  children: ReactNode;
  /** Span this item across all columns in its row. */
  span?: number;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    width: "100%",
    fontFamily: breeze.font.family,
  },
  header: {
    display: "flex",
    alignItems: "center",
    marginBottom: "12px",
  },
  title: {
    margin: "0",
    fontSize: breeze.text.md,
    fontWeight: breeze.weight.semibold,
    color: breeze.color.text,
  },
  // Bordered variant: a real table with cell borders.
  tableBordered: {
    width: "100%",
    borderCollapse: "collapse",
    border: `1px solid ${breeze.color.stroke}`,
    borderRadius: breeze.radius.md,
    overflow: "hidden",
  },
  // Plain variant: a grid with no borders, just spacing.
  tablePlain: {
    width: "100%",
  },
  cellLabelBordered: {
    padding: "10px 16px",
    fontSize: breeze.text.sm,
    color: breeze.color.text2,
    fontWeight: breeze.weight.medium,
    backgroundColor: breeze.color.surface2,
    borderRight: `1px solid ${breeze.color.stroke}`,
    borderBottom: `1px solid ${breeze.color.stroke}`,
    verticalAlign: "top",
    whiteSpace: "nowrap",
  },
  cellContentBordered: {
    padding: "10px 16px",
    fontSize: breeze.text.sm,
    color: breeze.color.text,
    borderBottom: `1px solid ${breeze.color.stroke}`,
    verticalAlign: "top",
    wordBreak: "break-word",
  },
  // Plain variant cells.
  cellLabelPlain: {
    padding: "8px 0",
    fontSize: breeze.text.sm,
    color: breeze.color.text2,
    fontWeight: breeze.weight.medium,
    verticalAlign: "top",
    whiteSpace: "nowrap",
  },
  cellContentPlain: {
    padding: "8px 0",
    fontSize: breeze.text.sm,
    color: breeze.color.text,
    verticalAlign: "top",
    wordBreak: "break-word",
  },
  lastRowNoBorder: {
    borderBottom: "none",
  },
});

// ── Item (context-free, rendered by parent) ───────────────────────────

export function DescriptionItem({ label: _label, children }: DescriptionItemProps) {
  // This component is only used for JSX ergonomics; the parent collects
  // its props via React.Children and renders the actual cells.
  return <>{children}</>;
}

// ── Component ─────────────────────────────────────────────────────────

export function Descriptions({
  title,
  column = 1,
  bordered = false,
  labelWidth = 120,
  labelAlign = "left",
  colon = true,
  labelStyle,
  contentStyle,
  className,
  style,
  children,
}: DescriptionsProps) {
  const styles = useStyles();

  // Collect items from children.
  const items: { label: ReactNode; content: ReactNode; span: number }[] = [];
  const childArray = Array.isArray(children) ? children : [children];
  for (const child of childArray) {
    if (child && typeof child === "object" && "props" in child) {
      const props = (child as React.ReactElement<DescriptionItemProps>).props;
      items.push({
        label: props.label,
        content: props.children,
        span: props.span ?? 1,
      });
    }
  }

  // Group items into rows, respecting column count and span.
  const rows: { label: ReactNode; content: ReactNode; span: number }[][] = [];
  let currentRow: { label: ReactNode; content: ReactNode; span: number }[] = [];
  let used = 0;
  for (const item of items) {
    const span = Math.min(item.span, column);
    if (used + span > column && currentRow.length > 0) {
      rows.push(currentRow);
      currentRow = [];
      used = 0;
    }
    currentRow.push({ ...item, span });
    used += span;
    if (used >= column) {
      rows.push(currentRow);
      currentRow = [];
      used = 0;
    }
  }
  if (currentRow.length > 0) rows.push(currentRow);

  const alignStyle: CSSProperties =
    labelAlign === "center"
      ? { textAlign: "center" }
      : labelAlign === "right"
        ? { textAlign: "right" }
        : { textAlign: "left" };

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")} style={style}>
      {title !== undefined && (
        <div className={styles.header}>
          <h3 className={styles.title}>{title}</h3>
        </div>
      )}
      <table className={bordered ? styles.tableBordered : styles.tablePlain}>
        <tbody>
          {rows.map((row, rowIdx) => {
            const isLast = rowIdx === rows.length - 1;
            return row.map((item, colIdx) => (
              <tr key={`${rowIdx}-${colIdx}`}>
                <td
                  className={[
                    bordered ? styles.cellLabelBordered : styles.cellLabelPlain,
                    isLast && bordered ? styles.lastRowNoBorder : "",
                  ].join(" ")}
                  style={{ width: labelWidth, ...alignStyle, ...labelStyle }}
                >
                  {item.label}
                  {colon && "："}
                </td>
                <td
                  className={[
                    bordered ? styles.cellContentBordered : styles.cellContentPlain,
                    isLast && bordered ? styles.lastRowNoBorder : "",
                  ].join(" ")}
                  style={contentStyle}
                  colSpan={item.span > 1 ? item.span * 2 - 1 : undefined}
                >
                  {item.content}
                </td>
              </tr>
            ));
          })}
        </tbody>
      </table>
    </div>
  );
}

Descriptions.Item = DescriptionItem;
