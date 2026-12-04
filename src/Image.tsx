/**
 * BreezeImage — image with click-to-zoom preview.
 *
 * Renders a normal <img> thumbnail. Clicking it opens a full-screen preview
 * overlay where the image can be dragged, zoomed (wheel or toolbar), rotated,
 * flipped, and downloaded. When multiple images share a `group`, the preview
 * shows left / right arrows to switch between them; the transition is a
 * smooth fly-back to the thumbnail position (seamless).
 *
 * On close, the preview image flies back to the thumbnail's current position
 * and fades out, giving a seamless return-to-origin transition.
 *
 * Features:
 *   - Group preview: arrow keys / on-screen arrows cycle through images.
 *   - Drag to pan, wheel to zoom, double-click to toggle 1x / fit.
 *   - Toolbar: zoom in / out, rotate CW / CCW, flip H / V, download, reset.
 *   - `downloadable={false}` hides the download button.
 *   - Loading state with a spinner; `progress` (0–100) shows a progress bar.
 *     For AI-generation scenarios: pass an empty `src` + `loading` to show
 *     a placeholder until the image is ready. With `progress` set, the
 *     placeholder shows determinate progress (ring / bar / text); without
 *     `progress` it falls back to an indeterminate spinner.
 *   - Error state with a fallback icon.
 *   - Close button (top-right) + click backdrop + Escape to close.
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { Spinner } from "./Spinner";
import {
  DismissRegular,
  ChevronLeftRegular,
  ChevronRightRegular,
  AddRegular,
  DismissCircleRegular,
  ArrowUndoRegular,
  ArrowRedoRegular,
  ArrowResetRegular,
} from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export type ImageLoadingType = "spinner" | "progress" | "circular" | "text" | "skeleton";

export interface ImageProps {
  /** Image source URL. */
  src: string;
  /** Alt text. */
  alt?: string;
  /** Thumbnail width (px or CSS). Default 200px. */
  width?: number | string;
  /** Thumbnail height (px or CSS). Default 200px. */
  height?: number | string;
  /** Group id — images with the same group can be cycled in preview. */
  group?: string;
  /** Show a download button in the preview toolbar. Default true. */
  downloadable?: boolean;
  /** Preview caption shown below the image. */
  caption?: ReactNode;
  /**
   * Loading progress 0–100. When set, a progress bar is shown.
   * Also drives the "circular" / "text" loading types.
   */
  progress?: number;
  /**
   * Loading indicator style while the image hasn't loaded.
   * - "spinner": indeterminate spinner (default)
   * - "progress": bottom progress bar (needs `progress`)
   * - "circular": circular progress ring with percentage (needs `progress`)
   * - "text": percentage text centered
   * - "skeleton": shimmering skeleton block
   */
  loading?: ImageLoadingType;
  /**
   * Placeholder content shown when `progress` is set and < 100 and the
   * image hasn't loaded yet — e.g. an AI-generation scene where the
   * image URL isn't ready. Falls back to the loading indicator.
   */
  placeholder?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

// ── Preview registry (groups) ─────────────────────────────────────────

interface GroupEntry {
  id: string;
  src: string;
  alt?: string;
  caption?: ReactNode;
  downloadable: boolean;
}

const groupRegistry = new Map<string, GroupEntry[]>();
const groupListeners = new Set<() => void>();

// Maps entry id → thumbnail element, so the preview can fly back to the
// exact thumbnail that opened it (handles duplicate srcs + scroll / layout shifts).
const thumbRegistry = new Map<string, HTMLDivElement>();

let entryIdSeq = 0;

function registerImage(group: string, entry: GroupEntry) {
  const list = groupRegistry.get(group) ?? [];
  list.push(entry);
  groupRegistry.set(group, list);
  groupListeners.forEach((fn) => fn());
}

function unregisterImage(group: string, id: string) {
  const list = groupRegistry.get(group);
  if (!list) return;
  const idx = list.findIndex((e) => e.id === id);
  if (idx >= 0) {
    list.splice(idx, 1);
    groupListeners.forEach((fn) => fn());
  }
}

