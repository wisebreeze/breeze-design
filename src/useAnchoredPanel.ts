/**
 * Breeze Design — anchored panel placement with viewport flip and scroll follow.
 *
 * Shared by DatePicker / RangePicker / TimePicker / TimeRangePicker so every
 * portalled dropdown positions itself the same way:
 *
 *   1. placeInitial(): seed a below-the-trigger placement from the trigger's
 *      current rect so the panel mounts.
 *   2. useLayoutEffect measures the panel's real height and flips it above the
 *      trigger when there isn't room below — runs before paint, so no flash.
 *   3. scroll/resize listeners re-measure while open so the panel stays
 *      attached to the trigger and re-flips as available space changes.
 *
 * The left edge is clamped so the panel never overflows the viewport
 * horizontally. Mirrors Ant Design's auto-flip behaviour.
 */
import { useCallback, useEffect, useLayoutEffect, useState, type RefObject } from "react";

export interface PanelPlacement {
  top: number;
  left: number;
  width: number;
}

const GAP = 4;

export function useAnchoredPanel(
  triggerRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLElement | null>,
  open: boolean,
) {
  const [placement, setPlacement] = useState<PanelPlacement | null>(null);

  // Compute the placement from the trigger rect + the panel's measured size.
  // When the panel isn't mounted yet (panelH = 0) it just places below.
  const measure = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const panel = panelRef.current;
    const panelH = panel ? panel.offsetHeight : 0;
    const panelW = panel ? panel.offsetWidth : 0;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    // Place below when there's room, or when below has at least as much room
    // as above (prefer below). Otherwise flip up.
    const placeBelow = spaceBelow >= panelH + GAP || spaceBelow >= spaceAbove;
    const top = placeBelow
      ? rect.bottom + GAP
      : Math.max(GAP, rect.top - GAP - panelH);
    // Clamp left so the panel never overflows the viewport horizontally.
    const left = Math.max(
      GAP,
      Math.min(rect.left, window.innerWidth - panelW - GAP),
    );
    setPlacement({ top, left, width: rect.width });
  }, [triggerRef, panelRef]);

  // Seed an initial below placement synchronously when opening, so the panel
  // mounts; the layout effect below then measures and flips before paint.
  const placeInitial = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPlacement({ top: rect.bottom + GAP, left: rect.left, width: rect.width });
  }, [triggerRef]);

  // After mount (and whenever open toggles), measure the real panel size and
  // apply the flip. useLayoutEffect runs before paint so no flash is visible.
  useLayoutEffect(() => {
    if (!open) return;
    measure();
  }, [open, measure]);

  // Follow the trigger on scroll/resize while open, re-flipping as needed.
  useEffect(() => {
    if (!open) return;
    const handler = () => measure();
    window.addEventListener("scroll", handler, true);
    window.addEventListener("resize", handler);
    return () => {
      window.removeEventListener("scroll", handler, true);
      window.removeEventListener("resize", handler);
    };
  }, [open, measure]);

  return { placement, placeInitial };
}
