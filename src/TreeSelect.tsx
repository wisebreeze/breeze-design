/**
 * BreezeTreeSelect — tree-structured dropdown selector.
 *
 * Built on the same trigger visual style as Breeze Select (filled / outline /
 * underline × small / medium / large × status colors), but the dropdown
 * renders a collapsible tree instead of a flat list. Supports:
 *
 *   - Single selection (default)
 *   - Multiple selection (multiple — click to toggle, no checkbox)
 *   - Checkable mode (treeCheckable — checkbox with parent-child linkage)
 *   - showCheckedStrategy: "showAll" | "showParent" | "showChild"
 *   - Expandable / collapsible nodes
 *   - treeDefaultExpandAll / treeDefaultExpandedKeys / treeExpandedKeys
 *   - Searchable (showSearch — filters tree, auto-expands matching ancestors)
 *   - allowClear, disabled, loading, readOnly
 *   - treeLine — connecting lines between levels
 *   - labelInValue — onChange receives { value, label } instead of raw value
 *   - treeNodeLabelProp — which field to use as the display label (default "title")
 *   - Custom node / label / tag rendering
 *   - Keyboard navigation (ArrowUp / Down / Left / Right / Enter / Escape)
 *
 * The dropdown is a custom tree rendering (not the flat Menu) portalled to
 * document.body, with the same positioning + click-outside + closing
 * animation patterns as Select.
 *
 * Usage:
 *   <TreeSelect
 *     treeData={[{ value: "a", title: "Apple", children: [...] }]}
 *     defaultValue="a"
 *     onChange={(v) => console.log(v)}
 *   />
 */

import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import {
  ChevronDownRegular,
  ChevronRightRegular,
  CheckmarkRegular,
  DismissRegular,
  SpinnerRegular,
} from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export interface TreeSelectNode {
  /** Unique value for this node. */
  value: string;
  /** Display label. */
  title: ReactNode;
  /** Child nodes. */
  children?: TreeSelectNode[];
  /** Disable this node (greyed out, not selectable). */
  disabled?: boolean;
  /** Disable the checkbox only (checkable mode). Node is still selectable. */
  disableCheckbox?: boolean;
  /** Whether this node is selectable. Default true. When false, clicking the
   *  label only toggles expand/collapse. */
  selectable?: boolean;
  /** Leading icon. */
  icon?: ReactNode;
  /** Whether this node is a leaf (no children). Inferred from `children`. */
  isLeaf?: boolean;
}

export type TreeSelectSize = "small" | "medium" | "large";
export type TreeSelectAppearance = "filled" | "outline" | "underline" | "none";
export type TreeSelectStatus = "default" | "success" | "warning" | "error";
export type ShowCheckedStrategy = "showAll" | "showParent" | "showChild";

export interface LabelInValue {
  value: string;
  label: ReactNode;
}

