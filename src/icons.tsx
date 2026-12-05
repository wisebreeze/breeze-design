/**
 * Breeze Design — inline icon set.
 *
 * These 14 icons are extracted from @fluentui/react-icons (Fluent System
 * Icons, MIT) and inlined here so the component library has zero icon
 * dependency. Each icon is a 20×20 SVG using `fill="currentColor"` (1em size);
 * most match the Fluent `*Regular` variants, while StarFilled uses a fuller
 * rating-star shape.
 *
 * Keeping them in one file makes it easy to audit the SVG paths and keeps
 * tree-shaking effective — only the icons a consumer actually imports get
 * bundled.
 *
 * Usage:
 *   import { ChevronRightRegular, CheckmarkRegular } from "./icons";
 *
 * License note: most SVG path data originates from @fluentui/react-icons
 * (https://github.com/microsoft/fluentui), licensed under MIT. StarFilled
 * uses a locally drawn classic five-point star.
 */

type IconProps = React.SVGProps<SVGSVGElement>;

function svg(path: string) {
  return function Icon({ width = "1em", height = "1em", ...rest }: IconProps) {
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 20 20"
        fill="currentColor"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        {...rest}
      >
        <path d={path} />
      </svg>
    );
  };
}

export const ChevronRightRegular = svg(
  "M7.65 4.15c.2-.2.5-.2.7 0l5.49 5.46c.21.22.21.57 0 .78l-5.49 5.47a.5.5 0 0 1-.7-.71L12.8 10 7.65 4.85a.5.5 0 0 1 0-.7",
);

export const ChevronDownRegular = svg(
  "M15.85 7.65c.2.2.2.5 0 .7l-5.46 5.49a.55.55 0 0 1-.78 0L4.15 8.35a.5.5 0 1 1 .7-.7L10 12.8l5.15-5.16c.2-.2.5-.2.7 0",
);

export const ChevronLeftRegular = svg(
  "M12.35 15.85a.5.5 0 0 1-.7 0L6.16 10.4a.55.55 0 0 1 0-.78l5.49-5.46a.5.5 0 1 1 .7.7L7.2 10l5.16 5.15c.2.2.2.5 0 .7",
);

export const ChevronUpRegular = svg(
  "M4.15 12.35a.5.5 0 0 1 0-.7L9.6 6.16a.55.55 0 0 1 .78 0l5.47 5.49a.5.5 0 0 1-.71.7L10 7.2l-5.15 5.16a.5.5 0 0 1-.7 0",
);

export const CheckmarkRegular = svg(
  "M3.37 10.17a.5.5 0 0 0-.74.66l4 4.5c.19.22.52.23.72.02l10.5-10.5a.5.5 0 0 0-.7-.7L7.02 14.27z",
);

export const DismissRegular = svg(
  "m4.09 4.22.06-.07a.5.5 0 0 1 .63-.06l.07.06L10 9.29l5.15-5.14a.5.5 0 0 1 .63-.06l.07.06c.18.17.2.44.06.63l-.06.07L10.71 10l5.14 5.15c.18.17.2.44.06.63l-.06.07a.5.5 0 0 1-.63.06l-.07-.06L10 10.71l-5.15 5.14a.5.5 0 0 1-.63.06l-.07-.06a.5.5 0 0 1-.06-.63l.06-.07L9.29 10 4.15 4.85a.5.5 0 0 1-.06-.63l.06-.07z",
);

export const MoreHorizontalRegular = svg(
  "M6.25 10a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0m5 0a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0M15 11.25a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5",
);

export const AddRegular = svg(
  "M10 2.5c.28 0 .5.22.5.5v6.5H17a.5.5 0 0 1 0 1h-6.5V17a.5.5 0 0 1-1 0v-6.5H3a.5.5 0 0 1 0-1h6.5V3c0-.28.22-.5.5-.5",
);

export const MinusRegular = svg(
  "M3 10c0-.28.22-.5.5-.5h13c.28 0 .5.22.5.5s-.22.5-.5.5h-13c-.28 0-.5-.22-.5-.5",
);

