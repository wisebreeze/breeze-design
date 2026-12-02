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
  useEffect,
  useRef,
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
  // Hairline divider between bordered panels (not after the last one, and
  // not when a sibling is open so the open panel reads as a single block).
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
    overflow: "hidden",
    transitionProperty: "height, opacity",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: EASE,
  },
  contentInner: {
    padding: "4px 12px 16px",
    color: breeze.color.text2,
    fontSize: breeze.text.sm,
    lineHeight: 1.6,
  },
  contentInnerSm: { padding: "2px 8px 12px" },
  contentInnerLg: { padding: "8px 16px 20px" },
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
  const sizeContent = size === "sm" ? styles.contentInnerSm : size === "lg" ? styles.contentInnerLg : undefined;

  return (
    <div
      className={[styles.root, bordered && !ghost && styles.bordered, ghost && styles.ghost, className].filter(Boolean).join(" ")}
      style={style}
    >
      {items.map((item, i) => {
        const open = openKeys.includes(item.key);
        const prevOpen = i > 0 && openKeys.includes(items[i - 1].key);
        const divider = bordered && !ghost && i > 0 && !open && !prevOpen;
        return (
          <CollapsePanel
            key={item.key}
            item={item}
            open={open}
            onToggle={() => toggle(item.key)}
            sizeHeader={sizeHeader}
            sizeContent={sizeContent}
            divider={divider}
            ghost={ghost}
            iconAtEnd={expandIconPosition === "end"}
            expandIcon={expandIcon}
            animated={animated}
            destroyOnHidden={destroyOnHidden}
          />
        );
      })}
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
  const bodyRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<string>(open ? "auto" : "0px");

  // Opening: mount before the slide. Closing: keep it mounted for the slide,
  // unmounting afterwards only when destroyOnHidden is set.
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (open) setMounted(true);
    else if (height !== "auto" && height !== "0px") setHeight("auto");
  }

  // Height slide. Opening measures the inner height, then settles on `auto`
  // so nested panels can grow freely. Closing has no fixed start (the open
  // panel is `auto`), so it first paints `auto`, then measures the collapsed
  // layout on the next frame and starts the transition from there.
  useEffect(() => {
    const el = bodyRef.current;
    if (!animated) {
      setHeight(open ? "auto" : "0px");
      return;
    }
    if (open) {
      setHeight(height === "auto" ? "auto" : `${el?.scrollHeight ?? 0}px`);
      return;
    }
    if (height === "0px") return;
    const frame = requestAnimationFrame(() => {
      const target = el?.scrollHeight ?? 0;
      setHeight("0px");
      if (target > 0) requestAnimationFrame(() => setHeight(`${target}px`));
    });
    return () => cancelAnimationFrame(frame);
  }, [open, animated, mounted, height]);

  const handleTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.propertyName !== "height") return;
    if (open) setHeight("auto");
    else if (destroyOnHidden) setMounted(false);
  };

  const icon = expandIcon
    ? expandIcon({ isActive: open })
    : <ChevronRightRegular fontSize={14} />;

  const hiddenByDestroy = destroyOnHidden && !mounted;

  return (
    <div className={[styles.item, ghost && styles.ghostItem, divider && styles.itemDivider].filter(Boolean).join(" ")}>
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
          className={styles.content}
          style={{
            height,
            opacity: open ? 1 : 0,
            transitionDuration: animated ? breeze.duration.normal : "0ms",
          }}
          onTransitionEnd={handleTransitionEnd}
          aria-hidden={!open}
        >
          <div ref={bodyRef} className={[styles.contentInner, sizeContent].filter(Boolean).join(" ")}>
            {item.children}
          </div>
        </div>
      )}
    </div>
  );
}
