/**
 * Shared arrow geometry for Tooltip and Popover.
 *
 * Ant Design builds these arrows from a small square box with `overflow:
 * hidden`, a half-height pseudo-element in the panel colour clipped to a
 * triangle, and a slightly larger one behind it in the panel border colour.
 * Rotating the box points the same triangle at any side. We use the same
 * construction, with clip-path instead of an SVG path for the tip.
 */

import type { GriffelStyle } from "@griffel/react";

/** Width of the arrow box. Only half of it protrudes past the bubble. */
export const ARROW_SIZE = 12;

type RectLike = Pick<DOMRect, "left" | "top" | "right" | "bottom" | "width" | "height">;

export type ArrowSide = "top" | "bottom" | "left" | "right";

export interface ArrowPosition {
  left?: number;
  top?: number;
  transform?: string;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

/**
 * Anchor the arrow to the trigger's centre, clamped far enough from the
 * bubble corners to stay inside its radius. Positions are relative to the
 * bubble's own box; the arrow box itself is rotated about its centre.
 */
export function getArrowPosition(
  side: ArrowSide,
  trigger: RectLike,
  bubble: RectLike,
): ArrowPosition {
  const padX = Math.min(16, bubble.width / 2);
  const padY = Math.min(16, bubble.height / 2);
  const cx = (trigger.left + trigger.right) / 2;
  const cy = (trigger.top + trigger.bottom) / 2;
  const x = clamp(cx - bubble.left, padX, bubble.width - padX) - ARROW_SIZE / 2;
  const y = clamp(cy - bubble.top, padY, bubble.height - padY) - ARROW_SIZE / 2;

  switch (side) {
    case "bottom":
      return { top: -ARROW_SIZE, left: x };
    case "top":
      return { top: bubble.height, left: x, transform: "rotate(180deg)" };
    case "left":
      return { left: bubble.width, top: y, transform: "rotate(90deg)" };
    case "right":
      return { left: -ARROW_SIZE, top: y, transform: "rotate(-90deg)" };
  }
}

/** Styles for the arrow box. Pass the same colour twice for a borderless bubble. */
export function getArrowStyle(bubbleBg: string, borderColor: string): GriffelStyle {
  const triangle = "polygon(0 100%, 50% 0, 100% 100%)";
  return {
    position: "absolute",
    width: `${ARROW_SIZE}px`,
    height: `${ARROW_SIZE}px`,
    overflow: "hidden",
    pointerEvents: "none",
    zIndex: 1,
    "::before": {
      content: '""',
      position: "absolute",
      left: "0",
      bottom: "0",
      width: `${ARROW_SIZE}px`,
      height: `${ARROW_SIZE / 2}px`,
      backgroundColor: borderColor,
      clipPath: triangle,
    },
    "::after": {
      content: '""',
      position: "absolute",
      left: "1px",
      bottom: "0",
      width: `${ARROW_SIZE - 2}px`,
      height: `${ARROW_SIZE / 2 - 1}px`,
      backgroundColor: bubbleBg,
      clipPath: triangle,
    },
  };
}