function getGroup(group: string): GroupEntry[] {
  return groupRegistry.get(group) ?? [];
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  thumb: {
    display: "inline-block",
    position: "relative",
    overflow: "hidden",
    borderRadius: breeze.radius.md,
    cursor: "zoom-in",
    backgroundColor: breeze.color.surface2,
    transitionProperty: "box-shadow, transform",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": {
      boxShadow: breeze.shadow.md,
      transform: "scale(1.02)",
    },
  },
  thumbImg: {
    display: "block",
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
  overlay: {
    position: "fixed",
    inset: "0",
    zIndex: 2000,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.88)",
    // Explicit entrance animation: a state-driven transition never played
    // because the overlay mounted with its final background colour.
    animationName: {
      from: { backgroundColor: "rgba(0, 0, 0, 0)" },
      to: { backgroundColor: "rgba(0, 0, 0, 0.88)" },
    },
    animationDuration: "180ms",
    animationTimingFunction: breeze.ease.out,
  },
  overlayClosing: {
    // Fade the backdrop only, not the image. opacity would propagate to
    // children (including the fly-back image) and dim it; animating
    // backgroundColor keeps the image fully opaque during close.
    animationName: {
      from: { backgroundColor: "rgba(0, 0, 0, 0.88)" },
      to: { backgroundColor: "rgba(0, 0, 0, 0)" },
    },
    animationDuration: "200ms",
    animationFillMode: "forwards",
  },
  imgWrap: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "100%",
    overflow: "hidden",
    pointerEvents: "none",
    zIndex: 1,
  },
  // Mounted image is invisible until its start transform is set, so the
  // centred state is never painted before the fly-in begins.
  imgStarting: { opacity: 0 },
  img: {
    maxWidth: "90vw",
    maxHeight: "90vh",
    objectFit: "contain",
    userSelect: "none",
    pointerEvents: "auto",
    transitionProperty: "transform, opacity",
    transitionDuration: "250ms",
    transitionTimingFunction: breeze.ease.standard,
    cursor: "grab",
  },
  imgDragging: {
    cursor: "grabbing",
    transitionDuration: "0ms",
  },
  // Chrome controls (close / arrows / counter / caption / toolbar) fade in
  // shortly after the image lands and fade out while it flies back.
  chromeFade: {
    opacity: 0,
    transitionProperty: "opacity",
    transitionDuration: "180ms",
    transitionTimingFunction: breeze.ease.standard,
    // Play on mount instead of relying on a later class flip: the controls
    // stay hidden during the delay, then fade in while the image lands.
    animationName: {
      from: { opacity: "0" },
      to: { opacity: "1" },
    },
    animationDuration: "240ms",
    animationDelay: "120ms",
    animationTimingFunction: breeze.ease.out,
    animationFillMode: "backwards",
  },
  chromeShown: { opacity: 1 },
  closeBtn: {
    position: "absolute",
    top: "16px",
    right: "16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "40px",
    height: "40px",
    border: "none",
    borderRadius: breeze.radius.full,
    backgroundColor: "rgba(255,255,255,0.15)",
    color: "#fff",
    cursor: "pointer",
    fontSize: "20px",
    zIndex: 10,
    transitionProperty: "background-color, opacity",
    transitionDuration: breeze.duration.fast,
    ":hover": { backgroundColor: "rgba(255,255,255,0.3)" },
  },
  arrow: {
    position: "absolute",
    top: "50%",
    transform: "translateY(-50%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "48px",
    height: "48px",
    border: "none",
    borderRadius: breeze.radius.full,
    backgroundColor: "rgba(255,255,255,0.15)",
    color: "#fff",
    cursor: "pointer",
    fontSize: "24px",
    zIndex: 10,
    transitionProperty: "background-color, opacity",
    transitionDuration: breeze.duration.fast,
    ":hover": { backgroundColor: "rgba(255,255,255,0.3)" },
  },
  arrowLeft: { left: "16px" },
  arrowRight: { right: "16px" },
  toolbar: {
    position: "absolute",
    bottom: "24px",
    left: "50%",
    transform: "translateX(-50%)",
    display: "flex",
    alignItems: "center",
    gap: "4px",
    padding: "6px 8px",
    borderRadius: breeze.radius.full,
    backgroundColor: "rgba(0,0,0,0.6)",
    backdropFilter: "blur(8px)",
    zIndex: 10,
    transitionProperty: "opacity",
    transitionDuration: breeze.duration.fast,
  },
  // Fade the chrome out on close while the image stays opaque and flies back.
  chromeHidden: { opacity: "0" },
  toolBtn: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "36px",
    height: "36px",
    border: "none",
    borderRadius: breeze.radius.sm,
    backgroundColor: "transparent",
    color: "#fff",
    cursor: "pointer",
    fontSize: "18px",
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.fast,
    ":hover": { backgroundColor: "rgba(255,255,255,0.15)" },
  },
  toolDivider: {
    width: "1px",
    height: "20px",
    backgroundColor: "rgba(255,255,255,0.2)",
    margin: "0 4px",
  },
  caption: {
    position: "absolute",
    pointerEvents: "none",
    bottom: "76px",
    left: "50%",
    transform: "translateX(-50%)",
    color: "rgba(255,255,255,0.8)",
    fontSize: breeze.text.sm,
    maxWidth: "80vw",
    textAlign: "center",
    zIndex: 10,
  },
  counter: {
    position: "absolute",
    top: "20px",
    left: "50%",
    transform: "translateX(-50%)",
    color: "rgba(255,255,255,0.7)",
    fontSize: breeze.text.sm,
    zIndex: 10,
  },
  loadingWrap: {
    position: "absolute",
    inset: "0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: breeze.color.surface2,
  },
  spinner: {
    width: "28px",
    height: "28px",
    border: "2px solid rgba(255,255,255,0.2)",
    borderTopColor: breeze.color.brand,
    borderRadius: "50%",
    animationName: {
      to: { transform: "rotate(360deg)" },
    },
    animationDuration: "0.8s",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
  },
  // Circular progress ring (SVG-based, driven by stroke-dashoffset).
  circularWrap: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "8px",
  },
  circularText: {
    fontSize: breeze.text.sm,
    color: breeze.color.text2,
    fontVariantNumeric: "tabular-nums",
  },
  // Percentage text only.
  textProgress: {
    fontSize: breeze.text.lg,
    fontWeight: breeze.weight.semibold,
    color: breeze.color.text2,
    fontVariantNumeric: "tabular-nums",
  },
  // Shimmering skeleton.
  skeleton: {
    position: "absolute",
    inset: "0",
    backgroundColor: breeze.color.surface2,
    backgroundImage: `linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)`,
    backgroundSize: "200% 100%",
    animationName: {
      "0%": { backgroundPositionX: "200%" },
      "100%": { backgroundPositionX: "-200%" },
    },
    animationDuration: "1.5s",
    animationTimingFunction: breeze.ease.standard,
    animationIterationCount: "infinite",
  },
  // Custom placeholder slot.
  placeholderWrap: {
    position: "absolute",
    inset: "0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: breeze.color.surface2,
    color: breeze.color.text3,
    fontSize: breeze.text.sm,
  },
  progressBar: {
    position: "absolute",
    bottom: "0",
    left: "0",
    height: "3px",
    backgroundColor: breeze.color.brand,
    transitionProperty: "width",
    transitionDuration: "200ms",
  },
  errorWrap: {
    position: "absolute",
    inset: "0",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    color: breeze.color.text3,
    fontSize: breeze.text.sm,
  },
  previewErrorWrap: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "12px",
    color: "rgba(255,255,255,0.5)",
    fontSize: breeze.text.base,
    pointerEvents: "none",
  },
});