export interface TreeSelectProps {
  /** Tree data. */
  treeData: TreeSelectNode[];
  /** Current value (controlled). string for single, string[] for multiple/checkable. */
  value?: string | string[];
  /** Initial value (uncontrolled). */
  defaultValue?: string | string[];
  /** Fired when the selection changes. */
  onChange?: (
    value: string | string[],
    labelList: ReactNode[] | LabelInValue[],
  ) => void;
  /** Multiple selection (click to toggle, no checkbox). */
  multiple?: boolean;
  /** Checkable mode (checkbox with parent-child linkage). */
  treeCheckable?: boolean;
  /** Strategy for reporting checked values in checkable mode. Default "showAll". */
  showCheckedStrategy?: ShowCheckedStrategy;
  /** When parent and child both checked, only parent counts (checkable mode). */
  treeCheckStrictly?: boolean;
  /** Searchable. The trigger becomes an editable input. */
  showSearch?: boolean;
  /** Clearable — shows a × button. */
  allowClear?: boolean;
  /** Disabled state. */
  disabled?: boolean;
  /** Read-only (cannot open dropdown). */
  readOnly?: boolean;
  /** Loading state — shows a spinner. */
  loading?: boolean;
  /** Placeholder text. Default "Please select". */
  placeholder?: ReactNode;
  /** Expand all nodes by default. */
  treeDefaultExpandAll?: boolean;
  /** Default expanded keys (uncontrolled). */
  treeDefaultExpandedKeys?: string[];
  /** Controlled expanded keys. */
  treeExpandedKeys?: string[];
  /** Fired when expanded keys change. */
  onTreeExpand?: (keys: string[]) => void;
  /** Show connecting lines between tree levels. */
  treeLine?: boolean;
  /** Return { value, label } objects instead of raw values. */
  labelInValue?: boolean;
  /** Which field to use as the display label. Default "title". */
  treeNodeLabelProp?: "title";
  /** Max visible tags before showing "+N". Multiple/checkable mode. */
  maxTagCount?: number;
  /** Max tag text length before truncation. */
  maxTagTextLength?: number;
  /** Custom not-found content. */
  notFoundContent?: ReactNode;
  /** Fired when the search text changes. */
  onSearch?: (value: string) => void;
  /** Custom filter function. Default: case-insensitive substring on title. */
  filterTreeNode?: (input: string, node: TreeSelectNode) => boolean;
  /** Fired when the dropdown visibility changes. */
  onDropdownVisibleChange?: (open: boolean) => void;
  /** Fired on focus. */
  onFocus?: () => void;
  /** Fired on blur. */
  onBlur?: () => void;
  /** Size preset. Default "medium". */
  size?: TreeSelectSize;
  /** Visual style. Default "filled". */
  appearance?: TreeSelectAppearance;
  /** Validation status. */
  status?: TreeSelectStatus;
  /** Leading icon / text in the trigger. */
  prefix?: ReactNode;
  /** Custom suffix icon (replaces the chevron). */
  suffixIcon?: ReactNode;
  /** Custom clear icon. */
  clearIcon?: ReactNode;
  /** Custom switcher (expand/collapse) icon. Receives { expanded, isLeaf }. */
  switcherIcon?: (info: { expanded: boolean; isLeaf: boolean }) => ReactNode;
  /** Custom tree node rendering. */
  treeNodeRender?: (node: TreeSelectNode, state: { selected: boolean; checked: boolean }) => ReactNode;
  /** Custom tag rendering (multiple/checkable). */
  tagRender?: (node: TreeSelectNode, onClose: () => void) => ReactNode;
  /** Custom label rendering (single mode). */
  labelRender?: (node: TreeSelectNode) => ReactNode;
  /** Max dropdown height in px. Default 256. */
  listHeight?: number;
  style?: CSSProperties;
  className?: string;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  // ── Trigger (mirrors Breeze Select) ─────────────────────────────────
  root: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    width: "100%",
    minWidth: "0",
    minHeight: "32px",
    borderRadius: breeze.radius.md,
    transitionProperty: "background-color, border-color, box-shadow",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    cursor: "pointer",
    boxSizing: "border-box",
  },
  rootSmall: { minHeight: "28px" },
  rootLarge: { minHeight: "40px" },

  filled: {
    backgroundColor: breeze.color.surface2,
    border: "1px solid transparent",
    ":hover": { backgroundColor: breeze.color.cardHover },
  },
  outline: {
    backgroundColor: "transparent",
    border: `1px solid ${breeze.color.stroke}`,
    ":hover": { border: `1px solid ${breeze.color.text3}` },
  },
  underline: {
    backgroundColor: "transparent",
    border: "none",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    borderRadius: 0,
    ":hover": { borderBottom: `1px solid ${breeze.color.text3}` },
  },
  none: {
    backgroundColor: "transparent",
    border: "none",
  },

  statusSuccess: {},
  statusWarning: {},
  statusError: {},
  focused: {},
  disabled: {
    cursor: "not-allowed",
    opacity: 0.5,
    pointerEvents: "none",
  },

  prefix: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    color: breeze.color.text3,
    paddingLeft: "8px",
  },
  prefixSmall: { paddingLeft: "8px" },
  prefixLarge: { paddingLeft: "12px" },

  selection: {
    flex: "1",
    minWidth: "0",
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "4px",
    paddingInline: "12px",
    minHeight: "100%",
  },
  selectionSmall: { paddingInline: "8px" },
  selectionLarge: { paddingInline: "16px" },

  label: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    color: breeze.color.text,
    fontSize: breeze.text.sm,
    lineHeight: "20px",
    flex: "1",
    minWidth: "0",
  },
  labelLarge: { fontSize: breeze.text.base },
  placeholder: {
    color: breeze.color.text3,
    userSelect: "none",
  },

  searchInput: {
    flex: "1",
    minWidth: "20px",
    border: "none",
    outline: "none",
    backgroundColor: "transparent",
    color: breeze.color.text,
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    lineHeight: "20px",
    padding: 0,
    margin: 0,
    "::placeholder": { color: breeze.color.text3 },
  },
  searchInputLarge: { fontSize: breeze.text.base },

  tag: {
    display: "inline-flex",
    alignItems: "center",
    gap: "2px",
    maxWidth: "100%",
    paddingInline: "6px",
    height: "20px",
    borderRadius: breeze.radius.sm,
    backgroundColor: breeze.color.surface2,
    border: `1px solid ${breeze.color.stroke}`,
    color: breeze.color.text,
    fontSize: breeze.text.xs,
    lineHeight: "1",
    whiteSpace: "nowrap",
    flexShrink: 0,
  },
  tagText: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  tagClose: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "14px",
    height: "14px",
    border: "none",
    backgroundColor: "transparent",
    color: breeze.color.text3,
    cursor: "pointer",
    padding: 0,
    borderRadius: breeze.radius.sm,
    ":hover": { color: breeze.color.text, backgroundColor: breeze.color.cardHover },
    flexShrink: 0,
  },
  tagOverflow: {
    display: "inline-flex",
    alignItems: "center",
    height: "20px",
    paddingInline: "4px",
    color: breeze.color.text2,
    fontSize: breeze.text.xs,
    flexShrink: 0,
  },

  actions: {
    display: "flex",
    alignItems: "center",
    gap: "2px",
    flexShrink: 0,
    paddingRight: "8px",
    color: breeze.color.text3,
  },
  actionsSmall: { paddingRight: "8px" },
  actionsLarge: { paddingRight: "12px" },
  actionBtn: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "16px",
    height: "16px",
    border: "none",
    backgroundColor: "transparent",
    color: breeze.color.text3,
    cursor: "pointer",
    padding: 0,
    ":hover": { color: breeze.color.text },
    flexShrink: 0,
  },
  chevron: {
    transitionProperty: "transform",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
  },
  chevronOpen: {
    transform: "rotate(180deg)",
  },
  spin: {
    animationName: {
      from: { transform: "rotate(0deg)" },
      to: { transform: "rotate(360deg)" },
    },
    animationDuration: "0.8s",
    animationIterationCount: "infinite",
    animationTimingFunction: "linear",
  },

  // ── Dropdown (tree) ─────────────────────────────────────────────────
  dropdown: {
    position: "fixed",
    backgroundColor: breeze.color.elevated,
    border: `1px solid ${breeze.color.stroke}`,
    borderRadius: breeze.radius.md,
    boxShadow: breeze.shadow.lg,
    overflow: "hidden",
    zIndex: 1000002,
    animationName: {
      from: { opacity: "0", transform: "scaleY(0.96) translateY(-4px)" },
      to: { opacity: "1", transform: "scaleY(1) translateY(0)" },
    },
    animationDuration: breeze.duration.fast,
    animationTimingFunction: breeze.ease.out,
    transformOrigin: "top",
  },
  dropdownClosing: {
    animationName: {
      from: { opacity: "1", transform: "scaleY(1) translateY(0)" },
      to: { opacity: "0", transform: "scaleY(0.96) translateY(-4px)" },
    },
  },
  dropdownBody: {
    overflowY: "auto",
    overflowX: "hidden",
    padding: "4px",
  },
  empty: {
    padding: "16px 12px",
    color: breeze.color.text3,
    fontSize: breeze.text.sm,
    textAlign: "center",
  },

  // ── Tree node ───────────────────────────────────────────────────────
  node: {
    display: "flex",
    alignItems: "center",
    height: "28px",
    borderRadius: breeze.radius.sm,
    cursor: "pointer",
    color: breeze.color.text,
    fontSize: breeze.text.sm,
    lineHeight: "20px",
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.fast,
    userSelect: "none",
    ":hover": { backgroundColor: breeze.color.cardHover },
  },
  nodeDisabled: {
    color: breeze.color.text3,
    cursor: "not-allowed",
    ":hover": { backgroundColor: "transparent" },
  },
  nodeActive: {
    backgroundColor: breeze.color.brandSoft,
  },
  nodeSelected: {
    color: breeze.color.brand,
    fontWeight: breeze.weight.medium,
  },

  // Indent + lines
  indent: {
    flexShrink: 0,
    position: "relative",
    height: "100%",
  },
  indentUnit: {
    display: "inline-block",
    width: "20px",
    height: "100%",
    position: "relative",
  },
  line: {
    position: "absolute",
    left: "9px",
    top: 0,
    bottom: 0,
    width: "0",
    borderLeft: `1px solid ${breeze.color.stroke}`,
  },
  lineLast: {
    height: "50%",
  },

  // Switcher (expand/collapse icon)
  switcher: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "20px",
    height: "100%",
    flexShrink: 0,
    color: breeze.color.text3,
    transitionProperty: "transform",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
  },
  switcherOpen: {
    transform: "rotate(90deg)",
  },
  switcherLeaf: {
    width: "20px",
  },

  // Checkbox
  checkbox: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "16px",
    height: "16px",
    margin: "0 4px 0 2px",
    borderRadius: breeze.radius.sm,
    border: `1px solid ${breeze.color.strokeStrong}`,
    flexShrink: 0,
    transitionProperty: "background-color, border-color",
    transitionDuration: breeze.duration.fast,
    cursor: "pointer",
  },
  checkboxChecked: {
    backgroundColor: breeze.color.brand,
    border: `1px solid ${breeze.color.brand}`,
    color: breeze.color.textOnBrand,
  },
  checkboxIndeterminate: {
    backgroundColor: breeze.color.brand,
    border: `1px solid ${breeze.color.brand}`,
    color: breeze.color.textOnBrand,
  },
  checkboxDisabled: {
    opacity: 0.4,
    cursor: "not-allowed",
  },

  // Node content
  nodeIcon: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    marginInline: "2px",
    color: breeze.color.text3,
  },
  nodeTitle: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    flex: "1",
    minWidth: "0",
    paddingInline: "4px",
  },
});

