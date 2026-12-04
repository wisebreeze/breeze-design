/**
 * BreezeTree — standalone tree view with checkboxes, selection, drag &
 * drop, async loading, search, connecting lines, custom icons, and
 * full-row highlight.
 *
 * Rendered inline (not a dropdown). Each node occupies a row; children
 * are indented by 24px per level. The expand/collapse arrow sits at the
 * left edge of the row content; `blockNode` makes the whole row the
 * click/drag target.
 *
 * Features:
 *   - checkable: checkbox with parent↔child linkage (check a parent
 *     checks all checkable descendants; a parent becomes indeterminate
 *     when some but not all children are checked)
 *   - selectable: single-row highlight (click the label)
 *   - disabled / disableCheckbox / selectable=false per node
 *   - defaultExpandAll / defaultExpandedKeys / expandedKeys (controlled)
 *   - draggable: drag a node onto another node to drop inside, or onto
 *     the top/bottom edge of a row to drop before/after
 *   - loadData: async per-node loading (fires when a leaf with
 *     isLeaf=false is expanded the first time)
 *   - showSearch: filters the tree, auto-expands matching ancestors
 *   - treeLine: connecting guide lines between levels
 *   - icon / switcherIcon / titleRender per node or globally
 *   - blockNode: highlight spans the full row width
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import {
  ChevronRightRegular,
  CheckmarkRegular,
  SearchRegular,
  SpinnerRegular,
} from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export interface TreeNode {
  key: string;
  title: ReactNode;
  children?: TreeNode[];
  disabled?: boolean;
  disableCheckbox?: boolean;
  selectable?: boolean;
  icon?: ReactNode;
  /** When true, the node never has children (no expand arrow, no async
   *  load). When false with no children, the node is treated as a
   *  lazily-loaded branch. */
  isLeaf?: boolean;
  /** Custom drag preview / drop disabled. */
  draggable?: boolean;
  /** Prevent this node from accepting drops. */
  droppable?: boolean;
}

export type CheckState = "unchecked" | "checked" | "indeterminate";

export interface TreeDragInfo {
  dragNode: TreeNode;
  node: TreeNode;
  /** "inside" | "before" | "after" */
  dropPosition: "inside" | "before" | "after";
}

