/**
 * BreezeWatermark — tiled, rotatable watermark overlay.
 *
 * Renders an absolutely-positioned, pointer-events-none layer over its
 * children (or over the nearest positioned ancestor when `fullscreen`).
 * The mark is drawn once into an SVG <pattern> and tiled by the browser,
 * so it scales to any container size with no JS layout work.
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
 */

import {
  useMemo,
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

// ── Helpers ───────────────────────────────────────────────────────────

/** XML-escape a string for safe embedding inside SVG <text>. */
function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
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

  const bg = useMemo(() => {
    const [gapX, gapY] = gap;
    const [offsetLeft, offsetTop] = offset;

    // Tile size: content bounding box + gap on each side.
    const tileW = (content ? fontSize * (content.length * 0.6 + 2) : imageWidth) + gapX;
    const tileH = (content ? fontSize * 2.4 : imageHeight) + gapY;

    const cx = tileW / 2;
    const cy = tileH / 2;

    let body: string;
    if (content) {
      const anchor = textAlign === "left" ? "start" : textAlign === "right" ? "end" : "middle";
      const tx = textAlign === "left" ? 8 : textAlign === "right" ? tileW - 8 : cx;
      body = `<text x="${tx}" y="${cy}" font-family="${escapeXml(fontFamily)}" font-size="${fontSize}" font-weight="${fontWeight}" fill="${escapeXml(fontColor)}" text-anchor="${anchor}" dominant-baseline="middle">${escapeXml(content)}</text>`;
    } else if (image) {
      const ix = cx - imageWidth / 2;
      const iy = cy - imageHeight / 2;
      body = `<image href="${escapeXml(image)}" x="${ix}" y="${iy}" width="${imageWidth}" height="${imageHeight}" opacity="${imageOpacity}" preserveAspectRatio="xMidYMid meet"/>`;
    } else {
      return "none";
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${tileW}" height="${tileH}"><g transform="rotate(${rotate} ${cx} ${cy})">${body}</g></svg>`;
    const encoded = encodeURIComponent(svg).replace(/'/g, "%27").replace(/"/g, "%22");
    const dataUri = `data:image/svg+xml,${encoded}`;

    // background-position shifts the whole tiled grid by the offset.
    return `${dataUri} ${offsetLeft}px ${offsetTop}px / ${tileW}px ${tileH}px repeat`;
  }, [
    content, image, fontFamily, fontSize, fontWeight, fontColor, textAlign,
    imageWidth, imageHeight, imageOpacity, rotate, gap, offset,
  ]);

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
