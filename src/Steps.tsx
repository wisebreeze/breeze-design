/**
 * BreezeSteps — step progress indicator.
 *
 * Shows a sequence of steps with their current status. Each step can be
 * in one of four states: wait, process, finish, error. The component
 * derives each step's status from `current` + `status`, or each item can
 * override its own status.
 *
 * API:
 *   <Steps
 *     current={1}
 *     items={[
 *       { title: "Login", content: "Authenticate" },
 *       { title: "Verify", content: "Email confirmation" },
 *       { title: "Done", content: "Complete" },
 *     ]}
 *     onChange={setCurrent}
 *   />
 *
 * Features:
 *   - items: array of { key, title, subTitle, content, icon, status,
 *     disabled, onClick }
 *   - current: index of the current step (0-based, offset by `initial`)
 *   - initial: starting index offset (default 0)
 *   - status: override the current step's status
 *   - type: "default" (numbered) | "navigation" (clickable bar) |
 *     "dot" | "inline"
 *   - orientation: "horizontal" (default) | "vertical"
 *   - titlePlacement: "horizontal" | "vertical" (default follows
 *     orientation)
 *   - size: "default" | "small"
 *   - percent: progress percentage for the current step's icon
 *   - onChange: fires when a step is clicked (if not disabled)
 *   - iconRender: custom icon renderer
 *   - variant: "filled" | "outlined"
 *   - Breeze tokens for all colors / radii / shadows
 */

