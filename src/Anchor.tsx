/**
 * BreezeAnchor — anchor navigation with scroll-spy.
 *
 * A list of anchor links that highlight the currently-visible section as
 * the user scrolls. Clicking a link smoothly scrolls to the target.
 *
 * API mirrors the common Anchor pattern:
 *   <Anchor items={[{ key: "a", href: "#a", title: "A" }]} />
 *   <Anchor direction="horizontal" items={[...]} />
 *   <Anchor offsetTop={100} bounds={5} onChange={...} />
 *
 * Features:
 *   - items: array of { key, href, title, target, targetOffset, children }
 *   - direction: "vertical" (default) | "horizontal"
 *   - offsetTop: scroll offset from top to trigger active state
 *   - bounds: pixel tolerance for active detection
 *   - targetOffset: scroll offset when clicking a link
 *   - getContainer: custom scroll container (default window)
 *   - getCurrentAnchor: custom active-link resolver
 *   - onChange: fires when the active link changes
 *   - onClick: fires when a link is clicked
 *   - replace: use history.replaceState instead of pushState
 *   - affix: sticky positioning (default true)
 *   - Ink indicator: a brand-colored bar that slides to the active link
 *   - Nested links: vertical mode supports children for sub-sections
 *   - Smooth scroll animation
 *   - Breeze tokens for all colors / radii
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { makeStyles } from "@fluentui/react-components";
import { breeze } from "./tokens";

// ── Types ─────────────────────────────────────────────────────────────

export type AnchorDirection = "vertical" | "horizontal";

export interface AnchorLinkItem {
  key: string;
  /** Anchor href, e.g. "#section-1". */
  href: string;
  /** Link label. */
  title: ReactNode;
  /** Optional target attribute for external links. */
  target?: string;
  /** Per-link scroll offset override. */
  targetOffset?: number;
  /** Nested sub-links (vertical mode only). */
  children?: AnchorLinkItem[];
}

export interface AnchorProps {
  className?: string;
  style?: CSSProperties;
  /** Anchor link items. */
  items?: AnchorLinkItem[];
  /** Layout direction. Default "vertical". */
  direction?: AnchorDirection;
  /** Scroll offset from top to trigger active state. Default 0. */
  offsetTop?: number;
  /** Pixel tolerance for active detection. Default 5. */
  bounds?: number;
  /** Scroll offset when clicking a link. Defaults to offsetTop. */
  targetOffset?: number;
  /** Custom scroll container. Default window. */
  getContainer?: () => HTMLElement | Window;
  /** Custom active-link resolver. */
  getCurrentAnchor?: (activeLink: string) => string;
  /** Fires when the active link changes. */
  onChange?: (currentActiveLink: string) => void;
  /** Fires when a link is clicked. */
  onClick?: (
    e: ReactMouseEvent<HTMLElement>,
    link: { title: ReactNode; href: string },
  ) => void;
  /** Use history.replaceState instead of pushState. */
  replace?: boolean;
  /** Sticky positioning. Default true. */
  affix?: boolean;
}

interface AnchorContextValue {
  registerLink: (link: string, targetOffset?: number) => void;
  unregisterLink: (link: string) => void;
  activeLink: string | null;
  scrollTo: (link: string, targetOffset?: number) => void;
  onClick?: AnchorProps["onClick"];
  direction: AnchorDirection;
}

const AnchorContext = createContext<AnchorContextValue | null>(null);

// ── Helpers ───────────────────────────────────────────────────────────

const SHARP_MATCHER = /#([^\t\r\n\f\v]+)$/;

function getDefaultContainer(): HTMLElement | Window {
  return window;
}

function getOffsetTop(element: HTMLElement, container: HTMLElement | Window): number {
  if (!element.getClientRects().length) return 0;
  const rect = element.getBoundingClientRect();
  if (rect.width || rect.height) {
    if (container === window) {
      return rect.top - (element.ownerDocument.documentElement?.clientTop || 0);
    }
    return rect.top - (container as HTMLElement).getBoundingClientRect().top;
  }
  return rect.top;
}

function getScrollTop(container: HTMLElement | Window): number {
  if (container === window) {
    return window.scrollY || document.documentElement.scrollTop;
  }
  return (container as HTMLElement).scrollTop;
}

