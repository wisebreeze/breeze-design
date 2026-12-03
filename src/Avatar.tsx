/**
 * BreezeAvatar — user avatar with image, icon, or text content.
 *
 * Displays a user's avatar as an image, icon, or initials/text. Supports:
 *
 *   - Three content types: image (src), icon, or text (children)
 *   - Shapes: "circle" (default) | "square"
 *   - Sizes: "small" | "medium" (default) | "large" | number | responsive
 *     object ({ xs, sm, md, lg, xl, xxl })
 *   - gap: pixel gap for text auto-scaling (when text overflows, it scales
 *     down to fit within size - gap*2)
 *   - Fallback: when an image fails to load, falls back to children or icon
 *   - Cross-origin support (crossOrigin)
 *   - Custom background color via style
 *
 * Avatar.Group — a row of overlapping avatars:
 *   - maxCount / max.count: limit visible avatars, show "+N" overflow
 *   - max.style: custom style for the overflow avatar
 *   - max.popover: show hidden avatars in a popover on hover/click
 *   - size / shape: apply to all children
 *   - Overlapping layout with negative margin
 *
 * Usage:
 *   <Avatar src="https://..." size="large" />
 *   <Avatar icon={<PersonRegular />} />
 *   <Avatar>AB</Avatar>
 *   <Avatar.Group max={{ count: 3 }}>
 *     <Avatar src="..." />
 *     <Avatar>A</Avatar>
 *     ...
 *   </Avatar.Group>
 */

import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type AnimationEvent as ReactAnimationEvent,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { PersonRegular } from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export type AvatarShape = "circle" | "square";

/** Size can be a preset string, a number (px), or a responsive object. */
export type AvatarSize =
  | "small"
  | "medium"
  | "large"
  | number
  | {
      xs?: number;
      sm?: number;
      md?: number;
      lg?: number;
      xl?: number;
      xxl?: number;
    };

export interface AvatarProps {
  /** Shape. Default "circle". */
  shape?: AvatarShape;
  /** Size preset, number, or responsive object. Default "medium". */
  size?: AvatarSize;
  /** Pixel gap for text auto-scaling. Default 4. */
  gap?: number;
  /** Image source (string or <img> element). */
  src?: string | ReactNode;
  /** Image srcset. */
  srcSet?: string;
  /** Whether the image is draggable. Default false. */
  draggable?: boolean | "true" | "false";
  /** Cross-origin setting for the image. */
  crossOrigin?: "anonymous" | "use-credentials" | "";
  /** Icon to display (when no src or children). */
  icon?: ReactNode;
  /** Text/initials content. */
  children?: ReactNode;
  /** Called when the image fails to load. Return false to prevent fallback. */
  onError?: () => boolean | void;
  /** Custom style (backgroundColor, color, etc.). */
  style?: CSSProperties;
  className?: string;
  /** Alt text for the image. */
  alt?: string;
}

export interface AvatarGroupMaxConfig {
  /** Maximum number of avatars to show. */
  count?: number;
  /** Style for the overflow "+N" avatar. */
  style?: CSSProperties;
  /** Show hidden avatars in a popover. Default: enabled on hover. */
  popover?: {
    trigger?: "hover" | "click";
    placement?: "top" | "bottom";
    disabled?: boolean;
  };
}

export interface AvatarGroupProps {
  children?: ReactNode;
  /** Size applied to all child avatars. */
  size?: AvatarSize;
  /** Shape applied to all child avatars. */
  shape?: AvatarShape;
  /** Max count config for overflow. */
  max?: AvatarGroupMaxConfig;
  /** (Deprecated) Use max.count instead. */
  maxCount?: number;
  /** (Deprecated) Use max.style instead. */
  maxStyle?: CSSProperties;
  /** Gap between avatars (negative overlap). Default based on size. */
  gap?: number;
  style?: CSSProperties;
  className?: string;
}

// ── Context (for Group → child size/shape propagation) ────────────────

interface AvatarContextValue {
  size?: AvatarSize;
  shape?: AvatarShape;
}

const AvatarContext = createContext<AvatarContextValue>({});

// ── Styles ────────────────────────────────────────────────────────────

const SIZE_MAP: Record<string, number> = {
  small: 24,
  medium: 32,
  large: 40,
};

const FONT_SIZE_MAP: Record<string, number> = {
  small: 12,
  medium: 14,
  large: 16,
};