// ── Tree utilities ────────────────────────────────────────────────────

interface FlatNode {
  node: TreeSelectNode;
  level: number;
  parentValue: string | null;
  /** All ancestor values (root → immediate parent). */
  path: string[];
  isLeaf: boolean;
  /** Index in the flattened visible list. */
  index: number;
}

/** Flatten the tree into a visible-node list (respecting expanded keys). */
function flattenTree(
  treeData: TreeSelectNode[],
  expandedKeys: Set<string>,
  filterFn?: (n: TreeSelectNode) => boolean,
): FlatNode[] {
  const result: FlatNode[] = [];
  let index = 0;

  function walk(nodes: TreeSelectNode[], level: number, path: string[], parentValue: string | null) {
    for (const node of nodes) {
      const isLeaf = !node.children || node.children.length === 0;
      const flat: FlatNode = {
        node,
        level,
        parentValue,
        path: [...path],
        isLeaf,
        index: index++,
      };

      if (filterFn) {
        // In filter mode: include node if it matches OR any descendant matches.
        // We need to walk children first to know.
        const childMatches: TreeSelectNode[] = [];
        if (node.children) {
          for (const child of node.children) {
            const sub = collectMatches(child, filterFn);
            childMatches.push(...sub);
          }
        }
        const selfMatch = filterFn(node);
        if (selfMatch || childMatches.length > 0) {
          result.push(flat);
          // Auto-expand children when filtering
          if (node.children && childMatches.length > 0) {
            walk(childMatches.length > 0 ? node.children : [], level + 1, [...path, node.value], node.value);
          }
        }
      } else {
        result.push(flat);
        if (!isLeaf && expandedKeys.has(node.value)) {
          walk(node.children!, level + 1, [...path, node.value], node.value);
        }
      }
    }
  }

  walk(treeData, 0, [], null);
  return result;
}

/** Collect all nodes (including descendants) that match the filter. */
function collectMatches(node: TreeSelectNode, filterFn: (n: TreeSelectNode) => boolean): TreeSelectNode[] {
  const result: TreeSelectNode[] = [];
  if (filterFn(node)) result.push(node);
  if (node.children) {
    for (const child of node.children) {
      result.push(...collectMatches(child, filterFn));
    }
  }
  return result;
}

/** Build a map from value → node (flattened, all nodes). */
function buildNodeMap(treeData: TreeSelectNode[]): Map<string, TreeSelectNode> {
  const map = new Map<string, TreeSelectNode>();
  function walk(nodes: TreeSelectNode[]) {
    for (const n of nodes) {
      map.set(n.value, n);
      if (n.children) walk(n.children);
    }
  }
  walk(treeData);
  return map;
}