// ── Preview overlay (singleton) ───────────────────────────────────────

interface PreviewState {
  group: string;
  index: number;
  visible: boolean;
}

let previewState: PreviewState = { group: "", index: 0, visible: false };
const previewListeners = new Set<() => void>();

function setPreviewState(s: Partial<PreviewState>) {
  previewState = { ...previewState, ...s };
  previewListeners.forEach((fn) => fn());
}

function openPreview(group: string, id: string) {
  const list = getGroup(group);
  const idx = list.findIndex((e) => e.id === id);
  setPreviewState({ group, index: idx >= 0 ? idx : 0, visible: true });
}

function closePreview() {
  setPreviewState({ visible: false });
}

// ── Thumbnail component ───────────────────────────────────────────────

export function Image({
  src,
  alt = "",
  width = 200,
  height = 200,
  group,
  downloadable = true,
  caption,
  progress,
  loading = "spinner",
  placeholder,
  className,
  style,
}: ImageProps) {
  const styles = useStyles();
  // Track load state per URL. A boolean + reset effect races with the
  // browser's load event for cached images: onLoad wins, then the effect
  // resets it, leaving the spinner on screen forever.
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [errorSrc, setErrorSrc] = useState<string | null>(null);
  const loaded = !!src && loadedSrc === src;
  const error = !!src && errorSrc === src;
  const [, force] = useState(0);
  // Delay the spinner: a cached image is ready before the first paint, so
  // showing a spinner on the initial render only produces a one-frame flash.
  const [loadingVisible, setLoadingVisible] = useState(false);
  const thumbRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  // Stable unique id for this Image instance — used as the registry key
  // so duplicate srcs don't collide (fly-back lands on the right thumb).
  const idRef = useRef<string>("");
  if (!idRef.current) idRef.current = `img_${++entryIdSeq}`;
  // When no group is specified, use the instance id as the group so each
  // standalone image is its own group (no prev/next arrows).
  const resolvedGroup = group ?? idRef.current;

  // Register this image in its group.
  useEffect(() => {
    const entry: GroupEntry = { id: idRef.current, src, alt, caption, downloadable };
    registerImage(resolvedGroup, entry);
    const listener = () => force((n) => n + 1);
    groupListeners.add(listener);
    previewListeners.add(listener);
    return () => {
      unregisterImage(resolvedGroup, idRef.current);
      groupListeners.delete(listener);
      previewListeners.delete(listener);
    };
  }, [src, alt, caption, downloadable, resolvedGroup]);

  // Register the thumbnail element so the preview can fly back to it on close.
  useEffect(() => {
    const el = thumbRef.current;
    if (el) thumbRegistry.set(idRef.current, el);
    return () => {
      thumbRegistry.delete(idRef.current);
    };
  }, []);

  // A cached <img> is already complete when React commits it. Detect that
  // before paint so the spinner is never shown for an image that is ready.
  useLayoutEffect(() => {
    if (!src) return;
    const img = imgRef.current;
    if (!img || !img.complete) return;
    if (img.naturalWidth > 0) setLoadedSrc(src);
    else setErrorSrc(src);
  }, [src]);

  const handleClick = () => openPreview(resolvedGroup, idRef.current);
  // Hide the source thumbnail while its preview is open. The flying image
  // starts exactly on top of it, so leaving it visible shows a duplicate.
  const isPreviewSource = previewState.visible
    && previewState.group === resolvedGroup
    && getGroup(resolvedGroup)[previewState.index]?.id === idRef.current;

  // Whether we're in the "generating" phase: the image URL isn't ready
  // yet. Triggered by either:
  //   - progress set and < 100 (determinate generation), or
  //   - src empty (indeterminate generation — no URL yet, no progress)
  // In both cases the <img> stays hidden and the placeholder / loading
  // indicator is shown.
  const generating = (!src || (progress !== undefined && progress < 100)) && !loaded;
  const showLoading = !loaded && !error && !generating && !!src && loadingVisible;

  useEffect(() => {
    if (loaded || error || generating || !src) {
      setLoadingVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setLoadingVisible(true), 100);
    return () => window.clearTimeout(timer);
  }, [src, loaded, error, generating]);

  // Circular progress ring (SVG).
  const R = 26;
  const CIRC = 2 * Math.PI * R;
  const pct = progress ?? 0;
  const dashOffset = CIRC * (1 - Math.max(0, Math.min(100, pct)) / 100);

  return (
    <div
      ref={thumbRef}
      className={[styles.thumb, className].filter(Boolean).join(" ")}
      style={{ width, height, ...style }}
      onClick={generating ? undefined : handleClick}
    >
      {/* Generating / placeholder state (AI image not ready yet) */}
      {generating && (
        <div className={styles.loadingWrap}>
          {placeholder ? (
            <div className={styles.placeholderWrap}>{placeholder}</div>
          ) : loading === "circular" && progress !== undefined ? (
            <div className={styles.circularWrap}>
              <svg width="64" height="64" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r={R} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="4" />
                <circle
                  cx="32" cy="32" r={R} fill="none"
                  stroke={breeze.color.brand} strokeWidth="4" strokeLinecap="round"
                  strokeDasharray={CIRC} strokeDashoffset={dashOffset}
                  transform="rotate(-90 32 32)"
                  style={{ transitionProperty: "stroke-dashoffset", transitionDuration: "200ms" }}
                />
              </svg>
              <span className={styles.circularText}>{Math.round(pct)}%</span>
            </div>
          ) : loading === "text" && progress !== undefined ? (
            <span className={styles.textProgress}>{Math.round(pct)}%</span>
          ) : loading === "skeleton" ? (
            <div className={styles.skeleton} />
          ) : loading === "progress" && progress !== undefined ? (
            <div style={{ width: "60%" }}>
              <div style={{ height: "4px", borderRadius: "2px", backgroundColor: "rgba(255,255,255,0.15)", overflow: "hidden" }}>
                <div style={{ width: `${pct}%`, height: "100%", backgroundColor: breeze.color.brand, transitionProperty: "width", transitionDuration: "200ms" }} />
              </div>
              <div style={{ textAlign: "center", marginTop: "8px", fontSize: breeze.text.xs, color: breeze.color.text3 }}>{Math.round(pct)}%</div>
            </div>
          ) : (
            /* Indeterminate: no progress, just spin. */
            <Spinner size="medium" color={breeze.color.brand} />
          )}
        </div>
      )}
      {/* Normal loading state (image URL is ready, just fetching) */}
      {showLoading && (
        <div className={styles.loadingWrap}>
          {loading === "skeleton" ? (
            <div className={styles.skeleton} />
          ) : (
            <Spinner size="medium" color={breeze.color.brand} />
          )}
        </div>
      )}
      {error && (
        <div className={styles.errorWrap}>
          <DismissCircleRegular fontSize={28} />
          <span>Failed to load</span>
        </div>
      )}
      <img
        ref={imgRef}
        key={src || "empty"}
        src={src || undefined}
        alt={alt}
        className={styles.thumbImg}
        style={{ opacity: loaded && !generating && !isPreviewSource ? 1 : 0 }}
        onLoad={() => setLoadedSrc(src)}
        onError={() => { if (src) setErrorSrc(src); }}
        draggable={false}
      />
      {/* Bottom progress bar (shown in both generating + loading states
          when loading type isn't explicitly another variant) */}
      {progress !== undefined && progress < 100 && !generating && loading !== "circular" && loading !== "text" && loading !== "skeleton" && (
        <div className={styles.progressBar} style={{ width: `${progress}%` }} />
      )}
    </div>
  );
}

