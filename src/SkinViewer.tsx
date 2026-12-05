/**
 * BreezeSkinViewer — interactive preview for block-style character skins.
 *
 * Draws a textured 3D character on a canvas with a built-in software
 * renderer (Canvas 2D only, no 3D library). Features:
 *
 *   - 64×64 textures, legacy 64×32 textures (left limbs mirrored) and HD
 *     128×128 textures (UVs normalized to the 64-pixel atlas).
 *   - Two body models: classic (4px arms) and slim (3px arms).
 *   - Optional second layer (hat / jacket / sleeves / trousers overlays),
 *     with transparent pixels left untouched.
 *   - Pose previews: none, idle, walk, run, wave, jump, sneak.
 *   - Drag to orbit, wheel to zoom; `interactive={false}` locks the view.
 *   - `autoRotate` is OFF by default — the model stays where you put it.
 *
 * Usage:
 *   <SkinViewer src="/skins/steve.png" pose="walk" />
 *
 *   <SkinViewer
 *     image={loadedImage}
 *     model="slim"
 *     showOverlay={false}
 *     pose="wave"
 *     scale={8}
 *     initialYaw={-0.6}
 *   />
 */

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { drawSkin, type SkinModel, type SkinPose } from "./skinRenderer";

export type { SkinModel, SkinPose };

const useStyles = makeStyles({
  root: {
    position: "relative",
    display: "inline-block",
    overflow: "hidden",
    borderRadius: breeze.radius.md,
    backgroundColor: breeze.color.surface2,
    lineHeight: 0,
  },
  canvas: {
    display: "block",
    width: "100%",
    height: "100%",
    touchAction: "none",
    cursor: "grab",
  },
  canvasDragging: {
    cursor: "grabbing",
  },
  canvasLocked: {
    cursor: "default",
  },
  status: {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "16px",
    textAlign: "center",
    fontSize: breeze.text.sm,
    color: breeze.color.text3,
    lineHeight: 1.5,
  },
});

export interface SkinViewerProps {
  /** Skin texture URL. Ignored when `image` is supplied. */
  src?: string;
  /** CORS mode for `src`. Leave unset for hosts without CORS headers — the
   * viewer never reads pixels back, so a tainted canvas is fine. */
  crossOrigin?: "anonymous" | "use-credentials";
  /** An already loaded image/canvas. */
  image?: CanvasImageSource;
  /** Arm width and slim UV layout. Defaults to "classic". */
  model?: SkinModel;
  /** Pose to preview. Defaults to "idle". */
  pose?: SkinPose;
  /** Pixels per texture pixel. Defaults to 8. */
  scale?: number;
  /** Canvas CSS width. Defaults to 320. */
  width?: number;
  /** Canvas CSS height. Defaults to 420. */
  height?: number;
  /** Draw the second texture layer. Defaults to true. */
  showOverlay?: boolean;
  /** Orbit automatically. Defaults to false. */
  autoRotate?: boolean;
  /** Radians per second while auto-rotating. Defaults to 0.6. */
  autoRotateSpeed?: number;
  /** Starting horizontal angle in radians. Defaults to -0.5. */
  initialYaw?: number;
  /** Starting vertical angle in radians. Defaults to 0.12. */
  initialPitch?: number;
  /** Allow drag-to-orbit and wheel-to-zoom. Defaults to true. */
  interactive?: boolean;
  /** Fired once the texture is decoded, with its dimensions and whether
   *  it uses the old 64×32 layout. */
  onLoad?: (meta: { width: number; height: number; legacy: boolean }) => void;
  /** Fired when the texture URL fails to load. */
  onError?: (error: Event | string) => void;
  className?: string;
  style?: CSSProperties;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function SkinViewer({
  src,
  crossOrigin,
  image,
  model = "classic",
  pose = "idle",
  scale = 8,
  width = 320,
  height = 420,
  showOverlay = true,
  autoRotate = false,
  autoRotateSpeed = 0.6,
  initialYaw = -0.5,
  initialPitch = 0.12,
  interactive = true,
  onLoad,
  onError,
  className,
  style,
}: SkinViewerProps) {
  const styles = useStyles();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<CanvasImageSource | null>(null);
  const yawRef = useRef(initialYaw);
  const pitchRef = useRef(initialPitch);
  const zoomRef = useRef(scale);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  // Texture geometry is read once at load time and kept in a ref so the
  // animation loop can use it without being torn down and rebuilt.
  const textureRef = useRef({ legacy: false, textureScale: 1 });
  const callbacksRef = useRef({ onLoad, onError });
  callbacksRef.current = { onLoad, onError };
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">(
    src || image ? "loading" : "idle",
  );