export interface TreeProps {
  treeData: TreeNode[];
  /** Checkable mode (checkbox with parent-child linkage). */
  checkable?: boolean;
  /** Disable parent↔child linkage in checkable mode. */
  checkStrictly?: boolean;
  /** Controlled checked keys. */
  checkedKeys?: string[];
  defaultCheckedKeys?: string[];
  onCheck?: (keys: string[], info: { node: TreeNode; checked: boolean }) => void;
  /** Controlled selected keys (single highlight). */
  selectedKeys?: string[];
  defaultSelectedKeys?: string[];
  onSelect?: (keys: string[], info: { node: TreeNode; selected: boolean }) => void;
  /** Controlled expanded keys. */
  expandedKeys?: string[];
  defaultExpandedKeys?: string[];
  defaultExpandAll?: boolean;
  onExpand?: (keys: string[], info: { node: TreeNode; expanded: boolean }) => void;
  /** Enable drag & drop reordering. */
  draggable?: boolean;
  onDrop?: (info: TreeDragInfo) => void;
  /** Async loader. Called when a non-leaf node is expanded for the first
   *  time. Return a promise that resolves with the node's children. */
  loadData?: (node: TreeNode) => Promise<TreeNode[]>;
  /** Show a search box above the tree. */
  showSearch?: boolean;
  searchPlaceholder?: string;
  filterTreeNode?: (input: string, node: TreeNode) => boolean;
  /** Show connecting guide lines between levels. */
  treeLine?: boolean;
  /** Highlight spans the full row width (default true). */
  blockNode?: boolean;
  /** Per-node icon override (global). */
  iconRender?: (node: TreeNode) => ReactNode;
  /** Custom expand/collapse icon. */
  switcherIcon?: (info: { expanded: boolean; isLeaf: boolean }) => ReactNode;
  /** Custom title renderer. */
  titleRender?: (node: TreeNode, info: { selected: boolean; checked: boolean }) => ReactNode;
  /** Empty-state content when search yields nothing. */
  notFoundContent?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    color: breeze.color.text,
  },
  searchWrap: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    padding: "4px 8px 8px",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    marginBottom: "4px",
  },
  searchInput: {
    flex: "1",
    minWidth: "0",
    border: "none",
    outline: "none",
    backgroundColor: "transparent",
    color: breeze.color.text,
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    padding: "4px 0",
  },
  list: {
    padding: "4px",
  },
  empty: {
    padding: "16px 12px",
    color: breeze.color.text3,
    fontSize: breeze.text.sm,
    textAlign: "center",
  },

  // ── Node row ──
  row: {
    display: "flex",
    alignItems: "center",
    height: "28px",
    borderRadius: breeze.radius.sm,
    cursor: "pointer",
    color: breeze.color.text,
    lineHeight: "20px",
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.fast,
    userSelect: "none",
    ":hover": { backgroundColor: breeze.color.cardHover },
  },
  rowBlock: {
    // blockNode: the row stretches to the container width; hover/selected
    // fill the whole row.
  },
  rowInline: {
    // inline: the row only wraps its content; hover/selected hug the text.
    width: "fit-content",
    minWidth: "100%",
  },
  rowDisabled: {
    color: breeze.color.text3,
    cursor: "not-allowed",
    ":hover": { backgroundColor: "transparent" },
  },
  rowSelected: {
    backgroundColor: breeze.color.brandSoft,
    color: breeze.color.brand,
    fontWeight: breeze.weight.medium,
  },
  rowDragOver: {
    backgroundColor: breeze.color.brandSoft,
    boxShadow: `inset 0 0 0 1px ${breeze.color.brand}`,
  },
  rowDragging: {
    opacity: 0.4,
  },
  dropGap: {
    height: "2px",
    margin: "0 4px",
    borderRadius: "1px",
    backgroundColor: "transparent",
  },
  dropGapActive: {
    backgroundColor: breeze.color.brand,
  },

  // Indent + lines
  indent: {
    flexShrink: 0,
    position: "relative",
    height: "100%",
  },
  indentUnit: {
    display: "inline-block",
    width: "24px",
    height: "100%",
    position: "relative",
  },
  line: {
    position: "absolute",
    left: "11px",
    top: 0,
    bottom: 0,
    width: "0",
    borderLeft: `1px solid ${breeze.color.stroke}`,
  },
  lineLast: {
    height: "50%",
  },

  // Switcher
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
  loadingIcon: {
    animationName: {
      "100%": { transform: "rotate(360deg)" },
    },
    animationDuration: "0.9s",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
  },
});

// ── Tree utilities ────────────────────────────────────────────────────

interface FlatNode {
  node: TreeNode;
  level: number;
  parentKey: string | null;
  path: string[];
  isLeaf: boolean;
  index: number;
  /** Whether this node is the last child of its parent (for line drawing). */
  isLast: boolean;
  /** Whether each ancestor level is the last child (for line drawing). */
  ancestorLast: boolean[];
}