const useStyles = makeStyles({
  root: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    color: breeze.color.textOnBrand,
    backgroundColor: breeze.color.brand,
    userSelect: "none",
    verticalAlign: "middle",
    flexShrink: 0,
    overflow: "hidden",
    position: "relative",
    boxSizing: "border-box",
  },
  circle: {
    borderRadius: "50%",
  },
  square: {
    borderRadius: breeze.radius.sm,
  },
  img: {
    width: "100%",
    height: "100%",
    objectFit: "cover" as const,
    display: "block",
  },
  icon: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    lineHeight: 1,
  },
  text: {
    display: "inline-block",
    transformOrigin: "center",
    whiteSpace: "nowrap",
    lineHeight: 1,
  },
});

const groupStyles = makeStyles({
  root: {
    display: "inline-flex",
    alignItems: "center",
  },
  item: {
    border: `2px solid ${breeze.color.bg}`,
    boxShadow: "none",
  },
  overflow: {
    cursor: "pointer",
    color: breeze.color.text2,
    backgroundColor: breeze.color.surface2,
    border: `2px solid ${breeze.color.bg}`,
  },
  // Overflow popover — fade/slide in on open, reverse on close.
  popoverEnterTop: {
    animationName: {
      from: { opacity: 0, transform: "translate(-50%, calc(-100% + 6px)) scale(0.96)" },
      to: { opacity: 1, transform: "translate(-50%, -100%) scale(1)" },
    },
    animationDuration: breeze.duration.fast,
    animationTimingFunction: breeze.ease.out,
    animationFillMode: "both",
  },
  popoverExitTop: {
    animationName: {
      from: { opacity: 1, transform: "translate(-50%, -100%) scale(1)" },
      to: { opacity: 0, transform: "translate(-50%, calc(-100% + 6px)) scale(0.96)" },
    },
    animationDuration: breeze.duration.fast,
    animationTimingFunction: breeze.ease.standard,
    animationFillMode: "both",
  },
  popoverEnterBottom: {
    animationName: {
      from: { opacity: 0, transform: "translate(-50%, -6px) scale(0.96)" },
      to: { opacity: 1, transform: "translate(-50%, 0) scale(1)" },
    },
    animationDuration: breeze.duration.fast,
    animationTimingFunction: breeze.ease.out,
    animationFillMode: "both",
  },
  popoverExitBottom: {
    animationName: {
      from: { opacity: 1, transform: "translate(-50%, 0) scale(1)" },
      to: { opacity: 0, transform: "translate(-50%, -6px) scale(0.96)" },
    },
    animationDuration: breeze.duration.fast,
    animationTimingFunction: breeze.ease.standard,
    animationFillMode: "both",
  },
});

// ── Helpers ───────────────────────────────────────────────────────────

/** Resolve a size value to a pixel number, handling responsive objects. */
function resolveSize(size: AvatarSize | undefined): number {
  if (size === undefined) return SIZE_MAP.medium;
  if (typeof size === "number") return size;
  if (typeof size === "string") return SIZE_MAP[size] ?? SIZE_MAP.medium;
  // Responsive object — pick the largest defined breakpoint for SSR safety.
  // In a real app you'd use a breakpoint observer; here we use md or the
  // first defined value.
  const r = size;
  return r.md ?? r.sm ?? r.lg ?? r.xs ?? r.xl ?? r.xxl ?? SIZE_MAP.medium;
}

function resolveFontSize(size: AvatarSize | undefined): number {
  if (typeof size === "string") return FONT_SIZE_MAP[size] ?? FONT_SIZE_MAP.medium;
  if (typeof size === "number") return Math.round(size * 0.45);
  return FONT_SIZE_MAP.medium;
}

// ── Avatar (single) ───────────────────────────────────────────────────

