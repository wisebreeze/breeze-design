/**
 * Collapse — vertically stacked panels that expand / collapse.
 *
 * API (aligned with the common Collapse pattern):
 *   <Collapse
 *     items={[
 *       { key: "a", label: "Panel A", children: <Content/> },
 *       { key: "b", label: "Panel B", children: <Content/> },
 *     ]}
 *     accordion
 *     defaultActiveKey="a"
 *   />
 *
 * Features:
 *   - items: { key, label, children, extra, disabled, showArrow, forceRender }
 *   - activeKey / defaultActiveKey (controlled / uncontrolled; string | string[])
 *   - accordion: only one panel open at a time
 *   - bordered: outer 1px frame (default true)
 *   - ghost: no frame or panel background
 *   - size: "sm" | "md" (default) | "lg"
 *   - expandIconPosition: "start" (default) | "end"
 *   - expandIcon: custom icon renderer
 *   - animated: height slide (default true)
 *   - destroyOnHidden: unmount hidden content
 *   - Nesting: put another <Collapse> inside a panel's children
 */

import {
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { ChevronRightRegular } from "./icons";

export interface CollapseItem {
  key: string;
  label: ReactNode;
  children?: ReactNode;
  /** Right-aligned content in the header (rendered before the icon). */
  extra?: ReactNode;
  disabled?: boolean;
  /** Hide this panel's expand icon. Default true. */
  showArrow?: boolean;
  /** Render the content once even while collapsed. */
  forceRender?: boolean;
}

export type CollapseSize = "sm" | "md" | "lg";

export interface CollapseProps {
  items: CollapseItem[];
  /** Controlled open key(s). */
  activeKey?: string | string[];
  /** Uncontrolled initial open key(s). */
  defaultActiveKey?: string | string[];
  /** Fired with the new open key(s) whenever a panel toggles. */
  onChange?: (activeKey: string | string[]) => void;
  /** Only one panel open at a time. */
  accordion?: boolean;
  /** Outer 1px frame + panel backgrounds. Default true. */
  bordered?: boolean;
  /** Transparent frame-less style. */
  ghost?: boolean;
  /** Size preset. Default md. */
  size?: CollapseSize;
  /** Expand icon side. Default start. */
  expandIconPosition?: "start" | "end";
  /** Custom expand icon; receives the current open state. */
  expandIcon?: (info: { isActive: boolean }) => ReactNode;
  /** Slide the height on toggle. Default true. */
  animated?: boolean;
  /** Unmount content while collapsed. */
  destroyOnHidden?: boolean;
  className?: string;
  style?: CSSProperties;
}

const EASE = breeze.ease.standard;

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    fontFamily: breeze.font.family,
  },
  bordered: {
    border: `1px solid ${breeze.color.stroke}`,
    borderRadius: breeze.radius.md,
    overflow: "hidden",
  },
  ghost: { gap: "8px" },
  item: {
    backgroundColor: breeze.color.surface,
  },
  ghostItem: {
    backgroundColor: "transparent",
    borderRadius: breeze.radius.sm,
  },
  // Bottom hairline on every panel but the last. Using one bottom border per
  // panel (instead of a top border on the next one) keeps an expanded panel's
  // line visible when the following panel is open too — it is never a double
  // line, because no panel draws a top border.
  itemDivider: {
    borderTop: `1px solid ${breeze.color.stroke}`,
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    width: "100%",
    padding: "0 12px",
    minHeight: "44px",
    border: "none",
    backgroundColor: "transparent",
    color: breeze.color.text,
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    fontWeight: breeze.weight.medium,
    textAlign: "left",
    cursor: "pointer",
    userSelect: "none",
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: EASE,
    ":hover": { backgroundColor: breeze.color.cardHover },
    ":focus-visible": {
      outline: `2px solid ${breeze.color.brand}`,
      outlineOffset: "-2px",
    },
  },
  headerSm: { padding: "0 8px", minHeight: "36px" },
  headerLg: { padding: "0 16px", minHeight: "56px" },
  headerDisabled: {
    cursor: "not-allowed",
    opacity: "0.4",
    ":hover": { backgroundColor: "transparent" },
  },
  label: {
    flex: "1",
    minWidth: "0",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  extra: {
    display: "inline-flex",
    alignItems: "center",
    color: breeze.color.text2,
    fontSize: breeze.text.xs,
    flexShrink: 0,
  },
  arrow: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    color: breeze.color.text2,
    transitionProperty: "transform",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: EASE,
  },
  arrowOpen: { transform: "rotate(90deg)" },
  arrowEnd: { order: 3 },
  extraEnd: { order: 2 },

  content: {
    display: "grid",
    gridTemplateRows: "0fr",
    opacity: 0,
    overflow: "hidden",
    transitionProperty: "grid-template-rows, opacity",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: EASE,
  },
  contentOpen: {
    gridTemplateRows: "1fr",
    opacity: 1,
  },
  // Grid row owns the clip; the padded inner box is the row content, so its
  // padding collapses together with the row instead of leaving a gap at 0fr.
  contentInner: {
    minHeight: "0",
    overflow: "hidden",
  },
  contentBody: {
    padding: "4px 12px 16px",
    color: breeze.color.text2,
    fontSize: breeze.text.sm,
    lineHeight: 1.6,
  },
  contentBodySm: { padding: "2px 8px 12px" },
  contentBodyLg: { padding: "8px 16px 20px" },
});