  // Latest props for the animation loop, so changing a prop does not
  // restart the rAF loop or drop the user's current orbit angle.
  const propsRef = useRef({
    model, pose, showOverlay, autoRotate, autoRotateSpeed, interactive,
  });
  propsRef.current = {
    model, pose, showOverlay, autoRotate, autoRotateSpeed, interactive,
  };

  useEffect(() => {
    yawRef.current = initialYaw;
    pitchRef.current = initialPitch;
  }, [initialYaw, initialPitch]);

  useEffect(() => {
    zoomRef.current = scale;
  }, [scale]);

  useEffect(() => {
    const describe = (w: number, h: number) => {
      const legacy = h * 2 === w;
      textureRef.current = { legacy, textureScale: w > 0 ? w / 64 : 1 };
      callbacksRef.current.onLoad?.({ width: w, height: h, legacy });
    };

    if (image) {
      imgRef.current = image;
      const w =
        "naturalWidth" in image
          ? (image as HTMLImageElement).naturalWidth
          : (image as HTMLCanvasElement).width;
      const h =
        "naturalHeight" in image
          ? (image as HTMLImageElement).naturalHeight
          : (image as HTMLCanvasElement).height;
      describe(w || 64, h || 64);
      setStatus("ready");
      return;
    }
    if (!src) {
      imgRef.current = null;
      setStatus("idle");
      return;
    }
    let alive = true;
    setStatus("loading");
    const img = new Image();
    if (crossOrigin) img.crossOrigin = crossOrigin;
    img.onload = () => {
      if (!alive) return;
      imgRef.current = img;
      describe(img.naturalWidth || 64, img.naturalHeight || 64);
      setStatus("ready");
    };
    img.onerror = (e) => {
      if (!alive) return;
      imgRef.current = null;
      setStatus("error");
      callbacksRef.current.onError?.(e);
    };
    img.src = src;
    return () => {
      alive = false;
      img.onload = null;
      img.onerror = null;
      // Drop the decoded bitmap when the URL changes or the viewer unmounts.
      img.src = "";
    };
  }, [src, crossOrigin, image]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    let raf = 0;
    let visible = !document.hidden;
    let last = performance.now();
    const tick = (now: number) => {
      raf = 0;
      // Stop scheduling entirely while the tab is hidden; the visibility
      // listener restarts the loop when it comes back.
      if (!visible) return;
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const p = propsRef.current;
      if (p.autoRotate && !dragRef.current) {
        yawRef.current += p.autoRotateSpeed * dt;
      }
      const img = imgRef.current;
      if (img) {
        try {
          const t = textureRef.current;
          drawSkin(ctx, img, {
            model: p.model,
            pose: p.pose,
            time: now / 1000,
            yaw: yawRef.current,
            pitch: pitchRef.current,
            scale: zoomRef.current,
            width,
            height,
            showOverlay: p.showOverlay,
            legacy: t.legacy,
            textureScale: t.textureScale,
            dpr,
          });
        } catch {
          // Cross-origin textures without CORS headers throw on drawImage.
          // Leave the last frame in place instead of killing the loop.
        }
      }
      raf = requestAnimationFrame(tick);
    };
    const onVisibility = () => {
      visible = !document.hidden;
      last = performance.now();
      if (visible && !raf) raf = requestAnimationFrame(tick);
    };
    document.addEventListener("visibilitychange", onVisibility);
    raf = requestAnimationFrame(tick);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(raf);
    };
  }, [width, height]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!interactive) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY };
    setDragging(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    dragRef.current = { x: e.clientX, y: e.clientY };
    yawRef.current += dx * 0.012;
    pitchRef.current = clamp(pitchRef.current + dy * 0.008, -1.05, 1.05);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    setDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!interactive) return;
    e.preventDefault();
    zoomRef.current = clamp(
      zoomRef.current * (1 - e.deltaY * 0.001),
      2,
      24,
    );
  };

  return (
    <div
      className={`${styles.root} ${className ?? ""}`}
      style={{ width, height, ...style }}
    >
      <canvas
        ref={canvasRef}
        className={`${styles.canvas} ${
          !interactive ? styles.canvasLocked : dragging ? styles.canvasDragging : ""
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        role="img"
        aria-label="Character skin preview"
      />
      {status !== "ready" && (
        <div className={styles.status} aria-live="polite">
          {status === "error"
            ? "The skin texture could not be loaded."
            : status === "loading"
              ? "Loading skin…"
              : "Provide a skin texture with `src` or `image`."}
        </div>
      )}
    </div>
  );
}
