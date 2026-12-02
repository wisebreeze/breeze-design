/**
 * BreezeQRCode — scannable QR code rendered as SVG.
 *
 * Backed by the bundled encoder in `qrEncode.ts` (no third-party library): the
 * payload is encoded in byte mode at the requested error-correction level and
 * drawn as a single `<path>`, so it stays crisp at any pixel size.
 *
 * Props that matter:
 *   - errorLevel : "L" | "M" | "Q" | "H" — the redundancy ratio. Higher levels
 *     survive more damage but hold fewer bytes. Default "M"; raise it to "Q"
 *     or "H" whenever a logo sits in the middle.
 *   - color / bgColor : module and background colors.
 *   - logo : any node (image, icon, short text) centred on a plate.
 *   - status : active | loading | scanned | expired — renders an overlay.
 *     "expired" shows a text button wired to `onRefresh`.
 *
 * A 4-module quiet zone is baked into the drawing, so the code stays
 * scannable no matter what the surrounding layout looks like.
 */

import { useMemo, type CSSProperties, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { encodeQr, type QrErrorLevel } from "./qrEncode";
import { CheckmarkCircleRegular } from "./icons";
import { Spinner } from "./Spinner";
import { Button } from "./Button";

// ── Types ─────────────────────────────────────────────────────────────

export type QRCodeErrorLevel = QrErrorLevel;
export type QRCodeStatus = "active" | "loading" | "scanned" | "expired";

export interface QRCodeProps {
  /** Text, URL, or any payload to encode. */
  value: string;
  /** Rendered box size in px (square). Default 160. */
  size?: number;
  /** Error-correction ratio. Default "M". */
  errorLevel?: QRCodeErrorLevel;
  /** Dark module color. Defaults to near-black for scan reliability. */
  color?: string;
  /** Background (and quiet-zone) color. Defaults to white. */
  bgColor?: string;
  /** Node rendered in the middle — an image, icon, or short label. */
  logo?: ReactNode;
  /** Logo plate size as a fraction of `size`. Default 0.22. */
  logoSize?: number;
  /** Logo plate background. Defaults to `bgColor`. */
  logoBg?: string;
  /** Draw a hairline ring around the logo plate. */
  logoBordered?: boolean;
  /** Overlay state. */
  status?: QRCodeStatus;
  /** Copy under the overlay icon. Overrides the built-in text. */
  statusText?: ReactNode;
  /** Copy of the expired action button. Default "Refresh". */
  refreshText?: ReactNode;
  /** Fired by the expired action button. */
  onRefresh?: () => void;
  className?: string;
  style?: CSSProperties;
}

// ── Styles ────────────────────────────────────────────────────────────

/** QR spec: 4 light modules around the symbol. */
const QUIET_ZONE = 4;

const useStyles = makeStyles({
  root: {
    position: "relative",
    display: "inline-block",
    flexShrink: 0,
    boxSizing: "border-box",
    overflow: "hidden",
    borderRadius: breeze.radius.md,
    lineHeight: 0,
    userSelect: "none",
  },
  svg: {
    display: "block",
    width: "100%",
    height: "100%",
  },

  /** Centred logo plate. */
  logo: {
    position: "absolute",
    // `inset: 0` + auto margins centre it without a transform, which keeps the
    // plate edges on exact pixel boundaries instead of half-pixel ones.
    inset: "0",
    margin: "auto",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxSizing: "border-box",
    overflow: "hidden",
    lineHeight: "1.2",
    padding: "4px",
    borderRadius: breeze.radius.sm,
  },
  logoText: {
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    fontWeight: breeze.weight.semibold,
    color: breeze.color.text,
    textAlign: "center",
    overflowWrap: "anywhere",
  },
  logoBordered: { border: `1px solid ${breeze.color.stroke}` },

  /** Status overlay sits above the modules. */
  overlay: {
    position: "absolute",
    inset: "0",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    padding: "12px",
    boxSizing: "border-box",
    textAlign: "center",
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    lineHeight: "20px",
    color: breeze.color.text,
    backdropFilter: "blur(3px)",
  },
  overlayLoading: { backgroundColor: "color-mix(in srgb, var(--breeze-surface) 82%, transparent)" },
  overlayScanned: { backgroundColor: "color-mix(in srgb, var(--breeze-surface) 88%, transparent)" },
  overlayExpired: { backgroundColor: "color-mix(in srgb, var(--breeze-surface) 92%, transparent)" },
  statusIcon: { display: "inline-flex", fontSize: "32px", color: breeze.color.success },
  statusText: { maxWidth: "100%" },
  expiredText: { color: breeze.color.text2 },
});

// ── Component ─────────────────────────────────────────────────────────

export function QRCode({
  value,
  size = 160,
  errorLevel = "M",
  color = "#000000",
  bgColor = "#ffffff",
  logo,
  logoSize = 0.22,
  logoBg,
  logoBordered = false,
  status = "active",
  statusText,
  refreshText = "Refresh",
  onRefresh,
  className,
  style,
}: QRCodeProps) {
  const styles = useStyles();

  // Encoding is the expensive part — only redo it when the inputs change.
  const encoded = useMemo(() => {
    try {
      return { matrix: encodeQr(value, errorLevel), error: null as string | null };
    } catch (e) {
      return { matrix: null, error: (e as Error).message };
    }
  }, [value, errorLevel]);

  if (!encoded.matrix) {
    return (
      <div
        className={[styles.root, className].filter(Boolean).join(" ")}
        style={{ width: size, height: size, backgroundColor: bgColor, ...style }}
        role="img"
        aria-label="QR code could not be generated"
      >
        <div className={[styles.overlay, styles.overlayExpired].join(" ")}>
          <span className={styles.statusText}>{encoded.error}</span>
        </div>
      </div>
    );
  }

  const { matrix } = encoded;
  const modules = matrix.size;
  const total = modules + QUIET_ZONE * 2;

  // One path for every dark module — far cheaper than thousands of <rect>s.
  let path = "";
  for (let y = 0; y < modules; y++) {
    for (let x = 0; x < modules; x++) {
      if (matrix.modules[y][x]) {
        path += `M${x + QUIET_ZONE} ${y + QUIET_ZONE}h1v1h-1z`;
      }
    }
  }

  // Snap the plate to whole modules. A plate edge that lands mid-module leaves
  // half-covered modules around it, which scanners read as noise — the symbol
  // then loses far more than the plate's nominal area.
  const moduleSize = size / total;
  const plateModules = Math.max(2, Math.round((size * logoSize) / moduleSize));
  const plateSize = plateModules * moduleSize;
  const plate = logoBg ?? bgColor;

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      style={{ width: size, height: size, backgroundColor: bgColor, ...style }}
      role="img"
      aria-label={value}
    >
      <svg
        className={styles.svg}
        viewBox={`0 0 ${total} ${total}`}
        shapeRendering="crispEdges"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect width={total} height={total} fill={bgColor} />
        <path d={path} fill={color} />
      </svg>

      {logo !== undefined && logo !== null && (
        <div
          className={[styles.logo, logoBordered ? styles.logoBordered : undefined].filter(Boolean).join(" ")}
          style={{ width: plateSize, height: plateSize, backgroundColor: plate }}
        >
          {typeof logo === "string" ? (
            <span
              className={styles.logoText}
              style={{ fontSize: Math.max(9, Math.round(plateSize * 0.36)) }}
            >
              {logo}
            </span>
          ) : (
            logo
          )}
        </div>
      )}

      {status !== "active" && (
        <div
          className={[
            styles.overlay,
            status === "loading" && styles.overlayLoading,
            status === "scanned" && styles.overlayScanned,
            status === "expired" && styles.overlayExpired,
          ].filter(Boolean).join(" ")}
        >
          {status === "loading" && (
            <>
              <Spinner size="medium" />
              <span className={styles.statusText}>{statusText ?? "Loading…"}</span>
            </>
          )}

          {status === "scanned" && (
            <>
              <span className={styles.statusIcon}>
                <CheckmarkCircleRegular />
              </span>
              <span className={styles.statusText}>{statusText ?? "Scanned"}</span>
            </>
          )}

          {status === "expired" && (
            <>
              <span className={[styles.statusText, styles.expiredText].join(" ")}>
                {statusText ?? "This QR code has expired"}
              </span>
              <Button variant="link" size="sm" onClick={onRefresh}>
                {refreshText}
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