function toList(v: string | string[] | undefined): string[] {
  if (v === undefined) return [];
  return Array.isArray(v) ? v : [v];
}

export function Collapse({
  items,
  activeKey,
  defaultActiveKey,
  onChange,
  accordion = false,
  bordered = true,
  ghost = false,
  size = "md",
  expandIconPosition = "start",
  expandIcon,
  animated = true,
  destroyOnHidden = false,
  className,
  style,
}: CollapseProps) {
  const styles = useStyles();
  const [innerKeys, setInnerKeys] = useState<string[]>(() => toList(defaultActiveKey));
  const openKeys = activeKey !== undefined ? toList(activeKey) : innerKeys;

  const toggle = (key: string) => {
    const open = openKeys.includes(key);
    let next: string[];
    if (accordion) next = open ? [] : [key];
    else next = open ? openKeys.filter((k) => k !== key) : [...openKeys, key];
    if (activeKey === undefined) setInnerKeys(next);
    onChange?.(accordion ? (next[0] ?? "") : next);
  };

  const sizeHeader = size === "sm" ? styles.headerSm : size === "lg" ? styles.headerLg : undefined;
  const sizeContent = size === "sm" ? styles.contentBodySm : size === "lg" ? styles.contentBodyLg : undefined;

  return (
    <div
      className={[styles.root, bordered && !ghost && styles.bordered, ghost && styles.ghost, className].filter(Boolean).join(" ")}
      style={style}
    >
      {items.map((item, i) => (
        <CollapsePanel
          key={item.key}
          item={item}
          open={openKeys.includes(item.key)}
          onToggle={() => toggle(item.key)}
          sizeHeader={sizeHeader}
          sizeContent={sizeContent}
          divider={bordered && !ghost && i < items.length - 1}
          last={i === items.length - 1}
          ghost={ghost}
          iconAtEnd={expandIconPosition === "end"}
          expandIcon={expandIcon}
          animated={animated}
          destroyOnHidden={destroyOnHidden}
        />
      ))}
    </div>
  );
}

function CollapsePanel({
  item,
  open,
  onToggle,
  sizeHeader,
  sizeContent,
  divider,
  last,
  ghost,
  iconAtEnd,
  expandIcon,
  animated,
  destroyOnHidden,
}: {
  item: CollapseItem;
  open: boolean;
  onToggle: () => void;
  sizeHeader: string | undefined;
  sizeContent: string | undefined;
  divider: boolean;
  last: boolean;
  ghost: boolean;
  iconAtEnd: boolean;
  expandIcon: CollapseProps["expandIcon"];
  animated: boolean;
  destroyOnHidden: boolean;
}) {
  const styles = useStyles();
  const disabled = !!item.disabled;
  const [prevOpen, setPrevOpen] = useState(open);
  const [mounted, setMounted] = useState(open || !!item.forceRender);

  // Opening: mount one frame before the slide starts so the 0fr -> 1fr
  // transition has a start. Closing: stay mounted through the slide and
  // unmount on transition end when destroyOnHidden is set.
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (open) setMounted(true);
  }

  const handleTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.propertyName !== "grid-template-rows") return;
    if (destroyOnHidden && !open) setMounted(false);
  };

  const icon = expandIcon
    ? expandIcon({ isActive: open })
    : <ChevronRightRegular fontSize={14} />;

  const hiddenByDestroy = destroyOnHidden && !mounted;

  // The last panel has no sibling border to lean on, so an expanded last
  // panel draws its own bottom line to close the outer frame.
  const lastOpenLine = last && open && !ghost;

  return (
    <div
      className={[styles.item, ghost && styles.ghostItem, divider && styles.itemDivider, lastOpenLine && styles.itemDivider].filter(Boolean).join(" ")}
    >
      <button
        type="button"
        className={[styles.header, sizeHeader, disabled && styles.headerDisabled].filter(Boolean).join(" ")}
        onClick={() => { if (!disabled) onToggle(); }}
        aria-expanded={open}
        aria-disabled={disabled}
        disabled={disabled}
      >
        {item.showArrow !== false && (
          <span
            className={[styles.arrow, open && styles.arrowOpen, iconAtEnd && styles.arrowEnd].filter(Boolean).join(" ")}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
        <span className={styles.label}>{item.label}</span>
        {item.extra !== undefined && (
          <span className={[styles.extra, iconAtEnd && styles.extraEnd].filter(Boolean).join(" ")}>{item.extra}</span>
        )}
      </button>
      {!hiddenByDestroy && (
        <div
          className={[styles.content, open && styles.contentOpen].filter(Boolean).join(" ")}
          style={{ transitionDuration: animated ? breeze.duration.normal : "0ms" }}
          onTransitionEnd={handleTransitionEnd}
          aria-hidden={!open}
        >
          <div className={styles.contentInner}>
            <div className={[styles.contentBody, sizeContent].filter(Boolean).join(" ")}>
              {item.children}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
