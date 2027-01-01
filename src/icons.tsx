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

// Path data extracted verbatim from @fluentui/system-icons Person20Regular (MIT).
export const PersonRegular = svg(
  "M10 2C7.79086 2 6 3.79086 6 6C6 8.20914 7.79086 10 10 10C12.2091 10 14 8.20914 14 6C14 3.79086 12.2091 2 10 2ZM7 6C7 4.34315 8.34315 3 10 3C11.6569 3 13 4.34315 13 6C13 7.65685 11.6569 9 10 9C8.34315 9 7 7.65685 7 6ZM5.00873 11C3.90315 11 3 11.8869 3 13C3 14.6912 3.83281 15.9663 5.13499 16.7966C6.41697 17.614 8.14526 18 10 18C11.8547 18 13.583 17.614 14.865 16.7966C16.1672 15.9663 17 14.6912 17 13C17 11.8956 16.1045 11 15 11L5.00873 11ZM4 13C4 12.4467 4.44786 12 5.00873 12L15 12C15.5522 12 16 12.4478 16 13C16 14.3088 15.3777 15.2837 14.3274 15.9534C13.2568 16.636 11.7351 17 10 17C8.26489 17 6.74318 16.636 5.67262 15.9534C4.62226 15.2837 4 14.3088 4 13Z",
);

// Link — two interlocking chain links.
// Path data extracted verbatim from @fluentui/system-icons Link20Regular (MIT).
export const LinkRegular = svg(
  "M8 6a.5.5 0 0 1 .09 1H6a3 3 0 0 0-.2 6H8a.5.5 0 0 1 .09 1H6a4 4 0 0 1-.22-8H8m6 0a4 4 0 0 1 .22 8H12a.5.5 0 0 1-.09-1H14a3 3 0 0 0 .2-6H12a.5.5 0 0 1-.09-1H14M6 9.5h8a.5.5 0 0 1 .09 1H6a.5.5 0 0 1-.09-1zh8z",
);

// Image — picture frame with a sun and a mountain ridge.
// Path data extracted verbatim from @fluentui/system-icons Image20Regular (MIT).
export const ImageRegular = svg(
  "M14 7.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0m-1 0a.5.5 0 1 0-1 0 .5.5 0 0 0 1 0M3 6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zm3-2a2 2 0 0 0-2 2v8q0 .56.28 1.02l4.67-4.59a1.5 1.5 0 0 1 2.1 0l4.67 4.59Q16 14.56 16 14V6a2 2 0 0 0-2-2zm0 12h8a2 2 0 0 0 1.01-.27l-4.66-4.58a.5.5 0 0 0-.7 0l-4.66 4.58A2 2 0 0 0 6 16",
);

// Table — a 2×2 grid drawn as thin filled lines so it stays crisp at
// small sizes and matches the filled style of the other icons.
export const TableRegular = svg(
  "M3 3h14v1H3zM3 16h14v1H3zM3 3h1v14H3zM16 3h1v14h-1zM9.5 3h1v14h-1zM3 9.5h14v1H3z",
);

// Info — circle with an "i". Path from @fluentui/system-icons Info20Regular (MIT).
export const InfoRegular = svg(
  "M10.5 8.91a.5.5 0 0 0-1 .09v4.6a.5.5 0 0 0 1-.1V8.91m.3-2.16a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0M18 10a8 8 0 1 0-16 0 8 8 0 0 0 16 0M3 10a7 7 0 1 1 14 0 7 7 0 0 1-14 0",
);

// Lightbulb — for tips. Path from @fluentui/system-icons Lightbulb20Regular (MIT).
export const LightbulbRegular = svg(
  "M10 2c3.31 0 6 2.6 6 5.8q-.01 2.53-2.2 4.6a1 1 0 0 0-.15.2l-.02.09-.94 3.92a1.8 1.8 0 0 1-1.67 1.38l-.15.01H9.13c-.82 0-1.54-.52-1.78-1.26l-.04-.14-.93-3.91a.6.6 0 0 0-.17-.3A6.3 6.3 0 0 1 4 8.04L4 7.8v-.2A5.9 5.9 0 0 1 10 2m2.05 13h-4.1l.32 1.33.03.1c.1.3.38.52.71.56l.12.01h1.81a.9.9 0 0 0 .75-.53l.03-.1zM10 3a4.9 4.9 0 0 0-4.98 4.41L5 7.63V8q.08 1.95 1.9 3.67.27.27.4.64l.05.15.37 1.54h4.57l.38-1.61.05-.16q.13-.32.39-.56Q15 9.87 15 7.8A4.9 4.9 0 0 0 10 3",
);

// Flag — for important. Path from @fluentui/system-icons Flag20Regular (MIT).
export const FlagRegular = svg(
  "M5 13h11.5a.5.5 0 0 0 .42-.78L14.1 8l2.82-4.22A.5.5 0 0 0 16.5 3h-12a.5.5 0 0 0-.5.5v14a.5.5 0 0 0 1 0zm0-1V4h10.57l-2.49 3.72a.5.5 0 0 0 0 .56L15.57 12z",
);

// Warning — triangle with exclamation. Path from @fluentui/system-icons Warning20Regular (MIT).
export const WarningRegular = svg(
  "M7.37 3.56a3 3 0 0 1 5.26 0l5.5 10A3 3 0 0 1 15.5 18h-11a3 3 0 0 1-2.63-4.44zm4.38.48a2 2 0 0 0-3.5 0l-5.5 10A2 2 0 0 0 4.5 17h11a2 2 0 0 0 1.75-2.96zM10 12.75a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5m0-6.25c.28 0 .5.22.5.5v4a.5.5 0 0 1-1 0V7c0-.28.22-.5.5-.5",
);

// ErrorCircle — circle with X. Path from @fluentui/system-icons ErrorCircle20Regular (MIT).
export const ErrorCircleRegular = svg(
  "M10 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16m0 1a7 7 0 1 0 0 14 7 7 0 0 0 0-14m0 9.5a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5M10 6a.5.5 0 0 1 .5.41V11a.5.5 0 0 1-1 .09V6.5c0-.28.22-.5.5-.5",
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

