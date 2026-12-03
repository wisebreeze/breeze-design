/**
 * BreezeDndProvider — shared drag-and-drop context for cross-list reordering.
 *
 * Wraps the app (or a subtree) and coordinates pointer-based drag operations
 * across all registered drop zones (List and Table components). Inspired by
 * dnd-kit's DndContext: a single source of truth for the active drag, with
 * drop zones registering their DOM roots so the provider can hit-test
 * against all of them on every pointermove.
 *
 * Architecture:
 *   - DndProvider holds: active drag (item + source list id), current drop
 *     target (list id + row key + position), and a registry of drop zones.
 *   - Each drop zone (List) calls useDndContext() to register its scroll
 *     container ref + a callback to resolve a row's rect by key. The List
 *     reads `activeDrag` and `dropTarget` from context to render its own
 *     drag-opacity and drop-indicator styles.
 *   - Pointer listeners live on the provider (one set for the whole tree).
 *     On pointerdown inside a registered zone, the provider records the
 *     candidate; on pointermove past the threshold it activates the drag,
 *     clones a ghost, and hit-tests across all registered zones; on
 *     pointerup it fires the target zone's onDrop.
 *
 * Usage:
 *   <DndProvider>
 *     <List id="todo" draggable items={todos} onDrop={...} />
 *     <List id="done" draggable items={done} onDrop={...} />
 *   </DndProvider>
 *
 * The onDrop callback receives { sourceListId, targetListId, dragItem,
 * targetItem, dropPosition }, so the caller can distinguish same-list
 * reordering from cross-list moves.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";

// ── Types ─────────────────────────────────────────────────────────────

/** A registered drop zone. List components create one of these on mount. */
export interface DndDropZone {
  /** Unique id for this zone (e.g. the List's `id` prop). */
  id: string;
  /** Ref to the scroll container DOM element. Used for hit-testing + auto-scroll. */
  el: React.RefObject<HTMLDivElement | null>;
  /** Whether this zone lays items out horizontally. */
  horizontal: boolean;
  /** Resolve the ListItem data for a row key within this zone. */
  getItem: (key: string) => { key: string; data: unknown } | null;
  /** Called when a drag ends with this zone as the target. */
  onDrop: (info: DndDropInfo) => void;
}

export interface DndDropInfo {
  sourceListId: string;
  targetListId: string;
  dragItem: { key: string; data: unknown };
  targetItem: { key: string; data: unknown };
  dropPosition: "before" | "after";
}

export interface DndActiveDrag {
  listId: string;
  rowKey: string;
}

export interface DndDropTarget {
  listId: string;
  rowKey: string;
  pos: "before" | "after";
}

export interface DndDragCandidate {
  listId: string;
  rowKey: string;
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
  sourceEl: HTMLElement;
}

interface DndContextValue {
  /** The active drag, or null when idle. */
  activeDrag: DndActiveDrag | null;
  /** The current drop target, or null when not hovering a droppable row. */
  dropTarget: DndDropTarget | null;
  /** Register a drop zone. Returns an unregister function. */
  register: (zone: DndDropZone) => () => void;
  /** Begin a drag candidate from a pointerdown inside a zone. */
  startDragCandidate: (candidate: DndDragCandidate) => void;
}

const DndContext = createContext<DndContextValue | null>(null);

// ── Constants ─────────────────────────────────────────────────────────

const DRAG_THRESHOLD = 5;
const AUTO_SCROLL_EDGE = 40;
const AUTO_SCROLL_SPEED = 8;

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  ghost: {
    position: "fixed",
    left: "0",
    top: "0",
    pointerEvents: "none",
    zIndex: "9999",
    opacity: "0.85",
    boxShadow: breeze.shadow.lg,
    borderRadius: breeze.radius.sm,
    overflow: "hidden",
  },
});

// ── Provider ──────────────────────────────────────────────────────────

export interface DndProviderProps {
  children: ReactNode;
}

