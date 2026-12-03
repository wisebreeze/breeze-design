/**
 * BreezeWatermark — tiled, rotatable watermark overlay.
 *
 * Renders an absolutely-positioned, pointer-events-none layer over its
 * children (or over the nearest positioned ancestor when `fullscreen`).
 * The mark is drawn once into an offscreen <canvas> and tiled by the
 * browser via background-image: repeat, so it scales to any container
 * size with no per-frame JS work.
 *
 * Content: text (string) or image (url). For text you can set font
 * family/size/weight/color; for image you can set width/height/opacity.
 *
 * Geometry:
 *   - rotate   : degrees, applied around each tile center
 *   - gap      : [gapX, gapY] spacing between tiles (px)
 *   - offset   : [offsetLeft, offsetTop] translation of the whole grid (px)
 *   - zIndex   : stack order of the overlay layer
 *
 * The overlay is always below the children when `zIndex` is left at the
 * default (0); pass a positive value to raise it above. `inherit` lets
 * the children receive pointer events while the watermark sits on top.
 *
 * Implementation: we use canvas (not an inline SVG data URI) to generate
 * the tile image — same approach as Ant Design. Canvas gives accurate
 * text metrics, reliable cross-browser rendering, and a clean PNG data
 * URL. The background properties are set as individual longhand CSS
 * properties (NOT the `background` shorthand) so they don't clobber each
 * other when merged with Griffel's static styles.
 */

import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";

// ── Types ─────────────────────────────────────────────────────────────

export interface WatermarkProps {
  /** Content to watermark. When omitted the layer covers the nearest
   *  positioned ancestor (position: relative/absolute/fixed/sticky). */
  children?: ReactNode;
  /** Text content. Takes precedence over `image`. */
  content?: string;
  /** Image URL. Ignored when `content` is set. */
  image?: string;
  /** Font family for text. Default system sans-serif. */
  fontFamily?: string;
  /** Font size in px for text. Default 16. */
  fontSize?: number;
  /** Font weight for text. Default "normal". */
  fontWeight?: CSSProperties["fontWeight"];
  /** Text color. Accepts any CSS color; alpha recommended. Default "rgba(0,0,0,0.12)". */
  fontColor?: string;
  /** Text alignment within its tile: "left" | "center" | "right". Default "center". */
  textAlign?: "left" | "center" | "right";
  /** Image width in px. Default 100. */
  imageWidth?: number;
  /** Image height in px. Default 100. */
  imageHeight?: number;
  /** Image opacity 0–1. Default 1. */
  imageOpacity?: number;
  /** Rotation in degrees, applied around each tile center. Default -22. */
  rotate?: number;
  /** Tile spacing [gapX, gapY] in px. Default [100, 100]. */
  gap?: [number, number];
  /** Grid translation [offsetLeft, offsetTop] in px. Default [0, 0]. */
  offset?: [number, number];
  /** z-index of the overlay layer. Default 0 (below children). */
  zIndex?: number;
  /** When true the overlay sits on top of the children but still passes
   *  through pointer events. Default false (overlay below children). */
  inherit?: boolean;
  /** Extra class on the wrapper. */
  className?: string;
  /** Extra style on the wrapper. */
  style?: CSSProperties;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  wrapper: {
    position: "relative",
  },
  layer: {
    position: "absolute",
    inset: "0",
    pointerEvents: "none",
    backgroundRepeat: "repeat",
  },
});

// ── Canvas tile generation ────────────────────────────────────────────

/**
 * Draw a single watermark tile onto an offscreen canvas and return a
 * PNG data URL plus the tile's CSS dimensions. The browser repeats this
 * image to fill the overlay.
 *
 * We render at 2x device pixel ratio for crisp text on HiDPI screens.
 */
