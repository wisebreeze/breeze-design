/**
 * BreezeTimeline — vertical timeline built on the same status model as Steps.
 *
 * Each item is a node on a vertical axis with a dot (customizable) and a
 * content card. The axis can sit on the left (default), on the right, or
 * in the center with items alternating sides. Content can also render on
 * both sides of a left/right axis.
 *
 * Layout modes (`mode`):
 *   - "left"      : axis on the left, content on the right (default)
 *   - "right"     : axis on the right, content on the left
 *   - "alternate" : axis in the center, items alternate left/right
 *   - "both"      : axis on the left, content on both sides (each item
 *                   can carry `leftContent` in addition to `content`)
 *
 * Status: "wait" | "process" | "finish" | "error" — same palette as Steps.
 * `pending` renders a ghost dot at the end to signal "more to come".
 *
 * Custom dot: pass `dot` per item (ReactNode) or `dotRender` globally.
 *
 * Sorting: pass `order="asc" | "desc"` to reverse the visual order
 * without mutating the source array.
 */

import {
  useCallback,
  type CSSProperties,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { Spinner } from "./Spinner";
import { CheckmarkCircleRegular, DismissCircleRegular } from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export type TimelineStatus = "wait" | "process" | "finish" | "error";
export type TimelineMode = "left" | "right" | "alternate" | "both";

export interface TimelineItem {
  key?: string | number;
  className?: string;
  style?: CSSProperties;
  title?: ReactNode;
  subTitle?: ReactNode;
  content?: ReactNode;
  /** Content rendered on the opposite side of the axis (mode="both"). */
  leftContent?: ReactNode;
  /** Timestamp / label shown above the title. */
  time?: ReactNode;
  /** Per-item status override. */
  status?: TimelineStatus;
  /** Custom dot node. */
  dot?: ReactNode;
  /** Dot color override (CSS color). */
  color?: string;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
}

export interface TimelineProps {
  className?: string;
  style?: CSSProperties;
  items: TimelineItem[];
  /** Axis placement. Default "left". */
  mode?: TimelineMode;
  /** Visual order. Default "asc" (source order). */
  order?: "asc" | "desc";
  /** Show a pending ghost dot at the end. Default false. */
  pending?: boolean;
  /** Pending dot content (e.g. a spinner). */
  pendingDot?: ReactNode;
  /** Reverse the whole list (shorthand for order="desc"). */
  reverse?: boolean;
  /** Global custom dot renderer. */
  dotRender?: (item: TimelineItem, index: number, status: TimelineStatus) => ReactNode;
  /** Click handler for items (fires when item.onClick is absent). */
  onItemClick?: (item: TimelineItem, index: number) => void;
}

// ── Styles ────────────────────────────────────────────────────────────

const AXIS_X = 28; // distance from the container edge to the axis center
const DOT_WRAP = 20; // dot container size (must match dotWrap width/height)
const DOT_TOP = 8;   // dot container offset from item top — chosen so the
                     // dot center (DOT_TOP + DOT_WRAP/2 = 18px) aligns with
                     // the first text line center of the card (padding-top
                     // 8px + half line-height 10px = 18px).

// Colour the dot uses to punch a hole in the axis line. Defaults to the
// surface token; override --breeze-timeline-dot-bg when the timeline sits on
// a different background so the disc stays invisible.
const DOT_MASK = "var(--breeze-timeline-dot-bg, var(--breeze-surface))";

const useStyles = makeStyles({
  root: {
    position: "relative",
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    color: breeze.color.text,
  },

  // ── Item shell ──
  item: {
    position: "relative",
    minHeight: "56px",
    paddingBottom: "20px",
  },
  itemLast: {
    paddingBottom: "0",
  },
  // Positioned wrapper: the line and the dot are both laid out inside it,
  // so no parent flex rule can slide either one sideways.
  lineWrap: {
    position: "absolute",
    inset: "0",
    pointerEvents: "none",
  },

  // ── Axis (vertical line) ──
  // The line is split at the dot centre into an "up" and a "down" half, and
  // both halves are positioned relative to the item box. That gives one
  // continuous stroke across item boundaries (the down half ends exactly at
  // the item's bottom edge, where the next item's up half starts) and lets
  // the first / last item simply omit one half so the axis never pokes out
  // above the first dot or below the last one.
  axis: {
    position: "absolute",
    alignSelf: "auto",
    width: "2px",
    backgroundColor: breeze.color.stroke,
  },
  axisUp: { top: "0", height: `${DOT_TOP + DOT_WRAP / 2}px` },
  axisDown: { top: `${DOT_TOP + DOT_WRAP / 2}px`, bottom: "0" },
  axisLeft: { left: `${AXIS_X - 1}px` },
  axisRight: { right: `${AXIS_X - 1}px` },
  axisCenter: { left: "50%", transform: "translateX(-50%)" },

  // ── Dot ──
  // Stays in normal flow (no absolute positioning): the flow position is
  // the item top, so the wrapper can never be nudged off the axis column.
  dotWrap: {
    position: "relative",
    width: `${DOT_WRAP}px`,
    height: `${DOT_WRAP}px`,
    marginTop: `${DOT_TOP}px`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  dotLeft: { marginLeft: `${AXIS_X - DOT_WRAP / 2}px` },
  dotRight: { marginLeft: "auto", marginRight: `${AXIS_X - DOT_WRAP / 2}px` },
  dotCenter: { marginLeft: "auto", marginRight: "auto" },

  dot: {
    // 16px to match the icon size used by finish/error/process states,
    // so all dots occupy the same visual footprint and stay aligned.
    width: "16px",
    height: "16px",
    borderRadius: "50%",
    border: `2px solid ${breeze.color.stroke}`,
    backgroundColor: breeze.color.surface,
    transitionProperty: "background-color, border-color, transform",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
  },
  dotProcess: {} as Record<string, never>,
  dotFinish: {} as Record<string, never>,
  dotError: {} as Record<string, never>,
  dotWait: {} as Record<string, never>,
  dotPending: {} as Record<string, never>,
  dotCustom: {
    width: "auto",
    height: "auto",
    border: "none",
    background: "transparent",
  },

  // ── Content card ──
  // No marginTop needed: with DOT_TOP=8 the dot center sits at 18px,
  // which equals the card's first-line center (padding-top 8px + half
  // line-height 10px = 18px), so the card starts at the item top and
  // its first line naturally aligns with the dot.
  card: {
    display: "flex",
    flexDirection: "column",
    gap: "2px",
    padding: "8px 12px",
    borderRadius: breeze.radius.sm,
    backgroundColor: breeze.color.surface2,
    border: `1px solid ${breeze.color.stroke}`,
  },
  cardClickable: {
    cursor: "pointer",
    ":hover": {
      backgroundColor: breeze.color.cardHover,
    },
  },
  cardDisabled: {
    opacity: 0.5,
    cursor: "not-allowed",
  },

  // Content placement (relative to axis)
  // contentLeft: used by mode="right" — content sits on the left of the
  // axis. marginRight reserves the axis column (AXIS_X * 2) so the content
  // fills the remaining width instead of being squeezed to that width.
  contentLeft: {
    marginRight: `${AXIS_X * 2}px`,
    marginLeft: "0",
    textAlign: "right",
    alignItems: "flex-end",
  },
  contentRight: {
    marginLeft: `${AXIS_X * 2}px`,
    marginRight: "0",
    alignItems: "flex-start",
  },
  contentCenterLeft: {
    marginRight: "calc(50% + 16px)",
    marginLeft: "0",
    textAlign: "right",
    alignItems: "flex-end",
  },
  contentCenterRight: {
    marginLeft: "calc(50% + 16px)",
    marginRight: "0",
    alignItems: "flex-start",
  },
  contentBothMain: {
    marginLeft: `${AXIS_X * 2}px`,
    alignItems: "flex-start",
  },
  contentBothSide: {
    marginRight: `${AXIS_X * 2}px`,
    textAlign: "right",
    alignItems: "flex-end",
  },

  time: {
    fontSize: breeze.text.xs,
    color: breeze.color.text3,
  },
  title: {
    fontSize: breeze.text.md,
    fontWeight: breeze.weight.medium,
    color: breeze.color.text,
    lineHeight: "1.4",
  },
  titleWait: {
    color: breeze.color.text3,
    fontWeight: breeze.weight.normal,
  },
  subTitle: {
    fontSize: breeze.text.xs,
    color: breeze.color.text3,
  },
  body: {
    fontSize: breeze.text.sm,
    color: breeze.color.text2,
    lineHeight: "1.5",
    marginTop: "2px",
  },

  // Both-mode side wrapper (holds leftContent above/below the axis line).
  // No marginTop — same alignment rationale as the card.
  bothRow: {
    display: "flex",
    flexDirection: "row",
    alignItems: "stretch",
    minHeight: "40px",
  },
  bothSide: {
    flex: "1",
    display: "flex",
    alignItems: "center",
  },
  bothSpacer: {
    width: `${AXIS_X * 2}px`,
    flexShrink: 0,
  },
});

// ── Component ─────────────────────────────────────────────────────────

export function Timeline({
  className,
  style,
  items,
  mode = "left",
  order = "asc",
  pending = false,
  pendingDot,
  reverse = false,
  dotRender,
  onItemClick,
}: TimelineProps) {
  const styles = useStyles();

  const effectiveOrder = reverse ? "desc" : order;
  const list = effectiveOrder === "desc" ? [...items].reverse() : items;

  const getStatus = useCallback((item: TimelineItem, index: number): TimelineStatus => {
    if (item.status) return item.status;
    // Default: last item is "process", earlier ones "finish".
    if (pending && index === list.length - 1) return "process";
    if (index === list.length - 1) return "process";
    return "finish";
  }, [list.length, pending]);

  const renderDot = (item: TimelineItem, index: number, status: TimelineStatus, isPending: boolean) => {
    if (isPending && pendingDot) return <div className={styles.dotCustom}>{pendingDot}</div>;
    if (item.dot) return <div className={styles.dotCustom}>{item.dot}</div>;
    if (dotRender) return <div className={styles.dotCustom}>{dotRender(item, index, status)}</div>;

    const dotStyle: CSSProperties = {};
    let inner: ReactNode = null;

    if (item.color) {
      dotStyle.backgroundColor = item.color;
      dotStyle.borderColor = item.color;
    } else if (isPending) {
      dotStyle.backgroundColor = DOT_MASK;
      dotStyle.borderColor = breeze.color.text3;
      dotStyle.borderStyle = "dashed";
    } else if (status === "process") {
      // Loading state: use the Spinner component (rotating ring) instead
      // of a static dot. Tint it brand color so it matches the timeline
      // accent.
      dotStyle.border = "none";
      dotStyle.backgroundColor = DOT_MASK;
      // Tiny is a 14px SVG with a thick 2.8px stroke, so its ring is about
      // 1px larger than the 16px check/dismiss glyphs (r=7.25 in a 20px
      // viewBox). Scale the wrapper — not the Spinner itself, whose root
      // owns the rotation — so all status dots leave the same clearance
      // above them where the axis stops.
      inner = (
        <span style={{ display: "inline-flex", transform: "translate(1px, 1px) scale(0.9)" }}>
          <Spinner size="tiny" color="var(--breeze-brand)" />
        </span>
      );
    } else if (status === "finish") {
      // Circle-check icon replaces the dot frame; tint it brand color.
      dotStyle.border = "none";
      dotStyle.backgroundColor = DOT_MASK;
      inner = <CheckmarkCircleRegular fontSize={16} style={{ color: breeze.color.brand }} />;
    } else if (status === "error") {
      dotStyle.border = "none";
      dotStyle.backgroundColor = DOT_MASK;
      inner = <DismissCircleRegular fontSize={16} style={{ color: breeze.color.danger }} />;
    } else {
      dotStyle.backgroundColor = DOT_MASK;
      dotStyle.borderColor = breeze.color.stroke;
    }

    return (
      <div className={styles.dot} style={dotStyle}>
        {inner}
      </div>
    );
  };

  const renderCard = (item: TimelineItem, status: TimelineStatus, align: "left" | "right") => {
    const clickable = (!!item.onClick || !!onItemClick) && !item.disabled;
    const cardClass = [
      styles.card,
      clickable ? styles.cardClickable : undefined,
      item.disabled ? styles.cardDisabled : undefined,
    ].filter(Boolean).join(" ");

    const titleClass = [
      styles.title,
      status === "wait" ? styles.titleWait : undefined,
    ].filter(Boolean).join(" ");

    const handleClick = (e: React.MouseEvent<HTMLElement>) => {
      if (item.disabled) return;
      item.onClick?.(e);
      if (e.defaultPrevented) return;
      onItemClick?.(item, list.indexOf(item));
    };

    return (
      <div
        className={cardClass}
        style={item.style}
        onClick={clickable ? handleClick : undefined}
        role={clickable ? "button" : undefined}
        tabIndex={clickable && !item.disabled ? 0 : undefined}
        aria-disabled={item.disabled || undefined}
      >
        {item.time && <span className={styles.time}>{item.time}</span>}
        {(item.title || item.subTitle) && (
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexDirection: align === "right" ? "row-reverse" : "row" }}>
            {item.title && <span className={titleClass}>{item.title}</span>}
            {item.subTitle && <span className={styles.subTitle}>{item.subTitle}</span>}
          </div>
        )}
        {item.content && <div className={styles.body}>{item.content}</div>}
      </div>
    );
  };

  // Axis column position — the up/down halves add their own vertical extents.
  const axisPosition = [
    styles.axis,
    mode === "right" ? styles.axisRight
      : mode === "alternate" || mode === "both" ? styles.axisCenter
      : styles.axisLeft,
  ].filter(Boolean).join(" ");

  const axisClass = (segment: "up" | "down") =>
    [axisPosition, segment === "up" ? styles.axisUp : styles.axisDown].join(" ");

  const dotPosClass = [
    styles.dotWrap,
    mode === "right" ? styles.dotRight
      : mode === "alternate" || mode === "both" ? styles.dotCenter
      : styles.dotLeft,
  ].filter(Boolean).join(" ");

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")} style={style}>
      {list.map((item, index) => {
        const status = getStatus(item, index);
        const isLast = index === list.length - 1;
        const isPendingItem = pending && isLast;

        // Alternate: even index → left, odd → right
        const side: "left" | "right" =
          mode === "alternate" ? (index % 2 === 0 ? "left" : "right")
          : mode === "right" ? "left"  // content on the left of a right axis
          : "right";

        const contentClass =
          mode === "alternate"
            ? side === "left" ? styles.contentCenterLeft : styles.contentCenterRight
            : mode === "right"
              ? styles.contentLeft
              : mode === "both"
                ? styles.contentBothMain
                : styles.contentRight;

        return (
          <div
            key={item.key ?? index}
            className={[styles.item, isLast ? styles.itemLast : undefined, item.className].filter(Boolean).join(" ")}
          >
            {/* Axis line + dot column. The first item drops the up half and
                the last drops the down half, so the stroke starts and stops
                at a dot instead of poking out of the list. */}
            <div className={styles.lineWrap}>
              {index > 0 && <div className={axisClass("up")} />}
              {!isLast && <div className={axisClass("down")} />}
              <div className={dotPosClass}>
                {renderDot(item, index, status, isPendingItem)}
              </div>
            </div>

            {/* Content */}
            {mode === "both" ? (
              <div className={styles.bothRow}>
                <div className={styles.bothSide}>
                  {item.leftContent && (
                    <div style={{ width: "100%" }}>
                      {renderCard({ ...item, content: item.leftContent, title: undefined, subTitle: undefined, time: undefined }, status, "left")}
                    </div>
                  )}
                </div>
                <div className={styles.bothSpacer} />
                <div className={styles.bothSide} style={{ justifyContent: "flex-start" }}>
                  <div style={{ width: "100%" }}>
                    {renderCard(item, status, "right")}
                  </div>
                </div>
              </div>
            ) : (
              <div className={contentClass}>
                {renderCard(item, status, side)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
