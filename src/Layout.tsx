/**
 * BreezeLayout — page scaffold composing TopBar / Navigation / BottomBar.
 *
 * Slots (all optional):
 *   - topBar   : sticky application bar above everything
 *   - sidebar  : Navigation (or any node) placed according to `sidebarMode`
 *   - children : the scrolling main area
 *   - bottomBar: fixed navigation bar at the bottom
 *   - aside    : optional extra panel on the opposite edge
 *
 * Sidebar placement (`sidebarMode`):
 *   - "full"        : left column beside the top bar, running the whole height
 *   - "inset"       : left column inside the top bar's row, below it
 *   - "right"       : same as "full" but on the right edge
 *   - "inset-right" : same as "inset" but on the right edge
 *   - "offcanvas"   : hidden behind a toggle, slides in over the content
 *
 * `sidebarEdge` is an alternative to the four fixed modes: pick the edge
 * ("left" | "right") and whether it spans the whole height or sits below the
 * top bar (`sidebarSpan`: "full" | "below-top").
 *
 * The component only positions the slots; it never wraps them, so TopBar's
 * sticky behaviour and Navigation's own collapse animation keep working.
 *
 * Usage:
 *   <Layout
 *     topBar={<TopBar center="My app" right={<Avatar />} />}
 *     sidebar={<Navigation items={items} selectedKey={key} onSelect={go} />}
 *     bottomBar={<BottomBar items={tabs} value={tab} onChange={setTab} />}
 *     sidebarMode="inset"
 *   >
 *     <Outlet />
 *   </Layout>
 */

import { useState, type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

export type LayoutSidebarMode = "full" | "inset" | "right" | "inset-right" | "offcanvas";
export type LayoutSidebarEdge = "left" | "right";
export type LayoutSidebarSpan = "full" | "below-top";

export interface LayoutProps {
  topBar?: ReactNode;
  sidebar?: ReactNode;
  aside?: ReactNode;
  bottomBar?: ReactNode;
  children?: ReactNode;
  /** Where the sidebar sits. Default "full". */
  sidebarMode?: LayoutSidebarMode;
  /** Edge of the sidebar; overrides the edge implied by `sidebarMode`. */
  sidebarEdge?: LayoutSidebarEdge;
  /** Height the sidebar spans; overrides the span implied by `sidebarMode`. */
  sidebarSpan?: LayoutSidebarSpan;
  /** Sidebar width in px. Default 240. */
  sidebarWidth?: number;
  /** Bottom bar height in px. Default 72. */
  bottomBarHeight?: number;
  /** Offcanvas overlay openness. When omitted the toggle button in the
   *  sidebar slot controls it (uncontrolled). */
  sidebarOpen?: boolean;
  /** Fired whenever the offcanvas sidebar opens or closes. */
  onSidebarOpenChange?: (open: boolean) => void;
  /** Remove the main area's own padding. Default false. */
  flush?: boolean;
  className?: string;
  style?: CSSProperties;
}

const useStyles = makeStyles({
  root: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    height: "100%",
    minHeight: 0,
    overflow: "hidden",
    backgroundColor: breeze.color.bg,
    color: breeze.color.text,
    fontFamily: breeze.font.family,
  },
  body: {
    display: "flex",
    flex: "1",
    minHeight: 0,
    overflow: "hidden",
  },
  side: {
    flexShrink: 0,
    height: "100%",
    overflow: "hidden",
    borderRight: `1px solid ${breeze.color.stroke}`,
  },
  // Right-edge full-height sidebar: border on its left instead.
  sideRight: { borderRight: "none", borderLeft: `1px solid ${breeze.color.stroke}` },
  // Right column of the full-height shell: top bar + main stacked.
  column: {
    display: "flex",
    flexDirection: "column",
    flex: "1",
    minWidth: 0,
    minHeight: 0,
  },
  main: {
    position: "relative",
    flex: "1",
    minWidth: 0,
    minHeight: 0,
    overflow: "auto",
  },
  mainPadded: { padding: "24px" },
  aside: {
    flexShrink: 0,
    overflow: "auto",
  },
  asideRight: { borderLeft: `1px solid ${breeze.color.stroke}` },
  asideLeft: { borderRight: `1px solid ${breeze.color.stroke}` },
  bottomWrap: { flexShrink: 0 },

  // ── Inset: top bar spans everything, sidebar starts below it ──
  insetBody: {
    display: "flex",
    flex: "1",
    minHeight: 0,
    gap: "0",
    padding: "0 0 0 0",
  },
  insetSideRight: {
    margin: "12px 12px 12px 0",
  },
  insetSide: {
    margin: "12px 0 12px 12px",
    height: "calc(100% - 24px)",
    borderRadius: breeze.radius.md,
    border: `1px solid ${breeze.color.stroke}`,
    overflow: "hidden",
    flexShrink: 0,
    boxShadow: breeze.shadow.sm,
  },

  // ── Offcanvas ──
  offcanvasPanel: {
    position: "absolute",
    top: "0",
    bottom: "0",
    left: "0",
    zIndex: 31,
    backgroundColor: breeze.color.elevated,
    boxShadow: breeze.shadow.lg,
    transitionProperty: "transform",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
  },
  offcanvasOpen: { transform: "translateX(0)" },
  offcanvasClosed: { transform: "translateX(-100%)" },
  offcanvasBackdrop: {
    position: "absolute",
    inset: "0",
    zIndex: 30,
    backgroundColor: "var(--breeze-overlay)",
    border: "none",
    padding: "0",
    transitionProperty: "opacity",
    transitionDuration: breeze.duration.normal,
  },
});