export const ClipboardRegular = svg(
  "M7.09 3c.2-.58.76-1 1.41-1h3c.65 0 1.2.42 1.41 1h1.59c.83 0 1.5.67 1.5 1.5v12c0 .83-.67 1.5-1.5 1.5h-9A1.5 1.5 0 0 1 4 16.5v-12C4 3.67 4.67 3 5.5 3zM8.5 3a.5.5 0 0 0 0 1h3a.5.5 0 0 0 0-1zM7.09 4H5.5a.5.5 0 0 0-.5.5v12c0 .28.22.5.5.5h9a.5.5 0 0 0 .5-.5v-12a.5.5 0 0 0-.5-.5h-1.59c-.2.58-.76 1-1.41 1h-3a1.5 1.5 0 0 1-1.41-1",
);

export const ClipboardPasteRegular = svg(
  "M4.5 4h1.59c.2.58.76 1 1.41 1h3c.65 0 1.2-.42 1.41-1h1.59c.28 0 .5.22.5.5v1a.5.5 0 0 0 1 0v-1c0-.83-.67-1.5-1.5-1.5h-1.59c-.2-.58-.76-1-1.41-1h-3c-.65 0-1.2.42-1.41 1H4.5C3.67 3 3 3.67 3 4.5v12c0 .83.67 1.5 1.5 1.5h3a.5.5 0 0 0 0-1h-3a.5.5 0 0 1-.5-.5v-12c0-.28.22-.5.5-.5m3 0a.5.5 0 0 1 0-1h3a.5.5 0 0 1 0 1zm3 3C9.67 7 9 7.67 9 8.5v8c0 .83.67 1.5 1.5 1.5h5c.83 0 1.5-.67 1.5-1.5v-8c0-.83-.67-1.5-1.5-1.5zM10 8.5c0-.28.22-.5.5-.5h5c.28 0 .5.22.5.5v8a.5.5 0 0 1-.5.5h-5a.5.5 0 0 1-.5-.5z",
);

export const CutRegular = svg(
  "M5.92 2.23a.5.5 0 0 0-.84.54L9.4 9.43l-1.92 2.96a3 3 0 1 0 .78.64L10 10.35l1.74 2.68a3 3 0 1 0 .78-.64zM14 17a2 2 0 1 1 0-4 2 2 0 0 1 0 4M4 15a2 2 0 1 1 4 0 2 2 0 0 1-4 0m7.2-6.49-.6-.92 3.48-5.36a.5.5 0 0 1 .84.54z",
);

export const SelectAllOnRegular = svg(
  "M12.33 6.62c.2.19.23.5.05.7l-3.5 4a.5.5 0 0 1-.73.03l-2-2a.5.5 0 1 1 .7-.7l1.63 1.62 3.14-3.6a.5.5 0 0 1 .7-.05M3 6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zm3-2a2 2 0 0 0-2 2v6c0 1.1.9 2 2 2h6a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm-.25 12A3 3 0 0 0 8 17h4.5a4.5 4.5 0 0 0 4.5-4.5V8a3 3 0 0 0-1-2.23v6.73a3.5 3.5 0 0 1-3.5 3.5H5.75",
);

export const ArrowUndoRegular = svg(
  "M5 2.5a.5.5 0 0 0-1 0v4.9c0 .33.27.6.6.6h4.9a.5.5 0 0 0 0-1H5.9l3.48-3.02a4 4 0 0 1 5.25 6.04l-8.17 7.1a.5.5 0 0 0 .65.76l8.17-7.1a5 5 0 0 0-6.56-7.55L5 6.46z",
);

export const ArrowRedoRegular = svg(
  "M15 2.5a.5.5 0 0 1 1 0v4.9a.6.6 0 0 1-.6.6h-4.9a.5.5 0 0 1 0-1h3.6l-3.48-3.02a4 4 0 1 0-5.24 6.04l8.17 7.1a.5.5 0 1 1-.66.76l-8.17-7.1a5 5 0 1 1 6.56-7.55L15 6.46z",
);

// ArrowReset — official path from @fluentui/system-icons
// (ArrowReset20Regular, MIT). A circular arrow where the tail turns
// into the ring with a clear gap before the arrowhead.
export const ArrowResetRegular = svg(
  "M5.85355 2.64645C6.04882 2.84171 6.04882 3.15829 5.85355 3.35355L4.20711 5H11C14.3137 5 17 7.68629 17 11C17 14.3137 14.3137 17 11 17C7.68629 17 5 14.3137 5 11C5 10.7239 5.22386 10.5 5.5 10.5C5.77614 10.5 6 10.7239 6 11C6 13.7614 8.23858 16 11 16C13.7614 16 16 13.7614 16 11C16 8.23858 13.7614 6 11 6H4.20711L5.85355 7.64645C6.04882 7.84171 6.04882 8.15829 5.85355 8.35355C5.65829 8.54882 5.34171 8.54882 5.14645 8.35355L2.64645 5.85355C2.45118 5.65829 2.45118 5.34171 2.64645 5.14645L5.14645 2.64645C5.34171 2.45118 5.65829 2.45118 5.85355 2.64645Z",
);

