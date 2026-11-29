/**
 * BreezeContextMenu — a declarative right-click menu bound to a wrapper
 * element.
 *
 * Wrap any content with <ContextMenu> and right-clicking inside it shows
 * a Breeze Menu at the cursor position. Unlike the global TextContextMenu
 * which intercepts every contextmenu event on the document, this component
 * only listens on its own subtree, so the menu is scoped to exactly where
 * you place it.
 *
 * Usage:
 *   <ContextMenu items={[...]}>
 *     <div>Some selectable text</div>
 *   </ContextMenu>
 *
 * If no `items` prop is passed, a default text-editing menu (Cut / Copy /
 * Paste / Select All) is provided — matching the old TextContextMenu
 * behaviour but scoped to the wrapper.
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  ClipboardRegular,
  ClipboardPasteRegular,
  CutRegular,
  SelectAllOnRegular,
  ArrowUndoRegular,
  ArrowRedoRegular,
} from "@fluentui/react-icons";
import { Menu, type MenuItem } from "./Menu";

/**
 * Labels for the default text-editing menu.
 *
 * The component ships with English defaults. Consumers that need a different
 * language pass a `defaultLabels` prop to override one or more keys; any key
 * not provided falls back to English.
 */
export interface ContextMenuDefaultLabels {
  undo?: string;
  redo?: string;
  cut?: string;
  copy?: string;
  paste?: string;
  selectAll?: string;
}

/** English defaults for the built-in text-editing menu. */
const DEFAULT_LABELS: Required<ContextMenuDefaultLabels> = {
  undo: "Undo",
  redo: "Redo",
  cut: "Cut",
  copy: "Copy",
  paste: "Paste",
  selectAll: "Select all",
};

export interface ContextMenuProps {
  /** Menu items. If omitted, a default text-editing menu is used. */
  items?: MenuItem[];
  /**
   * Labels for the default text-editing menu (Undo / Redo / Cut / Copy /
   * Paste / Select All). Only consulted when `items` is not provided.
   * Pass translated strings here; any omitted key falls back to English.
   */
  defaultLabels?: ContextMenuDefaultLabels;
  /** The content whose subtree triggers the context menu. */
  children: ReactNode;
  /** Disable the context menu entirely (e.g. on read-only views). */
  disabled?: boolean;
  className?: string;
}

/**
 * Default text-editing menu items (Undo / Redo / Cut / Copy / Paste / Select All).
 * Labels come from `defaultLabels` (English by default).
 */
function useDefaultItems(
  dismiss: () => void,
  labels: Required<ContextMenuDefaultLabels>,
): MenuItem[] {
  return [
    {
      key: "undo",
      icon: <ArrowUndoRegular />,
      label: labels.undo,
      shortcut: "Ctrl+Z",
      onClick: () => {
        document.execCommand("undo");
        dismiss();
      },
    },
    {
      key: "redo",
      icon: <ArrowRedoRegular />,
      label: labels.redo,
      shortcut: "Ctrl+Y",
      onClick: () => {
        document.execCommand("redo");
        dismiss();
      },
    },
    { key: "divider1", type: "divider" },
    {
      key: "cut",
      icon: <CutRegular />,
      label: labels.cut,
      shortcut: "Ctrl+X",
      onClick: () => {
        document.execCommand("cut");
        dismiss();
      },
    },
    {
      key: "copy",
      icon: <ClipboardRegular />,
      label: labels.copy,
      shortcut: "Ctrl+C",
      onClick: () => {
        document.execCommand("copy");
        dismiss();
      },
    },
    {
      key: "paste",
      icon: <ClipboardPasteRegular />,
      label: labels.paste,
      shortcut: "Ctrl+V",
      onClick: () => {
        document.execCommand("paste");
        dismiss();
      },
    },
    { key: "divider2", type: "divider" },
    {
      key: "selectAll",
      icon: <SelectAllOnRegular />,
      label: labels.selectAll,
      shortcut: "Ctrl+A",
      onClick: () => {
        document.execCommand("selectAll");
        dismiss();
      },
    },
  ];
}

export function ContextMenu({
  items,
  defaultLabels,
  children,
  disabled,
  className,
}: ContextMenuProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<{ top: number; left: number } | null>(null);
  const [closing, setClosing] = useState(false);

  const dismiss = useCallback(() => {
    setClosing(true);
    setTimeout(() => {
      setAnchor(null);
      setClosing(false);
    }, 120);
  }, []);

  // Merge consumer-provided labels with English defaults.
  const labels: Required<ContextMenuDefaultLabels> = {
    ...DEFAULT_LABELS,
    ...defaultLabels,
  };

  // Default text-editing items.
  const defaultItems = useDefaultItems(dismiss, labels);
  const effectiveItems = items ?? defaultItems;

  useEffect(() => {
    if (disabled) return;
    const el = wrapRef.current;
    if (!el) return;

    const onContextMenu = (e: MouseEvent) => {
      // Only intercept right-clicks that originate inside this wrapper.
      // The event bubbles up from the clicked element; check that the
      // target is a descendant of (or is) the wrapper.
      const target = e.target as Node | null;
      if (!target || !el.contains(target)) return;

      e.preventDefault();
      e.stopPropagation();

      setClosing(false);
      setAnchor({ top: e.clientY, left: e.clientX });
    };

    el.addEventListener("contextmenu", onContextMenu);
    return () => el.removeEventListener("contextmenu", onContextMenu);
  }, [disabled]);

  // Close on Escape or any click outside the menu.
  useEffect(() => {
    if (!anchor) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    const onDown = (e: PointerEvent) => {
      // Right-click (button 2) is handled by the contextmenu listener,
      // which repositions the menu. Letting pointerdown dismiss here
      // would close the menu before contextmenu can reopen it.
      if (e.button === 2) return;
      dismiss();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [anchor, dismiss]);

  return (
    <>
      <div ref={wrapRef} className={className}>
        {children}
      </div>
      {anchor && createPortal(
        <Menu
          items={effectiveItems}
          anchor={anchor}
          onDismiss={dismiss}
          closing={closing}
          minWidth={180}
        />,
        document.body,
      )}
    </>
  );
}