function flattenTree(
  treeData: TreeNode[],
  expandedKeys: Set<string>,
  filterFn?: (n: TreeNode) => boolean,
): FlatNode[] {
  const result: FlatNode[] = [];
  let index = 0;

  function walk(nodes: TreeNode[], level: number, path: string[], parentKey: string | null, ancestorLast: boolean[]) {
    nodes.forEach((node, i) => {
      const isLast = i === nodes.length - 1;
      // `isLeaf === false` means "not loaded yet": such a node still counts as
      // a branch even without children, so it keeps a switcher and can load.
      const isLeaf = node.isLeaf ?? (!node.children || node.children.length === 0);
      const flat: FlatNode = {
        node,
        level,
        parentKey,
        path: [...path],
        isLeaf,
        index: index++,
        isLast,
        ancestorLast,
      };

      if (filterFn) {
        const childMatches: TreeNode[] = [];
        if (node.children) {
          for (const child of node.children) {
            const sub = collectMatches(child, filterFn);
            childMatches.push(...sub);
          }
        }
        const selfMatch = filterFn(node);
        if (selfMatch || childMatches.length > 0) {
          result.push(flat);
          if (node.children && childMatches.length > 0) {
            walk(node.children, level + 1, [...path, node.key], node.key, [...ancestorLast, isLast]);
          }
        }
      } else {
        result.push(flat);
        // An expanded branch may have no children yet (async load pending);
        // nothing to descend into.
        if (!isLeaf && expandedKeys.has(node.key) && node.children?.length) {
          walk(node.children, level + 1, [...path, node.key], node.key, [...ancestorLast, isLast]);
        }
      }
    });
  }

  walk(treeData, 0, [], null, []);
  return result;
}

function collectMatches(node: TreeNode, filterFn: (n: TreeNode) => boolean): TreeNode[] {
  const result: TreeNode[] = [];
  if (filterFn(node)) result.push(node);
  if (node.children) {
    for (const child of node.children) {
      result.push(...collectMatches(child, filterFn));
    }
  }
  return result;
}

function buildNodeMap(treeData: TreeNode[]): Map<string, TreeNode> {
  const map = new Map<string, TreeNode>();
  function walk(nodes: TreeNode[]) {
    for (const n of nodes) {
      map.set(n.key, n);
      if (n.children) walk(n.children);
    }
  }
  walk(treeData);
  return map;
}

function getCheckableValues(node: TreeNode): string[] {
  const result: string[] = [];
  if (!node.disableCheckbox && !node.disabled) result.push(node.key);
  if (node.children) {
    for (const child of node.children) {
      result.push(...getCheckableValues(child));
    }
  }
  return result;
}

function getDescendantKeys(node: TreeNode): string[] {
  const result = [node.key];
  if (node.children) {
    for (const child of node.children) {
      result.push(...getDescendantKeys(child));
    }
  }
  return result;
}

function defaultFilter(input: string, node: TreeNode): boolean {
  if (!input) return true;
  const title = typeof node.title === "string" ? node.title : String(node.title ?? "");
  return title.toLowerCase().includes(input.toLowerCase());
}

/** Remove a node (and its subtree) from a tree, returning a new tree. */
function removeNode(tree: TreeNode[], key: string): TreeNode[] {
  const result: TreeNode[] = [];
  for (const n of tree) {
    if (n.key === key) continue;
    if (n.children) {
      const kids = removeNode(n.children, key);
      result.push({ ...n, children: kids });
    } else {
      result.push(n);
    }
  }
  return result;
}

/** Insert a node relative to a target: inside (as last child), before, or after. */
function insertNode(tree: TreeNode[], dragNode: TreeNode, targetKey: string, pos: "inside" | "before" | "after"): TreeNode[] {
  function walk(nodes: TreeNode[]): TreeNode[] {
    const result: TreeNode[] = [];
    for (const n of nodes) {
      if (pos === "before" && n.key === targetKey) {
        result.push(dragNode);
      }
      const clone = { ...n };
      if (n.children) clone.children = walk(n.children);
      if (n.key === targetKey) {
        if (pos === "inside") {
          clone.children = [...(clone.children ?? []), dragNode];
        } else if (pos === "after") {
          result.push(clone);
          result.push(dragNode);
          continue;
        }
      }
      result.push(clone);
    }
    if (pos === "after") {
      // already handled inline
    }
    return result;
  }
  return walk(tree);
}

// ── Component ─────────────────────────────────────────────────────────