function drawTile(opts: {
  content: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: CSSProperties["fontWeight"];
  fontColor: string;
  textAlign: "left" | "center" | "right";
  rotate: number;
  gapX: number;
  gapY: number;
}): { url: string; width: number; height: number } | null {
  const {
    content, fontFamily, fontSize, fontWeight, fontColor, textAlign,
    rotate, gapX, gapY,
  } = opts;

  if (typeof document === "undefined") return null;

  // ── Measure text ──
  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");
  if (!mctx) return null;
  const font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  mctx.font = font;
  const metrics = mctx.measureText(content);
  // Advance width + padding so glyphs with descenders aren't clipped.
  const contentW = Math.ceil(metrics.width) + 4;
  const contentH = Math.ceil(fontSize * 1.4);

  // Tile = content box + gap on each side.
  const tileW = contentW + gapX;
  const tileH = contentH + gapY;

  // ── Draw at 2x for HiDPI ──
  const dpr = 2;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(tileW * dpr));
  canvas.height = Math.max(1, Math.round(tileH * dpr));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(dpr, dpr);

  // Move origin to tile center, rotate, then draw content centered.
  const cx = tileW / 2;
  const cy = tileH / 2;
  ctx.translate(cx, cy);
  ctx.rotate((rotate * Math.PI) / 180);

  ctx.font = font;
  ctx.fillStyle = fontColor;
  ctx.textBaseline = "middle";
  let anchorX: number;
  if (textAlign === "left") {
    ctx.textAlign = "left";
    anchorX = -contentW / 2;
  } else if (textAlign === "right") {
    ctx.textAlign = "right";
    anchorX = contentW / 2;
  } else {
    ctx.textAlign = "center";
    anchorX = 0;
  }
  ctx.fillText(content, anchorX, 0);

  return { url: canvas.toDataURL("image/png"), width: tileW, height: tileH };
}

// ── Component ─────────────────────────────────────────────────────────

export function Watermark({
  children,
  content,
  image,
  fontFamily = "system-ui, -apple-system, sans-serif",
  fontSize = 16,
  fontWeight = "normal",
  fontColor = "rgba(0,0,0,0.12)",
  textAlign = "center",
  imageWidth = 100,
  imageHeight = 100,
  imageOpacity = 1,
  rotate = -22,
  gap = [100, 100],
  offset = [0, 0],
  zIndex = 0,
  inherit = false,
  className,
  style,
}: WatermarkProps) {
  const styles = useStyles();
  const [tile, setTile] = useState<{ url: string; width: number; height: number } | null>(null);

  const [gapX, gapY] = gap;
  const [offsetLeft, offsetTop] = offset;

  // Regenerate the tile canvas whenever any text-related prop changes.
  useEffect(() => {
    if (!content) {
      setTile(null);
      return;
    }
    const result = drawTile({
      content, fontFamily, fontSize, fontWeight, fontColor, textAlign,
      rotate, gapX, gapY,
    });
    setTile(result);
  }, [
    content, fontFamily, fontSize, fontWeight, fontColor, textAlign,
    rotate, gapX, gapY,
  ]);

  // ── Compute layer background ──
  // IMPORTANT: use individual longhand properties (backgroundImage,
  // backgroundSize, backgroundPosition), NOT the `background` shorthand.
  // The shorthand resets every unspecified sub-property and, when merged
  // with Griffel's static `backgroundRepeat: repeat`, can produce an
  // invalid cascade that renders nothing. Longhand properties compose
  // cleanly.
  const layerStyle: CSSProperties = useMemo(() => {
    const base: CSSProperties = {
      zIndex: inherit ? Math.max(zIndex, 1) : zIndex,
    };
    if (content) {
      if (!tile) return base;
      base.backgroundImage = `url("${tile.url}")`;
      base.backgroundSize = `${tile.width}px ${tile.height}px`;
      base.backgroundPosition = `${offsetLeft}px ${offsetTop}px`;
    } else if (image) {
      const tileW = imageWidth + gapX;
      const tileH = imageHeight + gapY;
      base.backgroundImage = `url("${image}")`;
      base.backgroundSize = `${tileW}px ${tileH}px`;
      base.backgroundPosition = `${offsetLeft}px ${offsetTop}px`;
      if (imageOpacity !== 1) base.opacity = imageOpacity;
    }
    return base;
  }, [
    content, image, tile, imageWidth, imageHeight, imageOpacity,
    gapX, gapY, offsetLeft, offsetTop, zIndex, inherit,
  ]);

  // When there are no children, the caller wants a bare overlay on the
  // nearest positioned ancestor; render just the layer.
  if (!children) {
    return (
      <div
        className={[styles.layer, className].filter(Boolean).join(" ")}
        style={{ ...layerStyle, ...style }}
        aria-hidden
      />
    );
  }

  return (
    <div className={[styles.wrapper, className].filter(Boolean).join(" ")} style={style}>
      {children}
      <div className={styles.layer} style={layerStyle} aria-hidden />
    </div>
  );
}