import {
  useCallback,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { makeStyles } from "@fluentui/react-components";
import { CheckmarkRegular, DismissRegular } from "@fluentui/react-icons";
import { breeze } from "./tokens";

// ── Types ─────────────────────────────────────────────────────────────

export type StepStatus = "wait" | "process" | "finish" | "error";
export type StepsType = "default" | "navigation" | "dot" | "inline";
export type StepsOrientation = "horizontal" | "vertical";
export type StepsTitlePlacement = "horizontal" | "vertical";
export type StepsSize = "default" | "small";
export type StepsVariant = "filled" | "outlined";

export interface StepItem {
  key?: string | number;
  className?: string;
  style?: CSSProperties;
  title?: ReactNode;
  subTitle?: ReactNode;
  content?: ReactNode;
  icon?: ReactNode;
  status?: StepStatus;
  disabled?: boolean;
  onClick?: (e: ReactMouseEvent<HTMLElement>) => void;
}

export interface IconRenderInfo {
  index: number;
  status: StepStatus;
  title?: ReactNode;
  content?: ReactNode;
}

export interface StepsProps {
  className?: string;
  style?: CSSProperties;
  variant?: StepsVariant;
  size?: StepsSize;
  type?: StepsType;
  orientation?: StepsOrientation;
  titlePlacement?: StepsTitlePlacement;
  current?: number;
  initial?: number;
  items?: StepItem[];
  percent?: number;
  status?: StepStatus;
  onChange?: (current: number) => void;
  iconRender?: (defaultIcon: ReactNode, info: IconRenderInfo) => ReactNode;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  // ── Root ──
  root: {
    display: "flex",
    width: "100%",
    fontSize: breeze.text.sm,
    fontFamily: breeze.font.family,
  },
  rootHorizontal: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  rootVertical: {
    flexDirection: "column",
  },
  rootSmall: {
    fontSize: breeze.text.xs,
  },

  // ── Item ──
  item: {
    position: "relative",
    display: "flex",
    flex: 1,
    // No overflow:hidden — the tail needs to extend past the item's
    // right edge to reach the next icon's center.
    minHeight: "48px",
  },
  itemHorizontal: {
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
    paddingBottom: "8px",
  },
  itemVertical: {
    flexDirection: "row",
    alignItems: "flex-start",
    minHeight: "64px",
    paddingBottom: "16px",
  },
  itemLast: {
    // Last item still takes flex:1 so spacing is even; it just has no
    // tail connector. Don't set flex:none — that makes the last item
    // narrower than the rest.
  },

  // ── Item container (icon + tail) ──
  itemContainer: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  itemContainerHorizontal: {
    width: "32px",
    height: "32px",
  },
  itemContainerVertical: {
    width: "32px",
    height: "32px",
    alignSelf: "flex-start",
  },

  // ── Tail (connector line) ──
  // The tail is positioned relative to the item (flex:1), not the
  // itemContainer. It starts at the center of the icon (left: 16px,
  // half the 32px container) and extends to the right edge of the item.
  tail: {
    position: "absolute",
    backgroundColor: breeze.color.stroke,
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
  },
  tailHorizontal: {
    // The tail starts at this icon's center (left: 50%) and extends
    // past the item's right edge to the next icon's center (right: -50%,
    // i.e. half an item width beyond the right edge). Since all items
    // are flex:1 (equal width), the next icon is exactly one half-width
    // past this item's right edge. top = 16px (icon vertical center).
    top: "16px",
    left: "50%",
    right: "-50%",
    height: "1px",
  },
  tailVertical: {
    left: "15px",
    top: "32px",
    bottom: "0",
    width: "1px",
  },
  tailFinish: {
    "&&": {
      backgroundColor: breeze.color.brand,
    },
  },
  // Dot mode: same as horizontal — extend to next icon's center.
  tailDot: {
    left: "50%",
    right: "-50%",
  },

  // ── Icon ──
  icon: {
    position: "relative",
    zIndex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "32px",
    height: "32px",
    borderRadius: "50%",
    fontSize: breeze.text.sm,
    fontWeight: breeze.weight.medium,
    transitionProperty: "background-color, border-color, color",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
    userSelect: "none",
  },
  iconSmall: {
    "&&": {
      width: "20px",
      height: "20px",
      fontSize: breeze.text.xs,
    },
  },
  // Wait
  iconWaitFilled: {
    backgroundColor: breeze.color.surface2,
    color: breeze.color.text3,
    border: `1px solid ${breeze.color.stroke}`,
  },
  iconWaitOutlined: {
    backgroundColor: "transparent",
    color: breeze.color.text3,
    border: `1px solid ${breeze.color.stroke}`,
  },
  // Process
  iconProcessFilled: {
    backgroundColor: breeze.color.brand,
    color: breeze.color.textOnBrand,
    border: `1px solid ${breeze.color.brand}`,
  },
  iconProcessOutlined: {
    backgroundColor: "transparent",
    color: breeze.color.brand,
    border: `1px solid ${breeze.color.brand}`,
  },
  // Finish
  iconFinishFilled: {
    backgroundColor: breeze.color.brand,
    color: breeze.color.textOnBrand,
    border: `1px solid ${breeze.color.brand}`,
  },
  iconFinishOutlined: {
    backgroundColor: breeze.color.brandSoft,
    color: breeze.color.brand,
    border: `1px solid ${breeze.color.brand}`,
  },
  // Error
  iconErrorFilled: {
    backgroundColor: breeze.color.danger,
    color: breeze.color.textOnBrand,
    border: `1px solid ${breeze.color.danger}`,
  },
  iconErrorOutlined: {
    backgroundColor: breeze.color.dangerSoft,
    color: breeze.color.danger,
    border: `1px solid ${breeze.color.danger}`,
  },

  // ── Dot type icon ──
  dot: {
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    backgroundColor: breeze.color.stroke,
    transitionProperty: "background-color, width, height",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
  },
  dotProcess: {
    "&&": {
      width: "12px",
      height: "12px",
      backgroundColor: breeze.color.brand,
    },
  },
  dotFinish: {
    "&&": {
      backgroundColor: breeze.color.brand,
    },
  },
  dotError: {
    "&&": {
      backgroundColor: breeze.color.danger,
    },
  },

  // ── Content (title + subTitle + description) ──
  content: {
    display: "flex",
    flexDirection: "column",
  },
  contentHorizontal: {
    alignItems: "center",
    marginTop: "8px",
  },
  contentVertical: {
    alignItems: "flex-start",
    marginLeft: "12px",
    flex: 1,
  },
  header: {
    display: "flex",
    alignItems: "center",
    columnGap: "8px",
  },
  title: {
    fontSize: breeze.text.md,
    fontWeight: breeze.weight.medium,
    color: breeze.color.text,
    lineHeight: "1.4",
  },
  titleSmall: {
    "&&": {
      fontSize: breeze.text.xs,
    },
  },
  titleWait: {
    color: breeze.color.text3,
    fontWeight: breeze.weight.normal,
  },
  subTitle: {
    fontSize: breeze.text.xs,
    color: breeze.color.text3,
  },
  description: {
    fontSize: breeze.text.sm,
    color: breeze.color.text3,
    marginTop: "4px",
    lineHeight: "1.4",
  },

  // ── Navigation type ──
  navItem: {
    cursor: "pointer",
    ":hover": {
      // Subtle hover indication for clickable steps.
    },
  },
  navItemDisabled: {
    cursor: "not-allowed",
  },

  // ── Progress ring (for percent) ──
  progressRing: {
    position: "absolute",
    top: "-2px",
    left: "-2px",
    width: "36px",
    height: "36px",
    pointerEvents: "none",
  },
});

// ── Component ─────────────────────────────────────────────────────────