export function Tree({
  treeData,
  checkable = false,
  checkStrictly = false,
  checkedKeys: checkedKeysProp,
  defaultCheckedKeys = [],
  onCheck,
  selectedKeys: selectedKeysProp,
  defaultSelectedKeys = [],
  onSelect,
  expandedKeys: expandedKeysProp,
  defaultExpandedKeys,
  defaultExpandAll = false,
  onExpand,
  draggable = false,
  onDrop,
  loadData,
  showSearch = false,
  searchPlaceholder = "Search",
  filterTreeNode = defaultFilter,
  treeLine = false,
  blockNode = true,
  iconRender,
  switcherIcon,
  titleRender,
  notFoundContent = "No data",
  className,
  style,
}: TreeProps) {
  const styles = useStyles();

  // ── Expanded ──
  const [internalExpanded, setInternalExpanded] = useState<Set<string>>(() => {
    if (defaultExpandAll) {
      const all = new Set<string>();
      function walk(nodes: TreeNode[]) {
        for (const n of nodes) {
          if (n.children && n.children.length > 0) {
            all.add(n.key);
            walk(n.children);
          }
        }
      }
      walk(treeData);
      return all;
    }
    return new Set(defaultExpandedKeys ?? []);
  });
  const expandedKeys = expandedKeysProp ? new Set(expandedKeysProp) : internalExpanded;

  const setExpanded = useCallback((next: Set<string>, node: TreeNode, expanded: boolean) => {
    if (!expandedKeysProp) setInternalExpanded(next);
    onExpand?.([...next], { node, expanded });
  }, [expandedKeysProp, onExpand]);

  // ── Selected ──
  const [internalSelected, setInternalSelected] = useState<Set<string>>(() => new Set(defaultSelectedKeys));
  const selectedKeys = selectedKeysProp ? new Set(selectedKeysProp) : internalSelected;

  const setSelected = useCallback((next: Set<string>, node: TreeNode, selected: boolean) => {
    if (!selectedKeysProp) setInternalSelected(next);
    onSelect?.([...next], { node, selected });
  }, [selectedKeysProp, onSelect]);

  // ── Checked ──
  const [internalChecked, setInternalChecked] = useState<Set<string>>(() => new Set(defaultCheckedKeys));
  const checkedKeys = checkedKeysProp ? new Set(checkedKeysProp) : internalChecked;

  const nodeMap = useMemo(() => buildNodeMap(treeData), [treeData]);

  const getCheckState = useCallback((node: TreeNode): CheckState => {
    if (checkStrictly) {
      return checkedKeys.has(node.key) ? "checked" : "unchecked";
    }
    const checkable = getCheckableValues(node).filter((k) => k !== node.key);
    if (checkable.length === 0) {
      return checkedKeys.has(node.key) ? "checked" : "unchecked";
    }
    const allChecked = checkable.every((k) => checkedKeys.has(k));
    const someChecked = checkable.some((k) => checkedKeys.has(k));
    if (allChecked) return "checked";
    if (someChecked) return "indeterminate";
    return checkedKeys.has(node.key) ? "checked" : "unchecked";
  }, [checkedKeys, checkStrictly]);

  const toggleCheck = useCallback((node: TreeNode) => {
    if (node.disableCheckbox || node.disabled) return;
    const next = new Set(checkedKeys);
    const isChecked = getCheckState(node) === "checked";
    if (checkStrictly) {
      if (isChecked) next.delete(node.key);
      else next.add(node.key);
    } else {
      const values = getCheckableValues(node);
      if (isChecked) {
        values.forEach((v) => next.delete(v));
      } else {
        values.forEach((v) => next.add(v));
      }
    }
    if (!checkedKeysProp) setInternalChecked(next);
    onCheck?.([...next], { node, checked: !isChecked });
  }, [checkedKeys, checkStrictly, getCheckState, checkedKeysProp, onCheck]);

  // ── Search ──
  const [search, setSearch] = useState("");
  const filterFn = search ? (n: TreeNode) => filterTreeNode(search, n) : undefined;

  // ── Async load ──
  const [loadingKeys, setLoadingKeys] = useState<Set<string>>(new Set());
  const [loadedKeys, setLoadedKeys] = useState<Set<string>>(new Set());

  const handleExpand = useCallback((node: TreeNode) => {
    if (node.disabled) return;
    const isExpanded = expandedKeys.has(node.key);
    const next = new Set(expandedKeys);
    if (isExpanded) {
      next.delete(node.key);
      setExpanded(next, node, false);
    } else {
      next.add(node.key);
      setExpanded(next, node, true);
      // Async load on first expand
      if (loadData && (!node.children || node.children.length === 0) && !loadedKeys.has(node.key) && !loadingKeys.has(node.key)) {
        setLoadingKeys((prev) => new Set(prev).add(node.key));
        loadData(node).then((children) => {
          // Mutate the node in place so the parent re-renders with children.
          // The caller is expected to update treeData via onDrop-like callback
          // or by passing a new treeData prop; here we just mark loaded.
          (node as TreeNode).children = children;
          setLoadedKeys((prev) => new Set(prev).add(node.key));
          setLoadingKeys((prev) => {
            const s = new Set(prev);
            s.delete(node.key);
            return s;
          });
        });
      }
    }
  }, [expandedKeys, setExpanded, loadData, loadedKeys, loadingKeys]);

  // ── Select ──
  const handleSelect = useCallback((node: TreeNode) => {
    if (node.disabled || node.selectable === false) return;
    const isSelected = selectedKeys.has(node.key);
    const next = new Set<string>();
    if (!isSelected) next.add(node.key);
    setSelected(next, node, !isSelected);
  }, [selectedKeys, setSelected]);

  // ── Drag & drop ──
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{ key: string; pos: "inside" | "before" | "after" } | null>(null);
  const dragKeyRef = useRef<string | null>(null);
  dragKeyRef.current = dragKey;

  const handleDragStart = useCallback((e: React.DragEvent, node: TreeNode) => {
    if (!draggable || node.draggable === false) return;
    setDragKey(node.key);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", node.key);
  }, [draggable]);

  const handleDragOver = useCallback((e: React.DragEvent, node: TreeNode) => {
    if (!draggable || !dragKeyRef.current) return;
    if (node.droppable === false) return;
    // Prevent dropping a node into its own descendant.
    const dragNode = nodeMap.get(dragKeyRef.current);
    if (dragNode && getDescendantKeys(dragNode).includes(node.key)) return;
    e.preventDefault();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const y = e.clientY - rect.top;
    const h = rect.height;
    let pos: "inside" | "before" | "after";
    if (y < h * 0.25) pos = "before";
    else if (y > h * 0.75) pos = "after";
    else pos = "inside";
    e.dataTransfer.dropEffect = "move";
    setDropTarget({ key: node.key, pos });
  }, [draggable, nodeMap]);

  const handleDragLeave = useCallback(() => {
    // Clear on leave; dragover will re-set if entering another row.
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, node: TreeNode) => {
    if (!draggable || !dragKeyRef.current) return;
    e.preventDefault();
    const dragNode = nodeMap.get(dragKeyRef.current);
    if (!dragNode || dragNode.key === node.key) {
      setDragKey(null);
      setDropTarget(null);
      return;
    }
    const pos = dropTarget?.pos ?? "inside";
    onDrop?.({ dragNode, node, dropPosition: pos });
    setDragKey(null);
    setDropTarget(null);
  }, [draggable, nodeMap, dropTarget, onDrop]);

  const handleDragEnd = useCallback(() => {
    setDragKey(null);
    setDropTarget(null);
  }, []);

  // ── Flatten ──
  const flatNodes = useMemo(() => flattenTree(treeData, expandedKeys, filterFn), [treeData, expandedKeys, filterFn]);

  // ── Render ──
  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")} style={style}>
      {showSearch && (
        <div className={styles.searchWrap}>
          <SearchRegular fontSize={14} />
          <input
            className={styles.searchInput}
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      )}
      <div className={styles.list}>
        {flatNodes.length === 0 ? (
          <div className={styles.empty}>{notFoundContent}</div>
        ) : (
          flatNodes.map((fn) => {
            const node = fn.node;
            const isSelected = selectedKeys.has(node.key);
            const checkState = checkable ? getCheckState(node) : "unchecked";
            const isCheckDisabled = node.disableCheckbox || node.disabled;
            const isExpanded = expandedKeys.has(node.key);
            const isLoading = loadingKeys.has(node.key);
            const isDragOver = dropTarget?.key === node.key;
            const isDragging = dragKey === node.key;

            const rowClasses = [
              styles.row,
              blockNode ? styles.rowBlock : styles.rowInline,
              node.disabled && styles.rowDisabled,
              isSelected && styles.rowSelected,
              isDragOver && dropTarget?.pos === "inside" && styles.rowDragOver,
              isDragging && styles.rowDragging,
            ].filter(Boolean).join(" ");

            return (
              <div
                key={node.key}
                className={rowClasses}
                style={{ paddingLeft: 0 }}
                onClick={() => handleSelect(node)}
                draggable={draggable && node.draggable !== false}
                onDragStart={(e) => handleDragStart(e, node)}
                onDragOver={(e) => handleDragOver(e, node)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, node)}
                onDragEnd={handleDragEnd}
              >
                {/* Drop indicator (before) */}
                {isDragOver && dropTarget?.pos === "before" && (
                  <div className={[styles.dropGap, styles.dropGapActive].join(" ")} style={{ margin: "0 0 2px 0" }} />
                )}

                {/* Indent + connecting lines */}
                <span className={styles.indent}>
                  {Array.from({ length: fn.level }).map((_, i) => (
                    <span key={i} className={styles.indentUnit}>
                      {treeLine && (
                        <span
                          className={[styles.line, fn.ancestorLast[i] ? styles.lineLast : undefined].filter(Boolean).join(" ")}
                        />
                      )}
                    </span>
                  ))}
                </span>

                {/* Switcher */}
                <span
                  className={[styles.switcher, isExpanded ? styles.switcherOpen : undefined, fn.isLeaf ? styles.switcherLeaf : undefined].filter(Boolean).join(" ")}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!fn.isLeaf || node.isLeaf === false) handleExpand(node);
                  }}
                >
                  {isLoading ? (
                    <SpinnerRegular fontSize={12} className={styles.loadingIcon} />
                  ) : fn.isLeaf && node.isLeaf !== false ? (
                    switcherIcon?.({ expanded: false, isLeaf: true }) ?? null
                  ) : switcherIcon ? (
                    switcherIcon({ expanded: isExpanded, isLeaf: false })
                  ) : (
                    <ChevronRightRegular fontSize={10} />
                  )}
                </span>

                {/* Checkbox */}
                {checkable && (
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
                      toggleCheck(node);
                    }}
                  >
                    {checkState === "checked" && <CheckmarkRegular fontSize={10} />}
                    {checkState === "indeterminate" && (
                      <span style={{ width: "8px", height: "2px", backgroundColor: "currentColor", borderRadius: "1px" }} />
                    )}
                  </span>
                )}

                {/* Icon */}
                {(node.icon || iconRender) && (
                  <span className={styles.nodeIcon}>{iconRender ? iconRender(node) : node.icon}</span>
                )}

                {/* Title */}
                <span className={styles.nodeTitle}>
                  {titleRender ? titleRender(node, { selected: isSelected, checked: checkState === "checked" }) : node.title}
                </span>

                {/* Drop indicator (after) */}
                {isDragOver && dropTarget?.pos === "after" && (
                  <div className={[styles.dropGap, styles.dropGapActive].join(" ")} style={{ margin: "2px 0 0 0" }} />
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