export const SpinnerRegular = svg(
  "M10 3a7 7 0 1 0 7 7 .5.5 0 0 1 1 0 8 8 0 1 1-8-8 .5.5 0 0 1 0 1z",
);

export const SearchRegular = svg(
  "M9.5 3a6.5 6.5 0 1 0 4.249 11.434l4.658 4.658a1 1 0 0 0 1.414-1.414l-4.658-4.658A6.5 6.5 0 0 0 9.5 3zm0 2a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z",
);

// Fuller rating star — less horizontal spread than the Fluent icon so it
// reads as a plump five-point star at 16-28px. Path is drawn in the same
// 20x20 viewBox (classic five-point geometry).
export const StarFilled = svg(
  "M10 14.4L15.15 17.5L13.78 12.1L18.33 7.7L12.9 7.1L10 1.67L7.09 7.1L1.67 7.7L6.22 11.64L4.85 17.5Z",
);

export const PersonRegular = svg(
  "M10 2a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm0 8.5c3.6 0 6.5 2.02 6.5 4.5v1a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-1c0-2.48 2.9-4.5 6.5-4.5z",
);

// Link — two interlocking rounded-rectangle links (chain link).
// Path data from @fluentui/system-icons (Link20Regular, MIT).
export const LinkRegular = svg(
  "M10.5 4a3.5 3.5 0 0 1 .67 6.93l-.01-1.05A2.5 2.5 0 0 0 10.5 5h-3a2.5 2.5 0 0 0 0 5h1.5a.5.5 0 0 1 0 1h-1.5a3.5 3.5 0 0 1 0-7h3zM9.5 16a3.5 3.5 0 0 1-.67-6.93l.01 1.05A2.5 2.5 0 0 0 9.5 15h3a2.5 2.5 0 0 0 0-5h-1.5a.5.5 0 0 1 0-1h1.5a3.5 3.5 0 0 1 0 7h-3z",
);

// Image — picture frame with a sun and mountains.
// Path data from @fluentui/system-icons (Image20Regular, MIT).
export const ImageRegular = svg(
  "M6 3a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3H6zm8 1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h8zM7.5 5.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM5 14v-1.29l2.65-2.65a1.5 1.5 0 0 1 2.12 0L11.5 11.79l1.94-1.94a1.5 1.5 0 0 1 2.12 0L16 10.29V14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z",
);

// Table — a 2×2 grid drawn as thin filled lines so it stays crisp at
// small sizes and matches the filled style of the other icons.
export const TableRegular = svg(
  "M3 3h14v1H3zM3 16h14v1H3zM3 3h1v14H3zM16 3h1v14h-1zM9.5 3h1v14h-1zM3 9.5h14v1H3z",
);

// ── Status icons ──────────────────────────────────────────────────────
//
// Same 20×20 grid, but stroked instead of filled: a thin ring plus a glyph
// keeps the four status icons visually identical in weight and silhouette,
// so an Alert only differs by color, not by shape. They use `currentColor`
// for both stroke and fill so a parent can tint them.

function statusIcon(children: React.ReactNode) {
  return function Icon({ width = "1em", height = "1em", ...rest }: IconProps) {
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        {...rest}
      >
        <circle cx="10" cy="10" r="7.25" />
        {children}
      </svg>
    );
  };
}

export const InfoCircleRegular = statusIcon(
  <>
    <path d="M10 9v4.5" />
    <circle cx="10" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
  </>,
);

export const CheckmarkCircleRegular = statusIcon(<path d="M6.7 10.2l2.2 2.2 4.4-4.4" />);

export const WarningCircleRegular = statusIcon(
  <>
    <path d="M10 6v4.2" />
    <circle cx="10" cy="13.4" r="0.9" fill="currentColor" stroke="none" />
  </>,
);

export const DismissCircleRegular = statusIcon(
  <>
    <path d="M7.6 7.6l4.8 4.8" />
    <path d="M12.4 7.6l-4.8 4.8" />
  </>,
);