/** Get all leaf values in the subtree rooted at `node`. */
function getLeafValues(node: TreeSelectNode): string[] {
  if (!node.children || node.children.length === 0) return [node.value];
  return node.children.flatMap(getLeafValues);
}

/** Get all descendant values (including self). */
function getDescendantValues(node: TreeSelectNode): string[] {
  const result = [node.value];
  if (node.children) {
    for (const child of node.children) {
      result.push(...getDescendantValues(child));
    }
  }
  return result;
}

/** Get all values in the subtree (including self) that are checkable. */
function getCheckableValues(node: TreeSelectNode): string[] {
  const result: string[] = [];
  if (!node.disableCheckbox && !node.disabled) result.push(node.value);
  if (node.children) {
    for (const child of node.children) {
      result.push(...getCheckableValues(child));
    }
  }
  return result;
}

/** Default filter: case-insensitive substring on title. */
function defaultFilterTreeNode(input: string, node: TreeSelectNode): boolean {
  if (!input) return true;
  const title = typeof node.title === "string" ? node.title : String(node.title ?? "");
  return title.toLowerCase().includes(input.toLowerCase());
}

// ── Component ─────────────────────────────────────────────────────────

export const TreeSelect = forwardRef<HTMLDivElement, TreeSelectProps>(
  function TreeSelect(
    {
      treeData,
      value: valueProp,
      defaultValue,
      onChange,
      multiple = false,
      treeCheckable = false,
      showCheckedStrategy = "showAll",
      treeCheckStrictly = false,
      showSearch = false,
      allowClear = false,
      disabled = false,
      readOnly = false,
      loading = false,
      placeholder = "Please select",
      treeDefaultExpandAll = false,
      treeDefaultExpandedKeys,
      treeExpandedKeys: expandedKeysProp,
      onTreeExpand,
      treeLine = false,
      labelInValue = false,
      treeNodeLabelProp = "title",
      maxTagCount,
      maxTagTextLength,
      notFoundContent = "No results found",
      onSearch,
      filterTreeNode = defaultFilterTreeNode,
      onDropdownVisibleChange,
      onFocus,
      onBlur,
      size = "medium",
      appearance = "filled",
      status = "default",
      prefix,
      suffixIcon,
      clearIcon,
      switcherIcon,
      treeNodeRender,
      tagRender,
      labelRender,
      listHeight = 256,
      style,
      className,
    },
    ref,
  ) {
    const styles = useStyles();
    const triggerRef = useRef<HTMLDivElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const dropdownRef = useRef<HTMLDivElement | null>(null);
    const dismissTimeRef = useRef(0);
    const closeAnimTimer = useRef<number | undefined>(undefined);

    const isMultiple = multiple || treeCheckable;

    // ── Node map ──────────────────────────────────────────────────────
    const nodeMap = useMemo(() => buildNodeMap(treeData), [treeData]);

    // ── Value state ───────────────────────────────────────────────────
    const isControlled = valueProp !== undefined;
    const [internalValue, setInternalValue] = useState<string | string[]>(() => {
      if (defaultValue !== undefined) return defaultValue;
      return isMultiple ? [] : "";
    });
    const rawValue = isControlled ? valueProp! : internalValue;
    const selectedValues: string[] = useMemo(() => {
      if (isMultiple) return rawValue as string[];
      return rawValue ? [rawValue as string] : [];
    }, [rawValue, isMultiple]);

    // ── Expanded keys state ───────────────────────────────────────────
    const isExpandedControlled = expandedKeysProp !== undefined;
    const [internalExpandedKeys, setInternalExpandedKeys] = useState<Set<string>>(() => {
      if (treeDefaultExpandAll) {
        const all = new Set<string>();
        function walk(nodes: TreeSelectNode[]) {
          for (const n of nodes) {
            if (n.children && n.children.length > 0) {
              all.add(n.value);
              walk(n.children);
            }
          }
        }
        walk(treeData);
        return all;
      }
      return new Set(treeDefaultExpandedKeys ?? []);
    });
    const expandedKeys = isExpandedControlled ? new Set(expandedKeysProp!) : internalExpandedKeys;

    const setExpandedKeys = useCallback(
      (updater: (prev: Set<string>) => Set<string>) => {
        if (isExpandedControlled) return;
        setInternalExpandedKeys((prev) => {
          const next = updater(prev);
          onTreeExpand?.([...next]);
          return next;
        });
      },
      [isExpandedControlled, onTreeExpand],
    );

    // ── Open / close state ────────────────────────────────────────────
    const [open, setOpen] = useState(false);
    const [closing, setClosing] = useState(false);
    const [anchor, setAnchor] = useState<{ top: number; left: number; width: number } | null>(null);
    const [focused, setFocused] = useState(false);
    const [searchValue, setSearchValue] = useState("");
    const [activeIndex, setActiveIndex] = useState(-1);

    const openMenu = useCallback(() => {
      if (disabled || readOnly || open) return;
      const el = triggerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setAnchor({ top: rect.bottom + 4, left: rect.left, width: rect.width });
      setClosing(false);
      setOpen(true);
      setFocused(true);
      onDropdownVisibleChange?.(true);
      onFocus?.();
    }, [disabled, readOnly, open, onDropdownVisibleChange, onFocus]);

    const closeMenu = useCallback(() => {
      if (!open) return;
      setClosing(true);
      dismissTimeRef.current = Date.now();
      if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current);
      closeAnimTimer.current = window.setTimeout(() => {
        setOpen(false);
        setClosing(false);
        setSearchValue("");
        setActiveIndex(-1);
        closeAnimTimer.current = undefined;
      }, 120);
      onDropdownVisibleChange?.(false);
      onBlur?.();
    }, [open, onDropdownVisibleChange, onBlur]);

    const toggleOpen = useCallback(() => {
      if (disabled || readOnly) return;
      if (open) closeMenu();
      else openMenu();
    }, [disabled, readOnly, open, openMenu, closeMenu]);

    // ── Click outside ─────────────────────────────────────────────────
    useEffect(() => {
      if (!open) return;
      const onPointerDown = (e: PointerEvent) => {
        // Ignore right-click (button 2) — let contextmenu handle it.
        if (e.button === 2) return;
        const target = e.target as Node | null;
        if (triggerRef.current?.contains(target)) return;
        if (dropdownRef.current?.contains(target)) return;
        closeMenu();
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") closeMenu();
      };
      // Use capture + slight delay so the trigger's own click (which fires
      // after pointerdown) doesn't immediately re-open.
      const timer = window.setTimeout(() => {
        document.addEventListener("pointerdown", onPointerDown, true);
      }, 0);
      document.addEventListener("keydown", onKey);
      return () => {
        window.clearTimeout(timer);
        document.removeEventListener("pointerdown", onPointerDown, true);
        document.removeEventListener("keydown", onKey);
      };
    }, [open, closeMenu]);

    // ── Reposition on scroll / resize ─────────────────────────────────
    useEffect(() => {
      if (!open) return;
      const update = () => {
        const el = triggerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        setAnchor({ top: rect.bottom + 4, left: rect.left, width: rect.width });
      };
      window.addEventListener("scroll", update, true);
      window.addEventListener("resize", update);
      return () => {
        window.removeEventListener("scroll", update, true);
        window.removeEventListener("resize", update);
      };
    }, [open]);

    // ── Focus search input when opening ───────────────────────────────
    useEffect(() => {
      if (open && showSearch) {
        requestAnimationFrame(() => searchInputRef.current?.focus());
      }
    }, [open, showSearch]);

    // ── Cleanup ───────────────────────────────────────────────────────
    useEffect(() => {
      return () => {
        if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current);
      };
    }, []);

    // ── Flatten visible tree ──────────────────────────────────────────
    const filterFn = searchValue
      ? (n: TreeSelectNode) => filterTreeNode(searchValue, n)
      : undefined;

    const flatNodes = useMemo(
      () => flattenTree(treeData, expandedKeys, filterFn),
      [treeData, expandedKeys, filterFn],
    );

    // ── Checked state (checkable mode) ────────────────────────────────
    // selectedValues holds the "raw" checked leaf values (or all values
    // depending on strategy). We need to compute the full checked set for
    // checkbox display.
    const checkedSet = useMemo(() => {
      if (!treeCheckable) return new Set<string>(selectedValues);
      // In checkable mode, selectedValues may be leaves (showChild),
      // parents (showParent), or all (showAll). We need to expand to the
      // full checked set for display.
      const full = new Set<string>();
      for (const v of selectedValues) {
        const node = nodeMap.get(v);
        if (!node) continue;
        if (treeCheckStrictly) {
          full.add(v);
        } else {
          // Add all checkable values in the subtree
          for (const dv of getCheckableValues(node)) {
            full.add(dv);
          }
        }
      }
      return full;
    }, [treeCheckable, selectedValues, nodeMap, treeCheckStrictly]);

    /** Compute the check state of a node: "checked" | "unchecked" | "indeterminate". */
    const getCheckState = useCallback(
      (node: TreeSelectNode): "checked" | "unchecked" | "indeterminate" => {
        if (treeCheckStrictly) {
          return checkedSet.has(node.value) ? "checked" : "unchecked";
        }
        const checkable = getCheckableValues(node);
        if (checkable.length === 0) return "unchecked";
        const checkedCount = checkable.filter((v) => checkedSet.has(v)).length;
        if (checkedCount === 0) return "unchecked";
        if (checkedCount === checkable.length) return "checked";
        return "indeterminate";
      },
      [checkedSet, treeCheckStrictly],
    );

    // ── Selection logic ───────────────────────────────────────────────
    const emitChange = useCallback(
      (values: string[]) => {
        if (!isControlled) setInternalValue(isMultiple ? values : values[0] ?? "");
        if (onChange) {
          if (labelInValue) {
            const labels: LabelInValue[] = values.map((v) => {
              const n = nodeMap.get(v);
              return { value: v, label: n?.[treeNodeLabelProp] ?? v };
            });
            onChange(isMultiple ? values : values[0] ?? "", labels);
          } else {
            const labels: ReactNode[] = values.map((v) => {
              const n = nodeMap.get(v);
              return n?.[treeNodeLabelProp] ?? v;
            });
            onChange(isMultiple ? values : values[0] ?? "", labels);
          }
        }
      },
      [isControlled, isMultiple, onChange, labelInValue, nodeMap, treeNodeLabelProp],
    );

    const selectNode = useCallback(
      (node: TreeSelectNode) => {
        if (node.disabled) return;
        if (node.selectable === false && !treeCheckable) return;

        if (treeCheckable) {
          // Toggle the entire subtree's checkable values
          const checkable = getCheckableValues(node);
          const allChecked = checkable.every((v) => checkedSet.has(v));
          let newChecked: Set<string>;
          if (treeCheckStrictly) {
            newChecked = new Set(checkedSet);
            if (newChecked.has(node.value)) newChecked.delete(node.value);
            else newChecked.add(node.value);
          } else {
            newChecked = new Set(checkedSet);
            if (allChecked) {
              for (const v of checkable) newChecked.delete(v);
            } else {
              for (const v of checkable) newChecked.add(v);
            }
          }
          // Apply showCheckedStrategy to determine which values to report
          const reported = applyCheckedStrategy(newChecked, treeData, showCheckedStrategy, treeCheckStrictly);
          emitChange(reported);
        } else if (isMultiple) {
          const current = new Set(selectedValues);
          if (current.has(node.value)) current.delete(node.value);
          else current.add(node.value);
          emitChange([...current]);
        } else {
          // Single
          emitChange([node.value]);
          closeMenu();
        }
      },
      [treeCheckable, treeCheckStrictly, checkedSet, showCheckedStrategy, treeData, isMultiple, selectedValues, emitChange, closeMenu],
    );

    const removeTag = useCallback(
      (val: string) => {
        if (disabled || readOnly) return;
        const current = selectedValues.filter((v) => v !== val);
        emitChange(current);
      },
      [disabled, readOnly, selectedValues, emitChange],
    );

    const handleClear = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        if (disabled || readOnly) return;
        emitChange([]);
      },
      [disabled, readOnly, emitChange],
    );

    // ── Expand / collapse ─────────────────────────────────────────────
    const toggleExpand = useCallback(
      (node: TreeSelectNode) => {
        if (!node.children || node.children.length === 0) return;
        setExpandedKeys((prev) => {
          const next = new Set(prev);
          if (next.has(node.value)) next.delete(node.value);
          else next.add(node.value);
          return next;
        });
      },
      [setExpandedKeys],
    );

    // ── Search ────────────────────────────────────────────────────────
    const handleSearchChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const v = e.target.value;
        setSearchValue(v);
        onSearch?.(v);
        setActiveIndex(-1);
      },
      [onSearch],
    );

    // ── Keyboard navigation ───────────────────────────────────────────
    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!open) {
          if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openMenu();
          }
          return;
        }

        const selectableNodes = flatNodes.filter((fn) => !fn.node.disabled && fn.node.selectable !== false);
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setActiveIndex((i) => {
            const currentIdx = i < 0 ? -1 : flatNodes.findIndex((fn) => fn.index === i);
            for (let j = currentIdx + 1; j < flatNodes.length; j++) {
              if (!flatNodes[j].node.disabled) return flatNodes[j].index;
            }
            return i;
          });
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setActiveIndex((i) => {
            const currentIdx = i < 0 ? flatNodes.length : flatNodes.findIndex((fn) => fn.index === i);
            for (let j = currentIdx - 1; j >= 0; j--) {
              if (!flatNodes[j].node.disabled) return flatNodes[j].index;
            }
            return i;
          });
        } else if (e.key === "ArrowRight") {
          // Expand current node
          e.preventDefault();
          const current = flatNodes.find((fn) => fn.index === activeIndex);
          if (current && !current.isLeaf && !expandedKeys.has(current.node.value)) {
            toggleExpand(current.node);
          }
        } else if (e.key === "ArrowLeft") {
          // Collapse current node
          e.preventDefault();
          const current = flatNodes.find((fn) => fn.index === activeIndex);
          if (current && !current.isLeaf && expandedKeys.has(current.node.value)) {
            toggleExpand(current.node);
          }
        } else if (e.key === "Enter") {
          e.preventDefault();
          const current = flatNodes.find((fn) => fn.index === activeIndex);
          if (current && !current.node.disabled) {
            selectNode(current.node);
          }
        } else if (e.key === "Escape") {
          e.preventDefault();
          closeMenu();
        } else if (e.key === "Backspace" && isMultiple && !searchValue) {
          // Remove last tag
          if (selectedValues.length > 0) {
            removeTag(selectedValues[selectedValues.length - 1]);
          }
        }
      },
      [open, flatNodes, activeIndex, expandedKeys, toggleExpand, selectNode, closeMenu, openMenu, isMultiple, searchValue, selectedValues, removeTag],
    );

    // ── Trigger display ───────────────────────────────────────────────
    const hasValue = selectedValues.length > 0;
    const showSearchInput = open && showSearch;

    // For single mode, find the selected node
    const selectedNode = !isMultiple && selectedValues[0] ? nodeMap.get(selectedValues[0]) : undefined;

    // For multiple/checkable, build tag list
    const visibleTags = useMemo((): { visible: TreeSelectNode[]; overflow: number } => {
      if (!isMultiple) return { visible: [], overflow: 0 };
      const tags = selectedValues
        .map((v) => nodeMap.get(v))
        .filter(Boolean) as TreeSelectNode[];
      if (maxTagCount !== undefined && tags.length > maxTagCount) {
        return { visible: tags.slice(0, maxTagCount), overflow: tags.length - maxTagCount };
      }
      return { visible: tags, overflow: 0 };
    }, [isMultiple, selectedValues, nodeMap, maxTagCount]);

    const truncateText = (text: string): string => {
      if (maxTagTextLength && text.length > maxTagTextLength) {
        return text.slice(0, maxTagTextLength) + "…";
      }
      return text;
    };

    // ── Classes ───────────────────────────────────────────────────────
    const sizeClass = size === "small" ? styles.rootSmall : size === "large" ? styles.rootLarge : undefined;
    const variantClass =
      appearance === "outline" ? styles.outline
      : appearance === "underline" ? styles.underline
      : appearance === "none" ? styles.none
      : styles.filled;
    const statusClass =
      status === "success" ? styles.statusSuccess
      : status === "warning" ? styles.statusWarning
      : status === "error" ? styles.statusError
      : undefined;

    const prefixSizeClass = size === "small" ? styles.prefixSmall : size === "large" ? styles.prefixLarge : undefined;
    const selectionSizeClass = size === "small" ? styles.selectionSmall : size === "large" ? styles.selectionLarge : undefined;
    const actionsSizeClass = size === "small" ? styles.actionsSmall : size === "large" ? styles.actionsLarge : undefined;

    // ── Focus style (inline, same as Input/Select) ────────────────────
    const focusStyle: React.CSSProperties = {};
    if (focused && !disabled && !readOnly) {
      const focusColor =
        status === "success" ? breeze.color.success
        : status === "warning" ? breeze.color.warning
        : status === "error" ? breeze.color.danger
        : breeze.color.brand;
      const focusSoft =
        status === "success" ? breeze.color.successSoft
        : status === "warning" ? breeze.color.warningSoft
        : status === "error" ? breeze.color.dangerSoft
        : breeze.color.brandSoft;
      if (appearance === "underline") {
        focusStyle.borderBottom = `1px solid ${focusColor}`;
        focusStyle.boxShadow = `0 1px 0 0 ${focusColor}`;
      } else if (appearance !== "none") {
        focusStyle.border = `1px solid ${focusColor}`;
        focusStyle.boxShadow = `0 0 0 2px ${focusSoft}`;
        if (appearance === "filled") {
          focusStyle.backgroundColor = breeze.color.surface;
        }
      }
    }

    const triggerClasses = [
      styles.root,
      sizeClass,
      variantClass,
      statusClass,
      disabled && styles.disabled,
      className,
    ].filter(Boolean).join(" ");

    // ── Dropdown positioning (clamp to viewport) ──────────────────────
    const dropdownStyle: React.CSSProperties = anchor
      ? {
          top: anchor.top,
          left: anchor.left,
          minWidth: Math.max(anchor.width, 200),
          maxHeight: `${listHeight + 8}px`,
        }
      : {};

    // After mount, clamp the dropdown so it stays within the viewport.
    useEffect(() => {
      if (!open || !anchor) return;
      const el = dropdownRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      let { top, left } = anchor;

      // Horizontal clamp
      if (left + rect.width > window.innerWidth) {
        left = window.innerWidth - rect.width - 8;
      }
      left = Math.max(8, left);

      // Vertical flip
      const anchorVisible = anchor.top >= 0 && anchor.top <= window.innerHeight;
      if (anchorVisible) {
        const menuBottom = top + rect.height;
        if (menuBottom > window.innerHeight) {
          const flippedTop = anchor.top - 4 - rect.height - 4;
          if (flippedTop > 0) {
            top = flippedTop;
          }
        }
      }

      el.style.top = `${top}px`;
      el.style.left = `${left}px`;
    });

    // ── Render ────────────────────────────────────────────────────────
    return (
      <>
        <div
          ref={triggerRef}
          className={triggerClasses}
          style={{ ...focusStyle, ...style }}
          onMouseDown={(e) => {
            // Prevent search input blur when clicking inside the trigger
            if (showSearchInput) e.preventDefault();
          }}
          onClick={(e) => {
            // Ignore clicks that happen right after the dropdown dismisses
            // (the click-outside pointerdown fires before this click).
            if (Date.now() - dismissTimeRef.current < 200) return;
            // If clicking the clear button, don't toggle
            if ((e.target as HTMLElement).closest(`.${styles.actionBtn}`)) return;
            toggleOpen();
          }}
        >
          {prefix && (
            <span className={[styles.prefix, prefixSizeClass].filter(Boolean).join(" ")}>
              {prefix}
            </span>
          )}

          <div className={[styles.selection, selectionSizeClass].filter(Boolean).join(" ")}>
            {/* Single mode (no search or search not active) */}
            {!isMultiple && !showSearchInput && (
              <span
                className={[
                  styles.label,
                  size === "large" ? styles.labelLarge : undefined,
                  !hasValue ? styles.placeholder : undefined,
                ].filter(Boolean).join(" ")}
              >
                {hasValue
                  ? (labelRender
                      ? labelRender(selectedNode!)
                      : selectedNode?.[treeNodeLabelProp] ?? "")
                  : placeholder}
              </span>
            )}

            {/* Single mode with search active */}
            {!isMultiple && showSearchInput && (
              <>
                {!searchValue && hasValue && (
                  <span
                    className={[
                      styles.label,
                      size === "large" ? styles.labelLarge : undefined,
                      styles.placeholder,
                    ].filter(Boolean).join(" ")}
                  >
                    {labelRender ? labelRender(selectedNode!) : selectedNode?.[treeNodeLabelProp] ?? ""}
                  </span>
                )}
                <input
                  ref={searchInputRef}
                  className={[
                    styles.searchInput,
                    size === "large" ? styles.searchInputLarge : undefined,
                  ].filter(Boolean).join(" ")}
                  value={searchValue}
                  onChange={handleSearchChange}
                  onKeyDown={handleKeyDown}
                  placeholder={!hasValue ? (typeof placeholder === "string" ? placeholder : "") : undefined}
                  readOnly={readOnly}
                />
              </>
            )}

            {/* Multiple / checkable mode */}
            {isMultiple && (
              <>
                {visibleTags.visible.map((node) => {
                  const text = typeof node.title === "string" ? node.title : String(node.title ?? node.value);
                  if (tagRender) {
                    return tagRender(node, () => removeTag(node.value));
                  }
                  return (
                    <span key={node.value} className={styles.tag}>
                      <span className={styles.tagText} title={text}>
                        {truncateText(text)}
                      </span>
                      {!disabled && !readOnly && (
                        <button
                          type="button"
                          className={styles.tagClose}
                          tabIndex={-1}
                          aria-label={`Remove ${text}`}
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            removeTag(node.value);
                          }}
                        >
                          <DismissRegular fontSize={8} />
                        </button>
                      )}
                    </span>
                  );
                })}
                {visibleTags.overflow > 0 && (
                  <span className={styles.tagOverflow}>+{visibleTags.overflow}</span>
                )}
                {showSearchInput && (
                  <input
                    ref={searchInputRef}
                    className={[
                      styles.searchInput,
                      size === "large" ? styles.searchInputLarge : undefined,
                    ].filter(Boolean).join(" ")}
                    value={searchValue}
                    onChange={handleSearchChange}
                    onKeyDown={handleKeyDown}
                    placeholder={hasValue ? "" : (typeof placeholder === "string" ? placeholder : undefined)}
                    readOnly={readOnly}
                    style={{ width: searchValue ? `${searchValue.length + 1}ch` : undefined }}
                  />
                )}
              </>
            )}
          </div>

          {/* Actions: clear, loading, chevron */}
          <div className={[styles.actions, actionsSizeClass].filter(Boolean).join(" ")}>
            {allowClear && hasValue && !disabled && !readOnly && (
              <button
                type="button"
                className={styles.actionBtn}
                tabIndex={-1}
                aria-label="Clear"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={handleClear}
              >
                {clearIcon ?? <DismissRegular fontSize={12} />}
              </button>
            )}
            {loading && (
              <span className={styles.spin}>
                <SpinnerRegular fontSize={14} />
              </span>
            )}
            {suffixIcon ?? (
              <span className={[styles.chevron, open ? styles.chevronOpen : undefined].filter(Boolean).join(" ")}>
                <ChevronDownRegular fontSize={14} />
              </span>
            )}
          </div>
        </div>

        {open && anchor && createPortal(
          <div
            ref={dropdownRef}
            className={`${styles.dropdown}${closing ? ` ${styles.dropdownClosing}` : ""}`}
            style={dropdownStyle}
          >
            <div className={styles.dropdownBody} style={{ maxHeight: `${listHeight}px` }}>
              {flatNodes.length === 0 ? (
                <div className={styles.empty}>{notFoundContent}</div>
              ) : (
                flatNodes.map((fn) => {
                  const node = fn.node;
                  const isSelected = selectedValues.includes(node.value);
                  const isActive = fn.index === activeIndex;
                  const checkState = treeCheckable ? getCheckState(node) : "unchecked";
                  const isCheckDisabled = node.disableCheckbox || node.disabled;

                  const nodeClasses = [
                    styles.node,
                    node.disabled && styles.nodeDisabled,
                    isActive && styles.nodeActive,
                    isSelected && !treeCheckable && styles.nodeSelected,
                  ].filter(Boolean).join(" ");

                  return (
                    <div
                      key={node.value}
                      className={nodeClasses}
                      data-value={node.value}
                      onMouseEnter={() => setActiveIndex(fn.index)}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (node.disabled) return;
                        // If the node has children and is not selectable, toggle expand
                        if (node.selectable === false && !treeCheckable && !fn.isLeaf) {
                          toggleExpand(node);
                          return;
                        }
                        selectNode(node);
                      }}
                    >
                      {/* Indent */}
                      {Array.from({ length: fn.level }, (_, i) => (
                        <span key={i} className={styles.indentUnit}>
                          {treeLine && <span className={styles.line} />}
                        </span>
                      ))}

                      {/* Switcher */}
                      <span
                        className={[
                          styles.switcher,
                          !fn.isLeaf && expandedKeys.has(node.value) ? styles.switcherOpen : undefined,
                          fn.isLeaf ? styles.switcherLeaf : undefined,
                        ].filter(Boolean).join(" ")}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!fn.isLeaf) toggleExpand(node);
                        }}
                      >
                        {fn.isLeaf
                          ? null
                          : switcherIcon
                            ? switcherIcon({ expanded: expandedKeys.has(node.value), isLeaf: false })
                            : <ChevronRightRegular fontSize={10} />}
                      </span>

                      {/* Checkbox (checkable mode) */}
                      {treeCheckable && (
                        <span
                          className={[
                            styles.checkbox,
                            checkState === "checked" ? styles.checkboxChecked : undefined,
                            checkState === "indeterminate" ? styles.checkboxIndeterminate : undefined,
                            isCheckDisabled ? styles.checkboxDisabled : undefined,
                          ].filter(Boolean).join(" ")}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isCheckDisabled) return;
                            selectNode(node);
                          }}
                        >
                          {checkState === "checked" && <CheckmarkRegular fontSize={10} />}
                          {checkState === "indeterminate" && (
                            <span style={{ width: "8px", height: "2px", backgroundColor: "currentColor", borderRadius: "1px" }} />
                          )}
                        </span>
                      )}

                      {/* Icon */}
                      {node.icon && (
                        <span className={styles.nodeIcon}>{node.icon}</span>
                      )}

                      {/* Title */}
                      <span className={styles.nodeTitle}>
                        {treeNodeRender
                          ? treeNodeRender(node, { selected: isSelected, checked: checkState === "checked" })
                          : node[treeNodeLabelProp]}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>,
          document.body,
        )}
      </>
    );
  },
);