export function DndProvider({ children }: DndProviderProps) {
  const styles = useStyles();
  const zonesRef = useRef<Map<string, DndDropZone>>(new Map());
  const [activeDrag, setActiveDrag] = useState<DndActiveDrag | null>(null);
  const [dropTarget, setDropTarget] = useState<DndDropTarget | null>(null);

  // The pending drag candidate (before the threshold is crossed).
  const candidateRef = useRef<{
    listId: string;
    rowKey: string;
    startX: number;
    startY: number;
    offsetX: number;
    offsetY: number;
    sourceEl: HTMLElement;
    active: boolean;
    ghostEl: HTMLElement | null;
    autoScrollRaf: number;
  } | null>(null);

  // ── Register / unregister drop zones ──
  const register = useCallback((zone: DndDropZone) => {
    zonesRef.current.set(zone.id, zone);
    return () => {
      zonesRef.current.delete(zone.id);
    };
  }, []);

  // ── Start a drag candidate (called on pointerdown in a List row) ──
  const startDragCandidate = useCallback((candidate: DndDragCandidate) => {
    candidateRef.current = {
      listId: candidate.listId,
      rowKey: candidate.rowKey,
      startX: candidate.startX,
      startY: candidate.startY,
      offsetX: candidate.offsetX,
      offsetY: candidate.offsetY,
      sourceEl: candidate.sourceEl,
      active: false,
      ghostEl: null,
      autoScrollRaf: 0,
    };
  }, []);

  // ── Cleanup ──
  const cleanup = useCallback(() => {
    const c = candidateRef.current;
    if (c?.ghostEl) c.ghostEl.remove();
    if (c?.autoScrollRaf) cancelAnimationFrame(c.autoScrollRaf);
    candidateRef.current = null;
    setActiveDrag(null);
    setDropTarget(null);
    document.body.style.userSelect = "";
  }, []);

  useEffect(() => {
    return () => {
      const c = candidateRef.current;
      if (c?.ghostEl) c.ghostEl.remove();
      if (c?.autoScrollRaf) cancelAnimationFrame(c.autoScrollRaf);
    };
  }, []);

  // ── Auto-scroll helper ──
  const startAutoScroll = useCallback((zone: DndDropZone | undefined, dir: 0 | 1 | -1) => {
    const c = candidateRef.current;
    if (!c || dir === 0) {
      if (c?.autoScrollRaf) cancelAnimationFrame(c.autoScrollRaf);
      if (c) c.autoScrollRaf = 0;
      return;
    }
    if (!zone) return;
    const el = zone.el.current;
    if (!el) return;
    const horizontal = zone.horizontal;
    const step = () => {
      const d = candidateRef.current;
      if (!d || !d.active) return;
      const e = zone.el.current;
      if (!e) return;
      if (horizontal) {
        e.scrollLeft += dir * AUTO_SCROLL_SPEED;
      } else {
        e.scrollTop += dir * AUTO_SCROLL_SPEED;
      }
      d.autoScrollRaf = requestAnimationFrame(step);
    };
    if (c.autoScrollRaf) cancelAnimationFrame(c.autoScrollRaf);
    c.autoScrollRaf = requestAnimationFrame(step);
  }, []);

  // ── Hit-test: find the drop zone + row under the pointer ──
  const hitTest = useCallback(
    (clientX: number, clientY: number): { zone: DndDropZone; rowKey: string; pos: "before" | "after" } | null => {
      const targetEl = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
      if (!targetEl) return null;
      const rowEl = targetEl.closest("[data-row-key]") as HTMLElement | null;
      if (!rowEl) return null;
      const rowKey = rowEl.dataset.rowKey;
      if (!rowKey) return null;

      // Find which registered zone contains this row element.
      for (const zone of zonesRef.current.values()) {
        const zoneEl = zone.el.current;
        if (!zoneEl || !zoneEl.contains(rowEl)) continue;
        const c = candidateRef.current;
        // Skip the source row itself (can't drop onto self).
        if (c && c.listId === zone.id && c.rowKey === rowKey) return null;
        const rect = rowEl.getBoundingClientRect();
        const pos: "before" | "after" = zone.horizontal
          ? clientX - rect.left < rect.width / 2 ? "before" : "after"
          : clientY - rect.top < rect.height / 2 ? "before" : "after";
        return { zone, rowKey, pos };
      }
      return null;
    },
    [],
  );

  // ── Global pointer listeners ──
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const c = candidateRef.current;
      if (!c) return;

      const dx = e.clientX - c.startX;
      const dy = e.clientY - c.startY;

      // Activate drag once threshold is crossed.
      if (!c.active) {
        if (Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) {
          return;
        }
        c.active = true;
        setActiveDrag({ listId: c.listId, rowKey: c.rowKey });
        document.body.style.userSelect = "none";

        // Clone the source row into a floating ghost.
        const ghost = c.sourceEl.cloneNode(true) as HTMLElement;
        const rect = c.sourceEl.getBoundingClientRect();

        // <tr> elements don't render outside a <table>, so wrap the clone
        // in a table+tbody. This lets the DnD provider work with Table rows
        // the same way it works with List divs.
        if (c.sourceEl.tagName === "TR") {
          const wrapTable = document.createElement("table");
          const wrapBody = document.createElement("tbody");
          wrapBody.appendChild(ghost);
          wrapTable.appendChild(wrapBody);
          wrapTable.className = styles.ghost;
          wrapTable.style.width = `${rect.width}px`;
          wrapTable.style.borderCollapse = "collapse";
          document.body.appendChild(wrapTable);
          c.ghostEl = wrapTable;
        } else {
          ghost.className = styles.ghost;
          ghost.style.width = `${rect.width}px`;
          ghost.style.height = `${rect.height}px`;
          document.body.appendChild(ghost);
          c.ghostEl = ghost;
        }
      }

      // Move the ghost.
      if (c.ghostEl) {
        c.ghostEl.style.transform = `translate(${e.clientX - c.offsetX}px, ${e.clientY - c.offsetY}px)`;
      }

      // Hit-test across all registered zones.
      const hit = hitTest(e.clientX, e.clientY);
      if (hit) {
        setDropTarget((prev) =>
          prev && prev.listId === hit.zone.id && prev.rowKey === hit.rowKey && prev.pos === hit.pos
            ? prev
            : { listId: hit.zone.id, rowKey: hit.rowKey, pos: hit.pos },
        );
      } else {
        setDropTarget(null);
      }

      // Auto-scroll the source zone near its edges.
      const sourceZone = zonesRef.current.get(c.listId);
      const el = sourceZone?.el.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        let dir: 0 | 1 | -1 = 0;
        if (sourceZone!.horizontal) {
          if (e.clientX < rect.left + AUTO_SCROLL_EDGE) dir = -1;
          else if (e.clientX > rect.right - AUTO_SCROLL_EDGE) dir = 1;
        } else {
          if (e.clientY < rect.top + AUTO_SCROLL_EDGE) dir = -1;
          else if (e.clientY > rect.bottom - AUTO_SCROLL_EDGE) dir = 1;
        }
        startAutoScroll(sourceZone, dir);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const c = candidateRef.current;
      if (!c) return;

      if (c.active) {
        const hit = hitTest(e.clientX, e.clientY);
        if (hit) {
          const sourceZone = zonesRef.current.get(c.listId);
          if (sourceZone) {
            const dragItem = sourceZone.getItem(c.rowKey);
            const targetItem = hit.zone.getItem(hit.rowKey);
            if (dragItem && targetItem) {
              hit.zone.onDrop({
                sourceListId: c.listId,
                targetListId: hit.zone.id,
                dragItem,
                targetItem,
                dropPosition: hit.pos,
              });
            }
          }
        }
      }

      cleanup();
    };

    const onPointerCancel = () => {
      cleanup();
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
    };
  }, [hitTest, cleanup, startAutoScroll, styles.ghost]);

  const value = useMemo<DndContextValue>(
    () => ({
      activeDrag,
      dropTarget,
      register,
      startDragCandidate,
    }),
    [activeDrag, dropTarget, register, startDragCandidate],
  );

  return <DndContext.Provider value={value}>{children}</DndContext.Provider>;
}

// ── Hook ──────────────────────────────────────────────────────────────

/**
 * Access the DnD context. Returns null when no <DndProvider> is present,
 * so consumers (like List) can fall back to standalone behavior without
 * throwing.
 */
export function useDndContext(): DndContextValue | null {
  return useContext(DndContext);
}