const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(
  function Avatar(
    {
      shape: shapeProp,
      size: sizeProp,
      gap = 4,
      src,
      srcSet,
      draggable = false,
      crossOrigin,
      icon,
      children,
      onError,
      style,
      className,
      alt,
    },
    ref,
  ) {
    const styles = useStyles();
    const ctx = useContext(AvatarContext);
    const shape = shapeProp ?? ctx.shape ?? "circle";
    const size = sizeProp ?? ctx.size ?? "medium";

    const numericSize = resolveSize(size);
    const fontSize = resolveFontSize(size);

    const textRef = useRef<HTMLSpanElement>(null);
    const rootRef = useRef<HTMLSpanElement>(null);
    const [scale, setScale] = useState(1);
    const [imgError, setImgError] = useState(false);

    // Combine forwarded ref + inner ref.
    const setRefs = (el: HTMLSpanElement | null) => {
      (rootRef as React.MutableRefObject<HTMLSpanElement | null>).current = el;
      if (typeof ref === "function") ref(el);
      else if (ref)
        (ref as React.MutableRefObject<HTMLSpanElement | null>).current = el;
    };

    // Auto-scale text to fit within the avatar.
    useLayoutEffect(() => {
      const textEl = textRef.current;
      const rootEl = rootRef.current;
      if (!textEl || !rootEl) return;
      const textWidth = textEl.offsetWidth;
      const rootWidth = rootEl.offsetWidth;
      if (textWidth === 0 || rootWidth === 0) return;
      if (gap * 2 < rootWidth) {
        setScale(rootWidth - gap * 2 < textWidth ? (rootWidth - gap * 2) / textWidth : 1);
      }
    }, [children, gap, numericSize]);

    // Reset error state when src changes.
    useEffect(() => {
      setImgError(false);
    }, [src, srcSet]);

    const handleError = () => {
      const ret = onError?.();
      if (ret !== false) {
        setImgError(true);
      }
    };

    const rootClasses = [
      styles.root,
      shape === "circle" ? styles.circle : styles.square,
      className,
    ].filter(Boolean).join(" ");

    const rootStyle: CSSProperties = {
      width: `${numericSize}px`,
      height: `${numericSize}px`,
      fontSize: `${fontSize}px`,
      ...style,
    };

    // Determine what to render:
    // 1. Image (if src and no error)
    // 2. Icon (if icon prop or default)
    // 3. Children (text/initials)
    let content: ReactNode;
    if (src && !imgError) {
      if (typeof src === "string") {
        content = (
          <img
            src={src}
            srcSet={srcSet}
            draggable={draggable === "true" ? true : draggable === "false" ? false : draggable}
            crossOrigin={crossOrigin || undefined}
            onError={handleError}
            alt={alt}
            className={styles.img}
          />
        );
      } else {
        // src is a ReactNode (e.g. <img>)
        content = src;
      }
    } else if (icon) {
      content = <span className={styles.icon}>{icon}</span>;
    } else if (children !== undefined && children !== null) {
      content = (
        <span
          ref={textRef}
          className={styles.text}
          style={{ transform: `scale(${scale})` }}
        >
          {children}
        </span>
      );
    } else {
      // Default icon
      content = (
        <span className={styles.icon}>
          <PersonRegular fontSize={Math.round(numericSize * 0.5)} />
        </span>
      );
    }

    return (
      <span
        ref={setRefs}
        className={rootClasses}
        style={rootStyle}
      >
        {content}
      </span>
    );
  },
);

// ── Avatar.Group ──────────────────────────────────────────────────────

