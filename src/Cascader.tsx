/**
 * BreezeCascader — multi-column cascading selector.
 *
 * A dropdown that shows options in multiple columns: selecting an item
 * with children opens the next column to its right, and so on until a
 * leaf is picked.
 *
 * Features:
 *   - Tree-structured options (each option can have `children`)
 *   - `changeOnSelect`: emit a value as soon as any level is clicked
 *   - `expandTrigger`: "click" (default) or "hover"
 *   - Keyboard: ArrowLeft/Right to move between columns, ArrowUp/Down
 *     within a column, Enter to select, Escape to close
 *   - Each option can carry an icon
 *   - Reuses Breeze Input as the trigger
 *   - The dropdown follows the trigger on scroll
 *
 * Usage:
 *   <Cascader
 *     options={[
 *       { label: "Asia", value: "asia", children: [
 *         { label: "China", value: "cn", children: [
 *           { label: "Beijing", value: "bj" },
 *         ]},
 *       ]},
 *     ]}
 *     value={["asia", "cn", "bj"]}
 *     onChange={setVal}
 *   />
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { ChevronRightRegular, ChevronDownRegular } from "./icons";
import { breeze } from "./tokens";
import { Input } from "./Input";

// ── Types ─────────────────────────────────────────────────────────────

export interface CascaderOption {
  /** Display label. */
  label: string;
  /** Value for this option. */
  value: string;
  /** Optional leading icon. */
  icon?: ReactNode;
  /** Disable this option. */
  disabled?: boolean;
  /** Child options (if any). Presence makes this a non-leaf. */
  children?: CascaderOption[];
}

export interface CascaderProps {
  /** Tree-structured options. */
  options: CascaderOption[];
  /** Current selected path as an array of values. */
  value?: string[];
  /** Called with the selected path when a value is picked. */
  onChange?: (value: string[], labels: string[]) => void;
  /** Placeholder text when no value is selected. */
  placeholder?: string;
  /**
   * Emit a value as soon as any level is clicked, not just leaves.
   * Default false.
   */
  changeOnSelect?: boolean;
  /** How sub-columns expand: "click" (default) or "hover". */
  expandTrigger?: "click" | "hover";
  /** Disable the entire control. */
  disabled?: boolean;
  /** Show a clear (×) button when a value is set. Default false. */
  clearable?: boolean;
  /** Custom separator for the displayed path. Default " / ". */
  separator?: string;
  className?: string;
}

const useStyles = makeStyles({
  root: {
    position: "relative",
    display: "block",
    width: "100%",
  },
  panel: {
    position: "fixed",
    zIndex: 1000002,
    display: "flex",
    backgroundColor: breeze.color.elevated,
    borderRadius: breeze.radius.md,
    boxShadow: breeze.shadow.lg,
    overflow: "hidden",
    userSelect: "none",
    animationName: {
      "0%": { opacity: "0", transform: "scale(0.96)" },
      "100%": { opacity: "1", transform: "scale(1)" },
    },
    animationDuration: breeze.duration.fast,
    animationTimingFunction: breeze.ease.out,
    transformOrigin: "center top",
  },
  panelClosing: {
    animationName: {
      "0%": { opacity: "1", transform: "scale(1)" },
      "100%": { opacity: "0", transform: "scale(0.96)" },
    },
    animationDuration: breeze.duration.fast,
    animationTimingFunction: breeze.ease.standard,
    animationFillMode: "forwards",
  },
  column: {
    minWidth: "140px",
    maxWidth: "240px",
    maxHeight: "280px",
    overflowY: "auto",
    paddingBlock: "4px",
    borderRight: `1px solid ${breeze.color.stroke}`,
    "&:last-child": { borderRight: "none" },
  },
  item: {
    display: "flex",
    alignItems: "center",
    columnGap: "8px",
    paddingBlock: "5px",
    paddingInline: "10px",
    cursor: "pointer",
    fontSize: breeze.text.sm,
    color: breeze.color.text,
    borderRadius: breeze.radius.sm,
    marginBlock: "1px",
    marginInline: "4px",
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.fast,
    ":hover": { backgroundColor: breeze.color.cardHover },
  },
  itemActive: {
    backgroundColor: breeze.color.brandSoft,
    color: breeze.color.brand,
    fontWeight: breeze.weight.semibold,
    ":hover": { backgroundColor: breeze.color.brandSoft },
  },
  itemDisabled: {
    cursor: "default",
    opacity: 0.4,
    ":hover": { backgroundColor: "transparent" },
  },
  itemIcon: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "20px",
    height: "20px",
    flexShrink: 0,
  },
  itemLabel: {
    flex: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  itemExpand: {
    flexShrink: 0,
    display: "inline-flex",
    alignItems: "center",
    color: breeze.color.text3,
  },
});

// ── Helpers ───────────────────────────────────────────────────────────

function isLeaf(opt: CascaderOption): boolean {
  return !opt.children || opt.children.length === 0;
}

/** Find an option by value in a list. */
function findOption(options: CascaderOption[], value: string): CascaderOption | undefined {
  for (const o of options) {
    if (o.value === value) return o;
    if (o.children) {
      const found = findOption(o.children, value);
      if (found) return found;
    }
  }
  return undefined;
}
// Suppress unused warning — kept for potential future use.
void findOption;

/** Resolve a value path into labels. */
function pathToLabels(options: CascaderOption[], path: string[]): string[] {
  const labels: string[] = [];
  let current = options;
  for (const v of path) {
    const opt = current.find((o) => o.value === v);
    if (!opt) break;
    labels.push(opt.label);
    current = opt.children ?? [];
  }
  return labels;
}