function smoothScrollTo(
  container: HTMLElement | Window,
  targetY: number,
  callback?: () => void,
) {
  const start =
    container === window
      ? window.scrollY || document.documentElement.scrollTop
      : (container as HTMLElement).scrollTop;
  const distance = targetY - start;
  const duration = 300;
  const startTime = performance.now();

  function step(now: number) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    // easeInOutCubic
    const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
    const y = start + distance * eased;
    if (container === window) {
      window.scrollTo(0, y);
    } else {
      (container as HTMLElement).scrollTop = y;
    }
    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      callback?.();
    }
  }
  requestAnimationFrame(step);
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  wrapper: {
    display: "inline-block",
    position: "relative",
  },
  wrapperAffix: {
    position: "sticky",
    top: "0",
  },
  wrapperHorizontal: {
    display: "flex",
    alignItems: "center",
  },
  anchor: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    ...{ rowGap: "4px" } as Record<string, string>,
  },
  anchorHorizontal: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: "16px",
  },
  // Ink indicator — a brand-colored bar that slides to the active link.
  ink: {
    position: "absolute",
    backgroundColor: breeze.color.brand,
    borderRadius: breeze.radius.full,
    transitionProperty: "top, height, left, width",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
    opacity: 0,
  },
  inkVisible: {
    opacity: 1,
  },
  inkVertical: {
    left: "0",
    width: "2px",
  },
  inkHorizontal: {
    top: "0",
    height: "2px",
  },
  // Link wrapper
  link: {
    position: "relative",
  },
  linkActive: {},
  // Link title (the <a>)
  linkTitle: {
    display: "inline-block",
    color: breeze.color.text2,
    textDecoration: "none",
    fontSize: breeze.text.sm,
    lineHeight: "1.6",
    paddingInline: "12px",
    cursor: "pointer",
    transitionProperty: "color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": {
      color: breeze.color.brand,
    },
  },
  linkTitleActive: {
    color: breeze.color.brand,
    fontWeight: breeze.weight.semibold,
  },
  // Nested children container
  nested: {
    display: "flex",
    flexDirection: "column",
    marginLeft: "12px",
    borderLeft: `1px solid ${breeze.color.stroke}`,
    paddingLeft: "4px",
  },
});

// ── AnchorLink (internal) ─────────────────────────────────────────────

interface AnchorLinkProps {
  item: AnchorLinkItem;
}