const AvatarGroup = forwardRef<HTMLDivElement, AvatarGroupProps>(
  function AvatarGroup(
    {
      children,
      size,
      shape,
      max,
      maxCount,
      maxStyle,
      gap,
      style,
      className,
    },
    ref,
  ) {
    const styles = groupStyles();

    // Flatten children, filtering out null/undefined/boolean.
    const childArray = useMemo(
      () => Array.isArray(children) ? children.filter(Boolean) : children ? [children] : [],
      [children],
    );

    const effectiveMaxCount = max?.count ?? maxCount;
    const effectiveMaxStyle = max?.style ?? maxStyle;
    const popoverTrigger = max?.popover?.trigger ?? "hover";
    const popoverPlacement = max?.popover?.placement ?? "top";
    const popoverDisabled = max?.popover?.disabled ?? false;

    const numericSize = resolveSize(size);
    // Overlap: default is -8px for medium, scaled by size.
    const overlap = gap ?? -Math.max(4, Math.round(numericSize * 0.2));

    // Overflow popover state. `closing` keeps the portal mounted until the
    // exit animation finishes so the hide is animated too.
    const [popoverState, setPopoverState] = useState<"closed" | "open" | "closing">("closed");
    const popoverOpen = popoverState === "open";
    const [popoverPos, setPopoverPos] = useState<{ top: number; left: number } | null>(null);
    const overflowRef = useRef<HTMLSpanElement>(null);
    const closeTimer = useRef<number | undefined>(undefined);

    const showOverflow = effectiveMaxCount !== undefined && childArray.length > effectiveMaxCount;
    const visibleChildren = showOverflow
      ? childArray.slice(0, effectiveMaxCount)
      : childArray;
    const hiddenChildren = showOverflow
      ? childArray.slice(effectiveMaxCount)
      : [];
    const overflowCount = hiddenChildren.length;

    const openPopover = () => {
      if (popoverDisabled || overflowCount === 0) return;
      const el = overflowRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setPopoverPos({
        top: popoverPlacement === "top" ? rect.top : rect.bottom,
        left: rect.left + rect.width / 2,
      });
      setPopoverState("open");
    };

    const closePopover = () => {
      setPopoverState((prev) => (prev === "open" ? "closing" : prev));
    };

    const handlePopoverAnimationEnd = (e: ReactAnimationEvent<HTMLDivElement>) => {
      if (e.target !== e.currentTarget) return;
      if (popoverState === "closing") {
        setPopoverState("closed");
        setPopoverPos(null);
      }
    };

    const handleMouseEnter = () => {
      if (popoverTrigger !== "hover") return;
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
      if (popoverState !== "open") openPopover();
    };

    const handleMouseLeave = () => {
      if (popoverTrigger !== "hover") return;
      closeTimer.current = window.setTimeout(closePopover, 150);
    };

    const handleClick = () => {
      if (popoverTrigger !== "click") return;
      if (popoverOpen) closePopover();
      else openPopover();
    };

    // Close popover on outside click.
    useEffect(() => {
      if (!popoverOpen) return;
      const onDown = (e: PointerEvent) => {
        const target = e.target as Node;
        // Check if click is inside the popover content or the overflow avatar.
        const popoverEl = document.querySelector("[data-breeze-avatar-popover]");
        if (popoverEl?.contains(target)) return;
        if (overflowRef.current?.contains(target)) return;
        closePopover();
      };
      document.addEventListener("pointerdown", onDown, true);
      return () => document.removeEventListener("pointerdown", onDown, true);
    }, [popoverOpen]);

    // Re-position popover on scroll/resize.
    useEffect(() => {
      if (!popoverOpen) return;
      const update = () => {
        const el = overflowRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        setPopoverPos({
          top: popoverPlacement === "top" ? rect.top : rect.bottom,
          left: rect.left + rect.width / 2,
        });
      };
      window.addEventListener("scroll", update, true);
      window.addEventListener("resize", update);
      return () => {
        window.removeEventListener("scroll", update, true);
        window.removeEventListener("resize", update);
      };
    }, [popoverOpen, popoverPlacement]);

    const ctxValue = useMemo<AvatarContextValue>(() => ({ size, shape }), [size, shape]);

    return (
      <AvatarContext.Provider value={ctxValue}>
        <div
          ref={ref}
          className={[styles.root, className].filter(Boolean).join(" ")}
          style={style}
        >
          {visibleChildren.map((child, index) => (
            <div
              key={index}
              style={{
                marginLeft: index === 0 ? 0 : `${overlap}px`,
              }}
            >
              {child}
            </div>
          ))}
          {showOverflow && (
            <div
              style={{ marginLeft: `${overlap}px` }}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
              onClick={handleClick}
            >
              <span ref={overflowRef} style={{ display: "inline-flex" }}>
                <Avatar
                  size={size}
                  shape={shape}
                  style={{
                    ...(effectiveMaxStyle ?? {}),
                    cursor: "pointer",
                    color: breeze.color.text2,
                    backgroundColor: breeze.color.surface2,
                    border: `2px solid ${breeze.color.bg}`,
                  }}
                >
                  +{overflowCount}
                </Avatar>
              </span>
            </div>
          )}
          {popoverState !== "closed" && popoverPos && createPortal(
            <div
              data-breeze-avatar-popover
              className={[
                popoverState === "open"
                  ? (popoverPlacement === "top" ? styles.popoverEnterTop : styles.popoverEnterBottom)
                  : (popoverPlacement === "top" ? styles.popoverExitTop : styles.popoverExitBottom),
              ].join(" ")}
              style={{
                position: "fixed",
                top: `${popoverPlacement === "top" ? popoverPos.top - 8 : popoverPos.top + 8}px`,
                left: `${popoverPos.left}px`,
                transform: popoverPlacement === "top" ? "translate(-50%, -100%) scale(1)" : "translate(-50%, 0) scale(1)",
                zIndex: 1000002,
              }}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
              onAnimationEnd={handlePopoverAnimationEnd}
            >
              <div
                style={{
                  backgroundColor: breeze.color.elevated,
                  border: `1px solid ${breeze.color.stroke}`,
                  borderRadius: breeze.radius.md,
                  boxShadow: breeze.shadow.lg,
                  padding: "8px",
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "4px",
                  maxWidth: "240px",
                }}
              >
                {hiddenChildren.map((child, index) => (
                  <div key={index}>{child}</div>
                ))}
              </div>
            </div>,
            document.body,
          )}
        </div>
      </AvatarContext.Provider>
    );
  },
);

// Attach Group as Avatar.Group
const CompoundedAvatar = Object.assign(Avatar, { Group: AvatarGroup });
export { CompoundedAvatar as Avatar };