// ── Strategy helpers ──────────────────────────────────────────────────

/** Given the full checked set, determine which values to report based on strategy. */
function applyCheckedStrategy(
  checkedSet: Set<string>,
  treeData: TreeSelectNode[],
  strategy: ShowCheckedStrategy,
  checkStrictly: boolean,
): string[] {
  if (checkStrictly) {
    return [...checkedSet];
  }
  if (strategy === "showAll") {
    // Report all checked values (including parents that are fully checked)
    return [...checkedSet];
  }
  if (strategy === "showParent") {
    // Report only the topmost checked parents (don't report their descendants)
    const result: string[] = [];
    function walk(nodes: TreeSelectNode[], parentReported: boolean) {
      for (const node of nodes) {
        const isChecked = checkedSet.has(node.value);
        if (isChecked && !parentReported) {
          result.push(node.value);
          if (node.children) walk(node.children, true);
        } else {
          if (node.children) walk(node.children, parentReported);
        }
      }
    }
    walk(treeData, false);
    return result;
  }
  // showChild: report only leaf checked values
  const result: string[] = [];
  function walk(nodes: TreeSelectNode[]) {
    for (const node of nodes) {
      const isChecked = checkedSet.has(node.value);
      if (isChecked && (!node.children || node.children.length === 0)) {
        result.push(node.value);
      }
      if (node.children) walk(node.children);
    }
  }
  walk(treeData);
  return result;
}