function AnchorLink({ item }: AnchorLinkProps) {
  const styles = useStyles();
  const context = useContext(AnchorContext);
  const { href, title, target, targetOffset, children } = item;

  useEffect(() => {
    context?.registerLink(href, targetOffset);
    return () => context?.unregisterLink(href);
  }, [href, targetOffset, context]);

  const active = context?.activeLink === href;

  const handleClick = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    context?.onClick?.(e, { title, href });
    context?.scrollTo?.(href, targetOffset);

    if (e.defaultPrevented) return;

    const isExternal = href.startsWith("http://") || href.startsWith("https://");
    if (isExternal) return;

    e.preventDefault();
    // Internal anchor — update URL without jumping
    // (history method handled by parent's replace prop via context)
    void target;
  };

  return (
    <div className={`${styles.link} ${active ? styles.linkActive : ""}`}>
      <a
        className={`${styles.linkTitle} ${active ? styles.linkTitleActive : ""}`}
        href={href}
        title={typeof title === "string" ? title : undefined}
        target={target}
        onClick={handleClick}
      >
        {title}
      </a>
      {context?.direction !== "horizontal" && children && children.length > 0 && (
        <div className={styles.nested}>
          {children.map((child) => (
            <AnchorLink key={child.key} item={child} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Anchor ────────────────────────────────────────────────────────────

export function Anchor({
  className,
  style,
  items,
  direction = "vertical",
  offsetTop = 0,
  bounds = 5,
  targetOffset,
  getContainer,
  getCurrentAnchor,
  onChange,
  onClick,
  replace,
  affix = true,
}: AnchorProps) {
  const styles = useStyles();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inkRef = useRef<HTMLSpanElement>(null);
  const [links, setLinks] = useState<string[]>([]);
  const [activeLink, setActiveLink] = useState<string | null>(null);
  const animatingRef = useRef(false);
  const linkTargetOffsets = useRef<Record<string, number>>({});
  const activeLinkRef = useRef<string | null>(null);

  const getCurrentContainer = getContainer ?? getDefaultContainer;

  // ── Register / unregister links ──
  const registerLink = useCallback((link: string, to?: number) => {
    setLinks((prev) => (prev.includes(link) ? prev : [...prev, link]));
    if (to !== undefined) linkTargetOffsets.current[link] = to;
  }, []);

  const unregisterLink = useCallback((link: string) => {
    setLinks((prev) => prev.filter((l) => l !== link));
    delete linkTargetOffsets.current[link];
  }, []);

  // ── Determine active link from scroll position ──
  const getInternalCurrentAnchor = useCallback(
    (allLinks: string[], offTop: number, bnds: number): string => {
      const sections: { link: string; top: number }[] = [];
      const container = getCurrentContainer();
      allLinks.forEach((link) => {
        const match = SHARP_MATCHER.exec(link);
        if (!match) return;
        const el = document.getElementById(match[1]);
        if (!el) return;
        const linkOff = linkTargetOffsets.current[link] ?? offTop;
        const top = getOffsetTop(el, container);
        if (top <= linkOff + bnds) {
          sections.push({ link, top });
        }
      });
      if (sections.length) {
        return sections.reduce((prev, curr) => (curr.top > prev.top ? curr : prev)).link;
      }
      return "";
    },
    [getCurrentContainer],
  );

  // ── Set active link with onChange ──
  const setCurrentActiveLink = useCallback(
    (link: string, force = false) => {
      const newLink = getCurrentAnchor ? getCurrentAnchor(link) : link;
      const isSame = activeLinkRef.current === newLink;
      if (isSame && !force) return;
      if (!isSame) {
        setActiveLink(newLink);
        activeLinkRef.current = newLink;
      }
      onChange?.(link);
    },
    [getCurrentAnchor, onChange],
  );

  // ── Scroll handler ──
  const handleScroll = useCallback(() => {
    if (animatingRef.current) return;
    const current = getInternalCurrentAnchor(
      links,
      typeof targetOffset === "number" ? targetOffset : offsetTop,
      bounds,
    );
    setCurrentActiveLink(current);
  }, [links, offsetTop, bounds, targetOffset, getInternalCurrentAnchor, setCurrentActiveLink]);

  // ── Scroll to a link ──
  const scrollTo = useCallback(
    (link: string, to?: number) => {
      setCurrentActiveLink(link, true);
      const match = SHARP_MATCHER.exec(link);
      if (!match) return;
      const el = document.getElementById(match[1]);
      if (!el) return;

      const container = getCurrentContainer();
      const scrollTop = getScrollTop(container);
      const eleOffsetTop = getOffsetTop(el, container);
      let y = scrollTop + eleOffsetTop;
      const finalOffset = to ?? targetOffset ?? offsetTop ?? 0;
      y -= finalOffset;

      animatingRef.current = true;
      smoothScrollTo(container, y, () => {
        animatingRef.current = false;
      });

      // Update URL
      if (!replace) {
        window.history.pushState(null, "", link);
      } else {
        window.history.replaceState(null, "", link);
      }
    },
    [getCurrentContainer, targetOffset, offsetTop, replace, setCurrentActiveLink],
  );

  // ── Listen to scroll ──
  useEffect(() => {
    const container = getCurrentContainer();
    handleScroll();
    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, [links, getCurrentContainer, handleScroll]);

  // ── Update ink indicator position ──
  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    const ink = inkRef.current;
    if (!wrapper || !ink) return;
    const activeEl = wrapper.querySelector<HTMLElement>(`[data-anchor-active="true"]`);
    if (!activeEl) {
      ink.style.opacity = "0";
      return;
    }
    if (direction === "vertical") {
      ink.style.top = `${activeEl.offsetTop}px`;
      ink.style.height = `${activeEl.clientHeight}px`;
      ink.style.left = "0";
      ink.style.width = "2px";
    } else {
      ink.style.left = `${activeEl.offsetLeft}px`;
      ink.style.width = `${activeEl.clientWidth}px`;
      ink.style.top = `${activeEl.offsetTop + activeEl.clientHeight - 2}px`;
      ink.style.height = "2px";
    }
    ink.style.opacity = "1";
  }, [activeLink, direction, items]);

  // ── Context value ──
  const contextValue = useMemo<AnchorContextValue>(
    () => ({
      registerLink,
      unregisterLink,
      activeLink,
      scrollTo,
      onClick,
      direction,
    }),
    [registerLink, unregisterLink, activeLink, scrollTo, onClick, direction],
  );

  const wrapperClass = [
    styles.wrapper,
    affix ? styles.wrapperAffix : "",
    direction === "horizontal" ? styles.wrapperHorizontal : "",
    className ?? "",
  ].filter(Boolean).join(" ");

  const anchorClass = [
    styles.anchor,
    direction === "horizontal" ? styles.anchorHorizontal : "",
  ].filter(Boolean).join(" ");

  const inkClass = [
    styles.ink,
    activeLink ? styles.inkVisible : "",
    direction === "vertical" ? styles.inkVertical : styles.inkHorizontal,
  ].filter(Boolean).join(" ");

  return (
    <AnchorContext.Provider value={contextValue}>
      <div ref={wrapperRef} className={wrapperClass} style={style}>
        <div className={anchorClass}>
          <span ref={inkRef} className={inkClass} />
          {items?.map((item) => (
            <div key={item.key} data-anchor-active={activeLink === item.href ? "true" : "false"}>
              <AnchorLink item={item} />
            </div>
          ))}
        </div>
      </div>
    </AnchorContext.Provider>
  );
}