export function Layout({
  topBar,
  sidebar,
  aside,
  bottomBar,
  children,
  sidebarMode = "full",
  sidebarEdge,
  sidebarSpan,
  sidebarWidth = 240,
  bottomBarHeight = 72,
  sidebarOpen: sidebarOpenProp,
  onSidebarOpenChange,
  flush = false,
  className,
  style,
}: LayoutProps) {
  const styles = useStyles();
  const [innerOpen, setInnerOpen] = useState(false);
  const sidebarOpen = sidebarOpenProp ?? innerOpen;
  const setSidebarOpen = (open: boolean) => {
    if (sidebarOpenProp === undefined) setInnerOpen(open);
    onSidebarOpenChange?.(open);
  };

  const main = (
    <div className={[styles.main, !flush && styles.mainPadded].filter(Boolean).join(" ")}>
      {children}
    </div>
  );
  const sideStyle: CSSProperties = { width: sidebarWidth };

  // Edge / span implied by the mode, then overridden by the explicit props.
  const modeEdge: LayoutSidebarEdge =
    sidebarMode === "right" || sidebarMode === "inset-right" ? "right" : "left";
  const modeSpan: LayoutSidebarSpan =
    sidebarMode === "inset" || sidebarMode === "inset-right" ? "below-top" : "full";
  const edge = sidebarEdge ?? modeEdge;
  const span = sidebarSpan ?? modeSpan;

  const sideNode = sidebar && (
    <nav
      className={[
        span === "below-top" ? styles.insetSide : styles.side,
        span === "below-top" && edge === "right" && styles.insetSideRight,
        span === "full" && edge === "right" && styles.sideRight,
      ].filter(Boolean).join(" ")}
      style={sideStyle}
      aria-label="Sidebar"
    >
      {sidebar}
    </nav>
  );

  // The extra panel sits on the opposite edge of the main content.
  const asideNode = aside && (
    <div
      className={[styles.aside, edge === "right" ? styles.asideLeft : styles.asideRight].join(" ")}
      style={{ width: 280 }}
    >
      {aside}
    </div>
  );

  const bottom = bottomBar && (
    <div className={styles.bottomWrap} style={{ height: bottomBarHeight }}>
      {bottomBar}
    </div>
  );

  if (sidebarMode === "offcanvas") {
    return (
      <div className={[styles.root, className].filter(Boolean).join(" ")} style={style}>
        {topBar}
        <div className={styles.body}>
          {main}
          {asideNode}
          <div
            className={[styles.offcanvasPanel, sidebarOpen ? styles.offcanvasOpen : styles.offcanvasClosed].join(" ")}
            style={sideStyle}
            aria-hidden={!sidebarOpen}
          >
            {sidebar}
          </div>
          {sidebarOpen && (
            <button
              type="button"
              aria-label="Close sidebar"
              className={styles.offcanvasBackdrop}
              style={{ opacity: 1 }}
              onClick={() => setSidebarOpen(false)}
            />
          )}
        </div>
        {bottom}
        {sidebarOpenProp === undefined && (
          <button
            type="button"
            aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{
              position: "absolute",
              top: 12,
              left: 12,
              zIndex: 32,
              width: 32,
              height: 32,
              borderRadius: breeze.radius.sm,
              border: `1px solid ${breeze.color.stroke}`,
              backgroundColor: breeze.color.elevated,
              color: breeze.color.text,
              cursor: "pointer",
            }}
          >
            ☰
          </button>
        )}
      </div>
    );
  }

  // Below-the-top-bar sidebar: top bar above everything, then sidebar+main.
  if (span === "below-top") {
    return (
      <div className={[styles.root, className].filter(Boolean).join(" ")} style={style}>
        {topBar}
        <div className={styles.insetBody}>
          {edge === "left" && sideNode}
          {main}
          {edge === "left" ? asideNode : sideNode}
        </div>
        {bottom}
      </div>
    );
  }

  // Full-height sidebar: sidebar and top bar share the first row.
  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")} style={style}>
      <div className={styles.body}>
        {edge === "left" && sideNode}
        <div className={styles.column}>
          {topBar}
          <div className={styles.body}>
            {main}
            {edge === "left" ? asideNode : sideNode}
          </div>
        </div>
      </div>
      {bottom}
    </div>
  );
}