// ── Preview overlay component ─────────────────────────────────────────

function PreviewOverlay() {
  const styles = useStyles();
  const [, force] = useState(0);
  const [transform, setTransform] = useState({
    scale: 1,
    x: 0,
    y: 0,
    rotate: 0,
    flipH: false,
    flipV: false,
  });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const [switching, setSwitching] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [closing, setClosing] = useState(false);
  const [flyBack, setFlyBack] = useState<string | null>(null);
  // Entrance: the image starts at the thumbnail's position/size and
  // animates to center. Set on open, cleared next frame so the CSS
  // transition on .img plays the fly-in.
  const [flyIn, setFlyIn] = useState<string | null>(null);
  // Sentinel: mounted, start transform not measured yet -> render invisibly.
  const STARTING = "__start";
  const flyInTimer = useRef<number | undefined>(undefined);
  const chromeTimer = useRef<number | undefined>(undefined);
  // Chrome fades in once the image has landed (flyIn cleared + one beat).
  const [chromeVisible, setChromeVisible] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);
  const imgRef = useRef<HTMLImageElement>(null);

  // Clean up close timer on unmount.
  useEffect(() => {
    return () => {
      if (closeTimer.current !== undefined) window.clearTimeout(closeTimer.current);
      if (chromeTimer.current !== undefined) window.clearTimeout(chromeTimer.current);
    };
  }, []);

  useEffect(() => {
    const listener = () => force((n) => n + 1);
    previewListeners.add(listener);
    return () => { previewListeners.delete(listener); };
  }, []);

  // Reset transform + error state before paint, so the entrance effect
  // never measures the previous image's zoom/pan rect. `visible` is part of
  // the deps so reopening the *same* image also starts from a clean 1x state
  // instead of inheriting the last session's zoom / pan / rotation. Closing
  // also resets, and that is safe: it runs after the fly-back has landed.
  useLayoutEffect(() => {
    setTransform({ scale: 1, x: 0, y: 0, rotate: 0, flipH: false, flipV: false });
    setImgError(false);
  }, [previewState.visible, previewState.group, previewState.index]);

  // Hide the chrome whenever the image starts flying in, and show it once the
  // 250ms fly-in transition has finished (flyIn back to null).
  useEffect(() => {
    if (flyIn) {
      setChromeVisible(false);
      if (chromeTimer.current !== undefined) window.clearTimeout(chromeTimer.current);
      return;
    }
    if (!previewState.visible) return;
    chromeTimer.current = window.setTimeout(() => setChromeVisible(true), 60);
    return () => {
      if (chromeTimer.current !== undefined) window.clearTimeout(chromeTimer.current);
    };
  }, [flyIn, previewState.visible, previewState.group, previewState.index]);

  const list = getGroup(previewState.group);
  const current = list[previewState.index];
  const hasPrev = previewState.index > 0;
  const hasNext = previewState.index < list.length - 1;

  // Entrance fly-in: the preview image starts on the thumbnail and animates
  // to its centred size. The transition needs the start state to be painted
  // first, so the first frame renders the image hidden (opacity 0) at the
  // thumbnail box, and a double rAF later clears the transform to fly center.
  // Any frame that already shows the centred state would flash, so nothing
  // is shown until the start transform is known.
  useEffect(() => {
    if (!previewState.visible) return;
    const thumbRect = () => {
      const entry = current ? thumbRegistry.get(current.id) : undefined;
      const r = entry?.getBoundingClientRect();
      return r && r.width > 0 && r.height > 0 ? r : null;
    };
    const thumb = thumbRect();
    const overlay = overlayRef.current;
    if (!overlay) return;
    const or = overlay.getBoundingClientRect();
    // The image is centred by flexbox, so its *untransformed* layout centre
    // is the overlay centre. Using the rendered rect here would fold any
    // zoom/pan into the start frame and shift the flight.
    const ocx = or.left + or.width / 2;
    const ocy = or.top + or.height / 2;

    // Scale the layout box (not naturalWidth, which ignores max-width) so
    // the preview starts exactly covering the cropped thumbnail.
    const fromThumb = (bw: number, bh: number) => {
      const t = thumbRect();
      if (!t || !bw || !bh) return null;
      const k = Math.max(t.width / bw, t.height / bh);
      return `translate(${t.left + t.width / 2 - ocx}px, ${t.top + t.height / 2 - ocy}px) scale(${k})`;
    };

    // Hide the image immediately; it only appears once a start transform is
    // known, so the centred state can never be the first painted frame.
    setFlyIn(STARTING);

    const start = () => {
      const img = imgRef.current;
      if (!img) {
        flyInTimer.current = window.setTimeout(start, 16);
        return;
      }
      const nw = img.naturalWidth;
      const nh = img.naturalHeight;
      if (!nw || !nh) {
        // Undecoded: stay hidden rather than risk a flash; retry.
        flyInTimer.current = window.setTimeout(start, 30);
        return;
      }
      const t = fromThumb(
        img.offsetWidth || img.naturalWidth,
        img.offsetHeight || img.naturalHeight,
      );
      if (!t) {
        // No thumbnail to fly from: just reveal in place.
        setFlyIn(null);
        return;
      }
      // A React state change plus double rAF never guarantees the start
      // transform is painted — it was being skipped entirely. Drive the
      // flight with WAAPI: the animation owns the transform from its first
      // frame, while React renders the final centred state underneath.
      // CSS transitions sit above animations in the cascade; the .img
      // transition would otherwise keep interpolating identity -> identity
      // and mask the flight entirely.
      img.style.transition = "none";
      const flight = img.animate(
        [{ transform: t }, { transform: "none" }],
        { duration: 250, easing: "cubic-bezier(0.33, 0, 0.67, 1)" },
      );
      flight.onfinish = () => { img.style.transition = ""; };
      flight.oncancel = () => { img.style.transition = ""; };
      setFlyIn(null);
    };
    start();

    return () => {
      if (flyInTimer.current !== undefined) window.clearTimeout(flyInTimer.current);
    };
  }, [previewState.visible, previewState.group, previewState.index]);

  const goPrev = useCallback(() => {
    if (!hasPrev || switching) return;
    setSwitching(true);
    window.setTimeout(() => {
      setPreviewState({ index: previewState.index - 1 });
      setSwitching(false);
    }, 200);
  }, [hasPrev, switching, previewState.index]);

  const goNext = useCallback(() => {
    if (!hasNext || switching) return;
    setSwitching(true);
    window.setTimeout(() => {
      setPreviewState({ index: previewState.index + 1 });
      setSwitching(false);
    }, 200);
  }, [hasNext, switching, previewState.index]);

  // Fly back to the thumbnail position, then unmount.
  const requestClose = useCallback(() => {
    if (closing) return;
    const img = imgRef.current;
    const thumbEl = current ? thumbRegistry.get(current.id) : undefined;
    const thumb = thumbEl?.getBoundingClientRect();
    if (img && thumb && thumb.width > 0 && thumb.height > 0) {
      const big = img.getBoundingClientRect();
      // Scale must be relative to the image's CSS layout box, not natural
      // pixels or the zoomed rect. naturalWidth here would shrink a 384px
      // preview to 200/800 * 384 = 96px instead of the thumbnail's 200px.
      const bw = img.offsetWidth || img.naturalWidth || big.width;
      const bh = img.offsetHeight || img.naturalHeight || big.height;
      // big is the transformed rect. Its centre is layout centre + pan, so
      // subtract the pan; otherwise the flight lands short by exactly x/y.
      const ocx = big.left + big.width / 2 - transform.x;
      const ocy = big.top + big.height / 2 - transform.y;
      const dx = (thumb.left + thumb.width / 2) - ocx;
      const dy = (thumb.top + thumb.height / 2) - ocy;
      const sx = thumb.width / bw;
      const sy = thumb.height / bh;
      setFlyBack(`translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`);
    }
    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      closePreview();
      setClosing(false);
      setFlyBack(null);
    }, 260);
  }, [closing, current, transform.x, transform.y]);

  // Keep latest requestClose in a ref so the keyboard effect doesn't re-bind.
  const requestCloseRef = useRef(requestClose);
  useEffect(() => {
    requestCloseRef.current = requestClose;
  }, [requestClose]);

  // Keyboard navigation.
  useEffect(() => {
    if (!previewState.visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestCloseRef.current();
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goPrev, goNext]);

  // Wheel zoom anchored at the cursor position, plus block page scroll.
  // Done as a single non-passive native listener on the overlay (React's
  // onWheel is passive and can't preventDefault; a separate overlay-level
  // listener would also eat the event before it reaches the img).
  const overlayRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!previewState.visible) return;
    const el = overlayRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setTransform((t) => {
        const delta = e.deltaY > 0 ? -0.15 : 0.15;
        const newScale = Math.max(0.2, Math.min(8, t.scale * (1 + delta)));
        if (newScale === t.scale) return t;
        // The image is centered in the overlay by flexbox, so its
        // untransformed center = overlay center. The rendered center is
        //   overlayCenter + translate (in screen px, before scale).
        // We keep the point under the cursor fixed: the offset from the
        // rendered image center to the cursor scales with the zoom ratio,
        // and we adjust translate so that offset is preserved.
        const r = el.getBoundingClientRect();
        const ocx = r.left + r.width / 2;
        const ocy = r.top + r.height / 2;
        // rendered image center (screen px)
        const ccx = ocx + t.x;
        const ccy = ocy + t.y;
        // cursor relative to rendered image center (screen px)
        const dx = e.clientX - ccx;
        const dy = e.clientY - ccy;
        // after scale change, that offset should become dx * ratio
        const ratio = newScale / t.scale;
        // new rendered center = cursor - dx * ratio
        const ncx = e.clientX - dx * ratio;
        const ncy = e.clientY - dy * ratio;
        // new translate = new rendered center - overlay center
        return { ...t, scale: newScale, x: ncx - ocx, y: ncy - ocy };
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [previewState.visible]);

  // Drag to pan.
  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (e.button !== 0) return;
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, tx: transform.x, ty: transform.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }, [transform.x, transform.y]);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    setTransform((t) => ({ ...t, x: dragStart.current.tx + dx, y: dragStart.current.ty + dy }));
  }, [dragging]);

  const onPointerUp = useCallback(() => {
    setDragging(false);
  }, []);

  // Double-click toggle zoom.
  const onDoubleClick = useCallback(() => {
    setTransform((t) => ({ ...t, scale: t.scale > 1 ? 1 : 2, x: 0, y: 0 }));
  }, []);

  // Toolbar actions.
  const zoomIn = () => setTransform((t) => ({ ...t, scale: Math.min(8, t.scale + 0.25) }));
  const zoomOut = () => setTransform((t) => ({ ...t, scale: Math.max(0.2, t.scale - 0.25) }));
  const rotateCW = () => setTransform((t) => ({ ...t, rotate: (t.rotate + 90) % 360 }));
  const rotateCCW = () => setTransform((t) => ({ ...t, rotate: (t.rotate - 90 + 360) % 360 }));
  const flipH = () => setTransform((t) => ({ ...t, flipH: !t.flipH }));
  const flipV = () => setTransform((t) => ({ ...t, flipV: !t.flipV }));
  const reset = () => setTransform({ scale: 1, x: 0, y: 0, rotate: 0, flipH: false, flipV: false });

  const download = () => {
    if (!current) return;
    const a = document.createElement("a");
    a.href = current.src;
    a.download = current.src.split("/").pop() ?? "image";
    a.click();
  };

  // Chrome fades in/out through inline styles. Class-based opacity loses to
  // the arrows' disabled-opacity inline style, so keep both in one place.
  const chromeStyle = (dimmed = false): CSSProperties => ({
    opacity: chromeVisible && !closing ? (dimmed ? 0.3 : 1) : 0,
    transition: `opacity 180ms ${breeze.ease.standard}`,
  });

  if (!previewState.visible || !current) return null;

  const imgTransform = `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale}) rotate(${transform.rotate}deg) scaleX(${transform.flipH ? -1 : 1}) scaleY(${transform.flipV ? -1 : 1})`;

  return createPortal(
    <div
      ref={overlayRef}
      className={[styles.overlay, closing ? styles.overlayClosing : ""].join(" ")}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <button
        className={[styles.closeBtn, styles.chromeFade, chromeVisible && !closing ? styles.chromeShown : styles.chromeHidden].join(" ")}
        onClick={(e) => {
          e.stopPropagation();
          requestClose();
        }}
        aria-label="Close"
        style={chromeStyle()}
      >
        <DismissRegular />
      </button>

      {list.length > 1 && (
        <>
          <div className={[styles.counter, styles.chromeFade, chromeVisible && !closing ? styles.chromeShown : styles.chromeHidden].join(" ")} style={chromeStyle()}>{previewState.index + 1} / {list.length}</div>
          <button
            className={[styles.arrow, styles.arrowLeft, styles.chromeFade, chromeVisible && !closing ? styles.chromeShown : styles.chromeHidden].join(" ")}
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            disabled={!hasPrev}
            style={{ ...chromeStyle(!hasPrev), cursor: hasPrev ? "pointer" : "not-allowed" }}
            aria-label="Previous"
          >
            <ChevronLeftRegular />
          </button>
          <button
            className={[styles.arrow, styles.arrowRight, styles.chromeFade, chromeVisible && !closing ? styles.chromeShown : styles.chromeHidden].join(" ")}
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            disabled={!hasNext}
            style={{ ...chromeStyle(!hasNext), cursor: hasNext ? "pointer" : "not-allowed" }}
            aria-label="Next"
          >
            <ChevronRightRegular />
          </button>
        </>
      )}

      <div className={styles.imgWrap}>
        {imgError ? (
          <div className={styles.previewErrorWrap}>
            <DismissCircleRegular fontSize={48} />
            <span>Failed to load image</span>
          </div>
        ) : (
          <img
            ref={imgRef}
            src={current.src}
            alt={current.alt}
            className={[styles.img, flyIn === STARTING && styles.imgStarting, dragging && !flyBack && flyIn === null ? styles.imgDragging : ""].filter(Boolean).join(" ")}
            style={{
              transform: flyBack ?? flyIn ?? imgTransform,
              opacity: switching ? 0 : 1,
              // While flying in, the image overlaps the (cropped) thumbnail:
              // let it sit above the overlay's other layers.
              zIndex: flyIn ? 2 : undefined,
            }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onDoubleClick={onDoubleClick}
            onError={() => setImgError(true)}
            draggable={false}
          />
        )}
      </div>

      {current.caption && (
        <div className={[styles.caption, styles.chromeFade, chromeVisible && !closing ? styles.chromeShown : styles.chromeHidden].join(" ")} style={chromeStyle()}>{current.caption}</div>
      )}

      <div className={[styles.toolbar, styles.chromeFade, chromeVisible && !closing ? styles.chromeShown : styles.chromeHidden].join(" ")} style={chromeStyle()} onClick={(e) => e.stopPropagation()}>
        <button className={styles.toolBtn} onClick={zoomOut} aria-label="Zoom out">
          <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M3 9.5h14a.5.5 0 0 1 0 1H3a.5.5 0 0 1 0-1" />
          </svg>
        </button>
        <button className={styles.toolBtn} onClick={zoomIn} aria-label="Zoom in">
          <AddRegular fontSize={16} />
        </button>
        <div className={styles.toolDivider} />
        <button className={styles.toolBtn} onClick={rotateCCW} aria-label="Rotate counterclockwise">
          <ArrowUndoRegular />
        </button>
        <button className={styles.toolBtn} onClick={rotateCW} aria-label="Rotate clockwise">
          <ArrowRedoRegular />
        </button>
        <div className={styles.toolDivider} />
        <button className={styles.toolBtn} onClick={flipH} aria-label="Flip horizontal">
          <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M9.5 2v16h1V2h-1z" />
            <path d="M8 7L3.5 10 8 13V7z" />
            <path d="M12 7l4.5 3L12 13V7z" />
          </svg>
        </button>
        <button className={styles.toolBtn} onClick={flipV} aria-label="Flip vertical">
          <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M2 9.5h16v1H2v-1z" />
            <path d="M7 8L10 3.5 13 8H7z" />
            <path d="M7 12l3 4.5 3-4.5H7z" />
          </svg>
        </button>
        <div className={styles.toolDivider} />
        <button className={styles.toolBtn} onClick={reset} aria-label="Reset">
          <ArrowResetRegular />
        </button>
        {current.downloadable && (
          <>
            <div className={styles.toolDivider} />
            <button className={styles.toolBtn} onClick={download} aria-label="Download">
              <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d="M9.5 3v8.8L6.1 8.4a.5.5 0 0 0-.7.7l4.3 4.3a.5.5 0 0 0 .7 0l4.3-4.3a.5.5 0 0 0-.7-.7l-3.4 3.4V3a.5.5 0 0 0-1 0z" />
                <path d="M4 15.5a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5z" />
              </svg>
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

// Mount the preview overlay once at module level.
let overlayMounted = false;
function ensureOverlay() {
  if (overlayMounted || typeof document === "undefined") return;
  overlayMounted = true;
  const container = document.createElement("div");
  document.body.appendChild(container);
  // We can't use ReactDOM here; instead the overlay self-mounts via portal
  // when any Image is rendered. The container is a placeholder.
}

export { PreviewOverlay };
