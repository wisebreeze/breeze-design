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
 * Implementation note: we use canvas (not an inline SVG data URI) to
 * generate the tile image. Canvas gives accurate text metrics, reliable
 * cross-browser rendering, and a clean PNG data URL that works as a
 * background-image without escaping headaches.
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
  /** Font family for text. Default inherits from body. */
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
 * PNG data URL. The tile is sized to fit the (rotated) content plus the
 * requested gap; the browser repeats this image to fill the overlay.
 *
 * We render at 2x device pixel ratio for crisp text on HiDPI screens.
 */
function drawTile(opts: {
  content?: string;
  image?: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: CSSProperties["fontWeight"];
  fontColor: string;
  textAlign: "left" | "center" | "right";
  imageWidth: number;
  imageHeight: number;
  imageOpacity: number;
  rotate: number;
  gapX: number;
  gapY: number;
}): string | null {
  const {
    content, image, fontFamily, fontSize, fontWeight, fontColor, textAlign,
    imageWidth, imageHeight, imageOpacity, rotate, gapX, gapY,
  } = opts;

  if (!content && !image) return null;

  // ── Measure tile size ──
  // For text we need the rendered width; canvas measureText gives it.
  // For image we use the explicit imageWidth/imageHeight.
  let contentW: number;
  let contentH: number;
  if (content) {
    const measureCanvas = document.createElement("canvas");
    const mctx = measureCanvas.getContext("2d");
    if (!mctx) return null;
    mctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    const metrics = mctx.measureText(content);
    // metrics.width is the advance width; add a little padding so glyphs
    // with descenders/overhangs aren't clipped.
    contentW = Math.ceil(metrics.width) + 4;
    contentH = Math.ceil(fontSize * 1.4);
  } else {
    contentW = imageWidth;
    contentH = imageHeight;
  }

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

  if (content) {
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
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
  } else if (image) {
    // For images we draw synchronously via an ImageBitmap if possible;
    // but canvas drawImage needs a loaded HTMLImageElement. Since image
    // watermarks are less common and async loading complicates the
    // render path, we fall back to a CSS background-image with the raw
    // URL for the image case (handled in the component, not here).
    // This function only handles text tiles.
    return null;
  }

  return canvas.toDataURL("image/png");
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
  const [tileUrl, setTileUrl] = useState<string | null>(null);

  const [gapX, gapY] = gap;
  const [offsetLeft, offsetTop] = offset;

  // Regenerate the tile canvas whenever any text-related prop changes.
  // Image watermarks bypass the canvas and use the URL directly (see
  // the layerStyle computation below).
  useEffect(() => {
    if (!content) {
      setTileUrl(null);
      return;
    }
    const url = drawTile({
      content, fontFamily, fontSize, fontWeight, fontColor, textAlign,
      imageWidth, imageHeight, imageOpacity, rotate, gapX, gapY,
    });
    setTileUrl(url);
  }, [
    content, fontFamily, fontSize, fontWeight, fontColor, textAlign,
    imageWidth, imageHeight, imageOpacity, rotate, gapX, gapY,
  ]);

  // ── Compute background-image ──
  // Text: use the canvas-generated PNG tile. The canvas already encodes
  // the gap into the tile dimensions, so we repeat at the tile's natural
  // size (no explicit /size needed).
  // Image: use the raw URL as a centered background-image per tile.
  const bg = useMemo(() => {
    if (content) {
      if (!tileUrl) return "none";
      return `url("${tileUrl}") ${offsetLeft}px ${offsetTop}px repeat`;
    }
    if (image) {
      const tileW = imageWidth + gapX;
      const tileH = imageHeight + gapY;
      return `url("${image}") ${offsetLeft}px ${offsetTop}px / ${tileW}px ${tileH}px repeat`;
    }
    return "none";
  }, [content, image, tileUrl, imageWidth, imageHeight, gapX, gapY, offsetLeft, offsetTop]);

  const layerStyle: CSSProperties = {
    backgroundImage: bg,
    zIndex: inherit ? Math.max(zIndex, 1) : zIndex,
  };

  // When there are no children, the caller wants a bare overlay on the
  // nearest positioned ancestor; render just the layer.
  if (!children) {
    return <div className={[styles.layer, className].filter(Boolean).join(" ")} style={{ ...layerStyle, ...style }} aria-hidden />;
  }

  return (
    <div className={[styles.wrapper, className].filter(Boolean).join(" ")} style={style}>
      {children}
      <div className={styles.layer} style={layerStyle} aria-hidden />
    </div>
  );
}
