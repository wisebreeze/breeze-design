/**
 * BreezeLoadingOverlay — dimmed, blurred pane with a spinner, used to block
 * a region while data is in flight.
 *
 * The overlay covers its content when `children` are provided (the wrapper
 * becomes `position: relative`), or covers the nearest positioned ancestor
 * when used standalone. `fullscreen` switches it to a fixed, viewport-wide
 * veil.
 *
 * Behaviour:
 *   - Fades in over the normal duration and fades out before unmounting, so
 *     short requests do not flash.
 *   - `delay` postpones the appearance of the veil — useful to swallow
 *     sub-300ms loads entirely.
 *   - `blur` adds a backdrop blur behind the dim layer.
 *   - Announces itself with `role="status"`, since the spinner itself is
 *     decorative.
 *
 * Usage:
 *   <LoadingOverlay loading={saving}>
 *     <Card>…form…</Card>
 *   </LoadingOverlay>
 *
 *   <div style={{ position: "relative" }}>
 *     <Chart data={data} />
 *     <LoadingOverlay loading={refreshing} blur label="Refreshing chart…" />
 *   </div>
 *
 *   <LoadingOverlay loading={booting} fullscreen label="Starting up…" />
 */

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { Spinner, type SpinnerSize } from "./Spinner";

// Matches the fade-out transition so the node is removed only after the
// opacity has settled.
const EXIT_MS = 160;

const useStyles = makeStyles({
  container: {
    position: "relative",
  },
  overlay: {
    position: "absolute",
    inset: 0,
    zIndex: 10,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    rowGap: "10px",
    // Half-transparent surface: lets the content tint through while
    // killing contrast so the spinner stays readable in both themes.
    backgroundColor: "color-mix(in srgb, var(--breeze-surface) 72%, transparent)",
    transitionProperty: "opacity",
    transitionDuration: breeze.duration.normal,
    transitionTimingFunction: breeze.ease.standard,
  },
  overlayBlur: {
    backdropFilter: "blur(2px)",
  },
  overlayFullscreen: {
    position: "fixed",
    zIndex: 1000,
  },
  label: {
    fontSize: breeze.text.sm,
    color: breeze.color.text2,
    textAlign: "center",
    maxWidth: "80%",
  },
});

export interface LoadingOverlayProps {
  /** Whether the overlay is shown. */
  loading: boolean;
  /** Content kept visible underneath the veil. */
  children?: ReactNode;
  /** Text shown below the spinner. */
  label?: ReactNode;
  /** Spinner size preset. Defaults to "medium". */
  size?: SpinnerSize;
  /** Adds a backdrop blur behind the dim layer. */
  blur?: boolean;
  /** Covers the whole viewport with a fixed layer. */
  fullscreen?: boolean;
  /** Milliseconds to wait before showing, to avoid flashing on fast loads. */
  delay?: number;
  className?: string;
  style?: CSSProperties;
}

export function LoadingOverlay({
  loading,
  children,
  label,
  size = "medium",
  blur = false,
  fullscreen = false,
  delay = 0,
  className,
  style,
}: LoadingOverlayProps) {
  const styles = useStyles();
  const [mounted, setMounted] = useState(loading && delay === 0);
  const [visible, setVisible] = useState(false);

  // Show side: honour `delay` before putting the node in the DOM.
  useEffect(() => {
    if (!loading) return;
    if (delay === 0) {
      setMounted(true);
      return;
    }
    const timer = window.setTimeout(() => setMounted(true), delay);
    return () => window.clearTimeout(timer);
  }, [loading, delay]);

  // Enter side: start transparent, then flip to opaque on the next frame so
  // the transition has a starting value to animate from. Skipped while
  // hiding — the leave effect below owns the opacity then.
  useEffect(() => {
    if (!loading || !mounted) return;
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, [loading, mounted]);

  // Leave side: fade first, unmount after the transition.
  useEffect(() => {
    if (loading || !mounted) return;
    setVisible(false);
    const timer = window.setTimeout(() => setMounted(false), EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [loading, mounted]);

  const overlay = mounted ? (
    <div
      className={[
        styles.overlay,
        blur ? styles.overlayBlur : "",
        fullscreen ? styles.overlayFullscreen : "",
        children == null ? (className ?? "") : "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        ...(children == null ? style : undefined),
        opacity: visible ? 1 : 0,
      }}
      role="status"
      aria-busy="true"
    >
      <Spinner size={size} color={breeze.color.brand} />
      {label != null && <span className={styles.label}>{label}</span>}
    </div>
  ) : null;

  if (children == null) return overlay;

  return (
    <div className={`${styles.container} ${className ?? ""}`} style={style}>
      {children}
      {overlay}
    </div>
  );
}