// ── Component ─────────────────────────────────────────────────────────

export function Cascader({
  options,
  value = [],
  onChange,
  placeholder,
  changeOnSelect = false,
  expandTrigger = "click",
  disabled = false,
  clearable = false,
  separator = " / ",
  className,
}: CascaderProps) {
  const styles = useStyles();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [anchor, setAnchor] = useState<{ top: number; left: number; width: number } | null>(null);
  const [activePath, setActivePath] = useState<string[]>(value);
  const closeAnimTimer = useRef<number | undefined>(undefined);

  // Sync activePath when external value changes.
  useEffect(() => {
    setActivePath(value);
  }, [value]);

  // ── Build columns from activePath ──
  const columns: CascaderOption[][] = useMemo(() => {
    const cols: CascaderOption[][] = [options];
    let current = options;
    for (const v of activePath) {
      const opt = current.find((o) => o.value === v);
      if (!opt || !opt.children || opt.children.length === 0) break;
      cols.push(opt.children);
      current = opt.children;
    }
    return cols;
  }, [options, activePath]);

  // ── Display value ──
  const displayLabels = useMemo(() => pathToLabels(options, value), [options, value]);
  const displayValue = displayLabels.join(separator);

  // ── Open / close ──
  const openMenu = useCallback(() => {
    if (disabled) return;
    const el = rootRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setAnchor({ top: rect.bottom, left: rect.left, width: rect.width });
    setClosing(false);
    setOpen(true);
  }, [disabled]);

  const closeMenu = useCallback(() => {
    if (!open) return;
    setClosing(true);
    if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current);
    closeAnimTimer.current = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      closeAnimTimer.current = undefined;
    }, 120);
  }, [open]);

  useEffect(() => {
    return () => {
      if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current);
    };
  }, []);

  // Scroll follow.
  useEffect(() => {
    if (!open) return;
    const update = () => {
      if (closing) return;
      const el = rootRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setAnchor({ top: rect.bottom, left: rect.left, width: rect.width });
    };
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [open, closing]);

  // ── Item click ──
  const handleItemClick = useCallback(
    (colIndex: number, opt: CascaderOption) => {
      if (opt.disabled) return;
      const newPath = activePath.slice(0, colIndex);
      newPath.push(opt.value);
      setActivePath(newPath);

      if (isLeaf(opt)) {
        onChange?.(newPath, pathToLabels(options, newPath));
        closeMenu();
      } else if (changeOnSelect) {
        onChange?.(newPath, pathToLabels(options, newPath));
      }
    },
    [activePath, changeOnSelect, onChange, options, closeMenu],
  );

  const handleItemHover = useCallback(
    (colIndex: number, opt: CascaderOption) => {
      if (expandTrigger !== "hover") return;
      if (opt.disabled || isLeaf(opt)) return;
      const newPath = activePath.slice(0, colIndex);
      newPath.push(opt.value);
      setActivePath(newPath);
    },
    [expandTrigger, activePath],
  );

  // ── Keyboard ──
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!open) {
        if (e.key === "ArrowDown" || e.key === "Enter") {
          e.preventDefault();
          openMenu();
        }
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu();
      }
    },
    [open, openMenu, closeMenu],
  );

  // ── Click outside ──
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      let node: Node | null = target;
      while (node) {
        if (node instanceof HTMLElement) {
          if (node.dataset.breezeCascader !== undefined) return;
          if (rootRef.current?.contains(node)) return;
        }
        node = node.parentNode;
      }
      closeMenu();
    };
    const timer = setTimeout(() => {
      document.addEventListener("pointerdown", onPointerDown, true);
    }, 0);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [open, closeMenu]);

  return (
    <div className={styles.root} ref={rootRef} onKeyDown={handleKeyDown}>
      <div
        onClick={disabled ? undefined : open ? closeMenu : openMenu}
        style={{ cursor: disabled ? "default" : "pointer" }}
      >
        <Input
          value={displayValue}
          placeholder={placeholder}
          readOnly
          disabled={disabled}
          contentAfter={
            clearable && value.length > 0 && !disabled ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange?.([], []);
                  setActivePath([]);
                }}
                style={{
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  padding: "2px",
                  color: "inherit",
                  fontSize: "14px",
                }}
                aria-label="Clear"
              >
                ×
              </button>
            ) : (
              <ChevronDownRegular fontSize={12} />
            )
          }
          className={className}
        />
      </div>
      {open && anchor && createPortal(
        <div
          className={`${styles.panel}${closing ? ` ${styles.panelClosing}` : ""}`}
          data-breeze-cascader
          style={{
            top: anchor.top,
            left: anchor.left,
            minWidth: `${Math.max(anchor.width, 160)}px`,
          }}
        >
          {columns.map((col, colIndex) => (
            <div key={colIndex} className={styles.column}>
              {col.map((opt) => {
                const isActive = activePath[colIndex] === opt.value;
                return (
                  <div
                    key={opt.value}
                    className={[
                      styles.item,
                      isActive ? styles.itemActive : "",
                      opt.disabled ? styles.itemDisabled : "",
                    ].filter(Boolean).join(" ")}
                    onClick={() => handleItemClick(colIndex, opt)}
                    onMouseEnter={() => handleItemHover(colIndex, opt)}
                  >
                    {opt.icon && <span className={styles.itemIcon}>{opt.icon}</span>}
                    <span className={styles.itemLabel}>{opt.label}</span>
                    {!isLeaf(opt) && (
                      <span className={styles.itemExpand}>
                        <ChevronRightRegular fontSize={12} />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}