export function Steps({
  className,
  style,
  variant = "filled",
  size = "default",
  type = "default",
  orientation = "horizontal",
  titlePlacement,
  current = 0,
  initial = 0,
  items = [],
  percent,
  status,
  onChange,
  iconRender,
}: StepsProps) {
  const styles = useStyles();
  const isVertical = orientation === "vertical";
  const isDot = type === "dot" || type === "inline";
  const isNav = type === "navigation";
  const isSmall = size === "small";

  // Resolve title placement: if not specified, dot/vertical → vertical,
  // else horizontal. (Currently the layout is driven by orientation; this
  // is kept for future fine-tuning of title placement independent of
  // orientation.)
  const resolvedTitlePlacement: StepsTitlePlacement =
    titlePlacement ?? (isDot || isVertical ? "vertical" : "horizontal");
  void resolvedTitlePlacement;

  // Compute the status of each item.
  const getItemStatus = useCallback(
    (item: StepItem, index: number): StepStatus => {
      // Explicit item status wins.
      if (item.status) return item.status;
      const realIndex = index + initial;
      if (realIndex === current) {
        return status ?? "process";
      }
      if (realIndex < current) return "finish";
      return "wait";
    },
    [current, initial, status],
  );

  const handleClick = useCallback(
    (item: StepItem, index: number) => (e: ReactMouseEvent<HTMLElement>) => {
      item.onClick?.(e);
      if (e.defaultPrevented) return;
      if (item.disabled) return;
      if (!onChange) return;
      onChange(index + initial);
    },
    [onChange, initial],
  );

  const rootClasses = [
    styles.root,
    isVertical ? styles.rootVertical : styles.rootHorizontal,
    isSmall ? styles.rootSmall : "",
    className ?? "",
  ].filter(Boolean).join(" ");

  return (
    <div className={rootClasses} style={style}>
      {items.map((item, index) => {
        const itemStatus = getItemStatus(item, index);
        const isLast = index === items.length - 1;
        const clickable = isNav && !!onChange && !item.disabled;

        // Icon class based on status + variant.
        let iconClass = "";
        if (isDot) {
          iconClass = [
            styles.dot,
            itemStatus === "process" ? styles.dotProcess : "",
            itemStatus === "finish" ? styles.dotFinish : "",
            itemStatus === "error" ? styles.dotError : "",
          ].filter(Boolean).join(" ");
        } else {
          const variantKey = variant === "outlined" ? "Outlined" : "Filled";
          const statusKey = itemStatus.charAt(0).toUpperCase() + itemStatus.slice(1);
          iconClass = [
            styles.icon,
            isSmall ? styles.iconSmall : "",
            (styles as Record<string, string>)[`icon${statusKey}${variantKey}`],
          ].filter(Boolean).join(" ");
        }

        // Default icon content.
        let iconContent: ReactNode = null;
        if (isDot) {
          iconContent = null; // the dot class itself is the visual
        } else if (item.icon) {
          iconContent = item.icon;
        } else if (itemStatus === "finish") {
          iconContent = <CheckmarkRegular fontSize={isSmall ? 12 : 14} />;
        } else if (itemStatus === "error") {
          iconContent = <DismissRegular fontSize={isSmall ? 12 : 14} />;
        } else {
          iconContent = index + initial + 1;
        }

        // Custom icon render.
        if (iconRender && !isDot) {
          iconContent = iconRender(iconContent, {
            index: index + initial,
            status: itemStatus,
            title: item.title,
            content: item.content,
          });
        }

        // Tail (connector) — not shown for the last item, or for dot
        // type in horizontal (dots have their own connector style).
        const showTail = !isLast;
        const tailClass = [
          styles.tail,
          isVertical ? styles.tailVertical : styles.tailHorizontal,
          isDot ? styles.tailDot : "",
          itemStatus === "finish" ? styles.tailFinish : "",
        ].filter(Boolean).join(" ");

        const itemClasses = [
          styles.item,
          isVertical ? styles.itemVertical : styles.itemHorizontal,
          isLast ? styles.itemLast : "",
          clickable ? styles.navItem : "",
          item.disabled ? styles.navItemDisabled : "",
          item.className ?? "",
        ].filter(Boolean).join(" ");

        const contentClasses = [
          styles.content,
          isVertical ? styles.contentVertical : styles.contentHorizontal,
        ].filter(Boolean).join(" ");

        const titleClasses = [
          styles.title,
          isSmall ? styles.titleSmall : "",
          itemStatus === "wait" ? styles.titleWait : "",
        ].filter(Boolean).join(" ");

        return (
          <div
            key={item.key ?? index}
            className={itemClasses}
            style={item.style}
            onClick={clickable ? handleClick(item, index) : undefined}
            role={clickable ? "button" : undefined}
            tabIndex={clickable && !item.disabled ? 0 : undefined}
            aria-disabled={item.disabled || undefined}
          >
            {showTail && <div className={tailClass} />}
            <div
              className={[
                styles.itemContainer,
                isVertical ? styles.itemContainerVertical : styles.itemContainerHorizontal,
              ].filter(Boolean).join(" ")}
            >
              <div className={iconClass}>
                {iconContent}
                {/* Progress ring for percent on the current step */}
                {percent !== undefined && itemStatus === "process" && !isDot && (
                  <svg className={styles.progressRing} viewBox="0 0 36 36">
                    <circle
                      cx="18" cy="18" r="16"
                      fill="none"
                      stroke={breeze.color.brand}
                      strokeWidth="2"
                      strokeDasharray={`${(percent / 100) * 100.5} 100.5`}
                      strokeLinecap="round"
                      transform="rotate(-90 18 18)"
                    />
                  </svg>
                )}
              </div>
            </div>
            {(item.title || item.content) && (
              <div className={contentClasses}>
                {item.title && (
                  <div className={styles.header}>
                    <span className={titleClasses}>{item.title}</span>
                    {item.subTitle && <span className={styles.subTitle}>{item.subTitle}</span>}
                  </div>
                )}
                {item.content && (
                  <div className={styles.description}>{item.content}</div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
