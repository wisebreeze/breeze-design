/**
 * BreezeTransfer — dual-list transfer component.
 *
 * Two side-by-side lists: items on the left (source) can be moved to the
 * right (target) and back via the central action buttons. Each list has
 * its own header (title + count + select-all checkbox), optional search
 * box, scrollable body, and optional footer.
 *
 * Features:
 *   - Controlled targetKeys / selectedKeys, or uncontrolled via defaults
 *   - showSearch: per-list search box with filterOption
 *   - showSelectAll: header checkbox to select/deselect all *visible* items
 *   - selectAllLabels: custom header content (string or render fn)
 *   - oneWay: right list is read-only (items can only move left→right)
 *   - disabled: disables the entire component
 *   - render(item): customise the display of each item
 *   - footer(props, { direction }): custom footer per list
 *   - titles / operations: customise the two titles and button labels
 *   - rowKey: custom key extractor (default: item.key)
 *   - listStyle: per-list width/height
 *   - onScroll / onSearch / onSelectChange / onChange callbacks
 *   - notFoundContent: customise empty state
 *
 * The component is self-contained (no Menu/Input dependency); it draws its
 * own checkboxes, search inputs, and buttons using Breeze design tokens.
 *
 * Usage:
 *   <Transfer
 *     dataSource={items}
 *     targetKeys={target}
 *     onChange={(nextTarget, direction, moveKeys) => setTarget(nextTarget)}
 *     render={(item) => item.title}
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
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import {
  ChevronRightRegular,
  ChevronLeftRegular,
  SearchRegular,
  DismissRegular,
} from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export interface TransferItem {
  [key: string]: unknown;
  /** Unique key. Falls back to `rowKey(item)` if provided. */
  key?: string;
  /** Whether this item is disabled (cannot be selected or moved). */
  disabled?: boolean;
}

export type TransferDirection = "left" | "right";

export interface TransferProps<RecordType extends TransferItem = TransferItem> {
  /** All available items. Items whose key is in targetKeys appear on the right. */
  dataSource?: RecordType[];
  /** Keys of items currently on the right (target) list. */
  targetKeys?: string[];
  /** Keys of currently-selected items across both lists. */
  selectedKeys?: string[];
  /** Fired when items are moved. Receives the new targetKeys, direction, and moved keys. */
  onChange?: (
    targetKeys: string[],
    direction: TransferDirection,
    moveKeys: string[],
  ) => void;
  /** Fired when the selection changes. Receives source and target selected keys separately. */
  onSelectChange?: (
    sourceSelectedKeys: string[],
    targetSelectedKeys: string[],
  ) => void;
  /** Render function for each item's display content. */
  render?: (item: RecordType) => ReactNode;
  /** Titles for the two lists: [left, right]. */
  titles?: [ReactNode, ReactNode];
  /** Labels for the two action buttons: [to-right, to-left]. */
  operations?: [ReactNode, ReactNode];
  /** Show a search box in each list. Default false. */
  showSearch?: boolean;
  /** Custom filter. Default: case-insensitive substring match on the rendered label. */
  filterOption?: (
    inputValue: string,
    item: RecordType,
    direction: TransferDirection,
  ) => boolean;
  /** Search box placeholder. */
  searchPlaceholder?: string;
  /** Disable the entire component. */
  disabled?: boolean;
  /** One-way mode: the right list is read-only (no checkbox, no move-back). */
  oneWay?: boolean;
  /** Show the select-all checkbox in the header. Default true. */
  showSelectAll?: boolean;
  /** Custom content for the select-all area. Can be a string or a render function. */
  selectAllLabels?: ([ReactNode, ReactNode]) | ((info: { selectedCount: number; totalCount: number; direction: TransferDirection }) => ReactNode);
  /** Custom footer render for each list. */
  footer?: (
    props: { direction: TransferDirection; selectedKeys: string[]; filteredItems: RecordType[] },
    info: { direction: TransferDirection },
  ) => ReactNode;
  /** Custom key extractor. Default: (item) => item.key. */
  rowKey?: (record: RecordType) => string;
  /** Style overrides for each list section. */
  listStyle?: CSSProperties;
  /** Content shown when a list has no items. */
  notFoundContent?: ReactNode;
  /** Fired when a list is scrolled. */
  onScroll?: (direction: TransferDirection, e: React.UIEvent<HTMLUListElement>) => void;
  /** Fired when the search value changes in either list. */
  onSearch?: (direction: TransferDirection, value: string) => void;
  style?: CSSProperties;
  className?: string;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    boxSizing: "border-box",
  },
  rootDisabled: {
    opacity: 0.5,
    pointerEvents: "none",
  },

  // ── List section ───────────────────────────────────────────────────
  section: {
    display: "flex",
    flexDirection: "column",
    width: "180px",
    height: "320px",
    backgroundColor: breeze.color.surface,
    border: `1px solid ${breeze.color.stroke}`,
    borderRadius: breeze.radius.md,
    overflow: "hidden",
    boxSizing: "border-box",
    flexShrink: 0,
  },

  // ── Header ─────────────────────────────────────────────────────────
  header: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "8px 12px",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    backgroundColor: breeze.color.surface2,
    flexShrink: 0,
  },
  headerTitle: {
    flex: "1",
    fontSize: breeze.text.sm,
    fontWeight: breeze.weight.semibold,
    color: breeze.color.text,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  headerCount: {
    fontSize: breeze.text.xs,
    color: breeze.color.text3,
    flexShrink: 0,
  },

  // ── Checkbox (inline, compact) ─────────────────────────────────────
  checkbox: {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "16px",
    height: "16px",
    flexShrink: 0,
    borderRadius: breeze.radius.sm,
    border: `1px solid ${breeze.color.strokeStrong}`,
    backgroundColor: "transparent",
    transitionProperty: "border-color, background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    cursor: "pointer",
    ":hover": { border: `1px solid ${breeze.color.text3}` },
  },
  checkboxChecked: {
    "&&": {
      border: `1px solid ${breeze.color.brand}`,
      backgroundColor: breeze.color.brand,
    },
  },
  checkboxIndeterminate: {
    "&&": {
      border: `1px solid ${breeze.color.brand}`,
      backgroundColor: breeze.color.brand,
    },
  },
  checkboxDisabled: {
    cursor: "not-allowed",
    opacity: 0.4,
  },
  checkIcon: {
    color: breeze.color.textOnBrand,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  dashIcon: {
    width: "8px",
    height: "2px",
    backgroundColor: breeze.color.textOnBrand,
    borderRadius: "1px",
  },

  // ── Search ─────────────────────────────────────────────────────────
  search: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    padding: "6px 8px",
    borderBottom: `1px solid ${breeze.color.stroke}`,
    flexShrink: 0,
  },
  searchInput: {
    flex: "1",
    minWidth: "0",
    border: "none",
    outline: "none",
    backgroundColor: "transparent",
    color: breeze.color.text,
    fontFamily: breeze.font.family,
    fontSize: breeze.text.xs,
    lineHeight: "18px",
    padding: 0,
    margin: 0,
    "::placeholder": { color: breeze.color.text3 },
  },
  searchIcon: {
    color: breeze.color.text3,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  searchClear: {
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
    flexShrink: 0,
    ":hover": { color: breeze.color.text },
  },

  // ── List body ──────────────────────────────────────────────────────
  body: {
    flex: "1",
    overflowY: "auto",
    minHeight: "0",
  },
  list: {
    listStyle: "none",
    margin: 0,
    padding: "4px 0",
  },
  item: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "6px 12px",
    cursor: "pointer",
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": { backgroundColor: breeze.color.cardHover },
  },
  itemDisabled: {
    cursor: "not-allowed",
    opacity: 0.4,
    ":hover": { backgroundColor: "transparent" },
  },
  itemContent: {
    flex: "1",
    minWidth: "0",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    fontSize: breeze.text.sm,
    color: breeze.color.text,
  },

  // ── Empty ──────────────────────────────────────────────────────────
  empty: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    minHeight: "80px",
    fontSize: breeze.text.sm,
    color: breeze.color.text3,
  },

  // ── Footer ─────────────────────────────────────────────────────────
  footer: {
    borderTop: `1px solid ${breeze.color.stroke}`,
    padding: "6px 8px",
    flexShrink: 0,
  },

  // ── Actions (center buttons) ───────────────────────────────────────
  actions: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "8px",
    flexShrink: 0,
    alignSelf: "center",
  },
  actionBtn: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "28px",
    height: "28px",
    border: `1px solid ${breeze.color.stroke}`,
    borderRadius: breeze.radius.sm,
    backgroundColor: breeze.color.surface,
    color: breeze.color.text2,
    cursor: "pointer",
    padding: 0,
    transitionProperty: "background-color, border-color, color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": {
      border: `1px solid ${breeze.color.brand}`,
      color: breeze.color.brand,
    },
  },
  actionBtnDisabled: {
    cursor: "not-allowed",
    pointerEvents: "none",
    // Muted fill so the button stays visible against the panel instead of
    // dissolving into it.
    backgroundColor: breeze.color.surface2,
    border: `1px solid ${breeze.color.stroke}`,
    color: breeze.color.text3,
  },
  actionBtnPrimary: {
    "&&": {
      border: `1px solid ${breeze.color.brand}`,
      backgroundColor: breeze.color.brandSoft,
      color: breeze.color.brand,
    },
    ":hover": {
      "&&": {
        border: `1px solid ${breeze.color.brandHover}`,
        backgroundColor: breeze.color.brandHover,
        color: breeze.color.textOnBrand,
      },
    },
  },
});

// ── Helpers ───────────────────────────────────────────────────────────

/** Extract the key from a record. */
function getKey<RecordType extends TransferItem>(
  item: RecordType,
  rowKey?: (record: RecordType) => string,
): string {
  if (rowKey) return rowKey(item);
  return item.key ?? "";
}

/** Default filter: case-insensitive substring match on the stringified rendered label. */
function defaultFilter<RecordType extends TransferItem>(
  inputValue: string,
  item: RecordType,
  _direction: TransferDirection,
  render?: (item: RecordType) => ReactNode,
): boolean {
  if (!inputValue) return true;
  const label = render ? render(item) : (item.title as string) ?? item.key ?? "";
  const text = typeof label === "string" ? label : String(label ?? "");
  return text.toLowerCase().includes(inputValue.toLowerCase());
}

// ── Check icon (inline SVG, matches Checkbox component) ───────────────

function CheckMark({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M3.37 10.17a.5.5 0 0 0-.74.66l4 4.5c.19.22.52.23.72.02l10.5-10.5a.5.5 0 0 0-.7-.7L7.02 14.27z"
        fill="currentColor"
      />
    </svg>
  );
}

// ── Component ─────────────────────────────────────────────────────────

export const Transfer = forwardRef(function Transfer<RecordType extends TransferItem = TransferItem>(
  {
    dataSource = [],
    targetKeys: targetKeysProp,
    selectedKeys: selectedKeysProp,
    onChange,
    onSelectChange,
    render,
    titles,
    operations,
    showSearch = false,
    filterOption,
    searchPlaceholder = "Search",
    disabled = false,
    oneWay = false,
    showSelectAll = true,
    selectAllLabels,
    footer,
    rowKey,
    listStyle,
    notFoundContent = "No data",
    onScroll,
    onSearch,
    style,
    className,
  }: TransferProps<RecordType>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  const styles = useStyles();
  const rootRef = useRef<HTMLDivElement | null>(null);

  // Combine forwarded ref + inner ref.
  const setRefs = useCallback(
    (el: HTMLDivElement | null) => {
      rootRef.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = el;
    },
    [ref],
  );

  // ── Controlled / uncontrolled state ───────────────────────────────
  const isTargetControlled = targetKeysProp !== undefined;
  const isSelectedControlled = selectedKeysProp !== undefined;
  const [internalTargetKeys, setInternalTargetKeys] = useState<string[]>([]);
  const [internalSelectedKeys, setInternalSelectedKeys] = useState<string[]>([]);

  const targetKeys = isTargetControlled ? targetKeysProp! : internalTargetKeys;
  const selectedKeys = isSelectedControlled ? selectedKeysProp! : internalSelectedKeys;

  // ── Split data into source / target ────────────────────────────────
  const targetSet = useMemo(() => new Set(targetKeys), [targetKeys]);

  const { sourceData, targetData } = useMemo(() => {
    const source: RecordType[] = [];
    const target: RecordType[] = [];
    for (const item of dataSource) {
      const k = getKey(item, rowKey);
      if (targetSet.has(k)) target.push(item);
      else source.push(item);
    }
    return { sourceData: source, targetData: target };
  }, [dataSource, targetSet, rowKey]);

  // ── Search state ───────────────────────────────────────────────────
  const [sourceSearch, setSourceSearch] = useState("");
  const [targetSearch, setTargetSearch] = useState("");

  // ── Filtered items (respecting search) ─────────────────────────────
  const filterFn = useCallback(
    (input: string, item: RecordType, direction: TransferDirection) => {
      if (filterOption) return filterOption(input, item, direction);
      return defaultFilter(input, item, direction, render);
    },
    [filterOption, render],
  );

  const filteredSourceData = useMemo(
    () => sourceData.filter((item) => filterFn(sourceSearch, item, "left")),
    [sourceData, sourceSearch, filterFn],
  );
  const filteredTargetData = useMemo(
    () => targetData.filter((item) => filterFn(targetSearch, item, "right")),
    [targetData, targetSearch, filterFn],
  );

  // ── Selection helpers ──────────────────────────────────────────────
  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys]);

  const sourceSelectedKeys = useMemo(
    () => selectedKeys.filter((k) => sourceData.some((item) => getKey(item, rowKey) === k)),
    [selectedKeys, sourceData, rowKey],
  );
  const targetSelectedKeys = useMemo(
    () => selectedKeys.filter((k) => targetData.some((item) => getKey(item, rowKey) === k)),
    [selectedKeys, targetData, rowKey],
  );

  const toggleItem = useCallback(
    (key: string) => {
      if (disabled) return;
      const next = selectedSet.has(key)
        ? selectedKeys.filter((k) => k !== key)
        : [...selectedKeys, key];
      if (!isSelectedControlled) setInternalSelectedKeys(next);
      const newSource = next.filter((k) => sourceData.some((item) => getKey(item, rowKey) === k));
      const newTarget = next.filter((k) => targetData.some((item) => getKey(item, rowKey) === k));
      onSelectChange?.(newSource, newTarget);
    },
    [disabled, selectedSet, selectedKeys, isSelectedControlled, sourceData, targetData, rowKey, onSelectChange],
  );

  // ── Select all (visible, non-disabled items) ───────────────────────
  const sourceVisibleKeys = useMemo(
    () => filteredSourceData.filter((item) => !item.disabled).map((item) => getKey(item, rowKey)),
    [filteredSourceData, rowKey],
  );
  const targetVisibleKeys = useMemo(
    () => filteredTargetData.filter((item) => !item.disabled).map((item) => getKey(item, rowKey)),
    [filteredTargetData, rowKey],
  );

  const sourceAllChecked = sourceVisibleKeys.length > 0 && sourceVisibleKeys.every((k) => selectedSet.has(k));
  const sourceIndeterminate = !sourceAllChecked && sourceVisibleKeys.some((k) => selectedSet.has(k));
  const targetAllChecked = targetVisibleKeys.length > 0 && targetVisibleKeys.every((k) => selectedSet.has(k));
  const targetIndeterminate = !targetAllChecked && targetVisibleKeys.some((k) => selectedSet.has(k));

  const toggleSelectAll = useCallback(
    (direction: TransferDirection) => {
      if (disabled) return;
      const visibleKeys = direction === "left" ? sourceVisibleKeys : targetVisibleKeys;
      const allChecked = direction === "left" ? sourceAllChecked : targetAllChecked;
      // Remove all visible keys from selection, then add them back if we're checking.
      const remaining = selectedKeys.filter((k) => !visibleKeys.includes(k));
      const next = allChecked ? remaining : [...remaining, ...visibleKeys];
      if (!isSelectedControlled) setInternalSelectedKeys(next);
      const newSource = next.filter((k) => sourceData.some((item) => getKey(item, rowKey) === k));
      const newTarget = next.filter((k) => targetData.some((item) => getKey(item, rowKey) === k));
      onSelectChange?.(newSource, newTarget);
    },
    [disabled, sourceVisibleKeys, targetVisibleKeys, sourceAllChecked, targetAllChecked, selectedKeys, isSelectedControlled, sourceData, targetData, rowKey, onSelectChange],
  );

  // ── Move items ─────────────────────────────────────────────────────
  const moveTo = useCallback(
    (direction: TransferDirection) => {
      if (disabled) return;
      const moveKeys = direction === "right"
        ? sourceSelectedKeys
        : targetSelectedKeys;
      if (moveKeys.length === 0) return;

      const moveSet = new Set(moveKeys);
      let nextTargetKeys: string[];
      if (direction === "right") {
        nextTargetKeys = [...targetKeys, ...moveKeys];
      } else {
        nextTargetKeys = targetKeys.filter((k) => !moveSet.has(k));
      }

      if (!isTargetControlled) setInternalTargetKeys(nextTargetKeys);

      // Clear the moved items from selection.
      const nextSelected = selectedKeys.filter((k) => !moveSet.has(k));
      if (!isSelectedControlled) setInternalSelectedKeys(nextSelected);

      onChange?.(nextTargetKeys, direction, moveKeys);

      // Re-emit select change with updated source/target split.
      const newSource = nextSelected.filter((k) =>
        dataSource.some((item) => getKey(item, rowKey) === k && !nextTargetKeys.includes(k)),
      );
      const newTarget = nextSelected.filter((k) =>
        dataSource.some((item) => getKey(item, rowKey) === k && nextTargetKeys.includes(k)),
      );
      onSelectChange?.(newSource, newTarget);
    },
    [disabled, sourceSelectedKeys, targetSelectedKeys, targetKeys, isTargetControlled, selectedKeys, isSelectedControlled, onChange, dataSource, rowKey, onSelectChange],
  );

  const canMoveRight = sourceSelectedKeys.length > 0 && !disabled;
  const canMoveLeft = targetSelectedKeys.length > 0 && !disabled && !oneWay;

  // ── Search handlers ────────────────────────────────────────────────
  const handleSearch = useCallback(
    (direction: TransferDirection, value: string) => {
      if (direction === "left") setSourceSearch(value);
      else setTargetSearch(value);
      onSearch?.(direction, value);
    },
    [onSearch],
  );

  // ── Render select-all label ────────────────────────────────────────
  const renderSelectAllLabel = (
    direction: TransferDirection,
    selectedCount: number,
    totalCount: number,
  ): ReactNode => {
    if (selectAllLabels) {
      if (typeof selectAllLabels === "function") {
        return selectAllLabels({ selectedCount, totalCount, direction });
      }
      return direction === "left" ? selectAllLabels[0] : selectAllLabels[1];
    }
    return null;
  };

  // ── Render a single list section ───────────────────────────────────
  const renderSection = (direction: TransferDirection) => {
    const isLeft = direction === "left";
    const data = isLeft ? filteredSourceData : filteredTargetData;
    const allData = isLeft ? sourceData : targetData;
    const searchValue = isLeft ? sourceSearch : targetSearch;
    const sectionSelectedKeys = isLeft ? sourceSelectedKeys : targetSelectedKeys;
    const allChecked = isLeft ? sourceAllChecked : targetAllChecked;
    const indeterminate = isLeft ? sourceIndeterminate : targetIndeterminate;
    const visibleKeys = isLeft ? sourceVisibleKeys : targetVisibleKeys;
    const title = titles ? (isLeft ? titles[0] : titles[1]) : isLeft ? "Source" : "Target";
    const isReadOnly = oneWay && !isLeft;

    const selectedCount = sectionSelectedKeys.length;
    const totalCount = allData.length;

    return (
      <div className={styles.section} style={listStyle}>
        {/* Header */}
        <div className={styles.header}>
          {showSelectAll && !isReadOnly && (
            <span
              role="checkbox"
              aria-checked={allChecked ? "true" : indeterminate ? "mixed" : "false"}
              className={[
                styles.checkbox,
                allChecked ? styles.checkboxChecked : undefined,
                indeterminate ? styles.checkboxIndeterminate : undefined,
                (disabled || visibleKeys.length === 0) ? styles.checkboxDisabled : undefined,
              ].filter(Boolean).join(" ")}
              onClick={() => {
                if (disabled || visibleKeys.length === 0) return;
                toggleSelectAll(direction);
              }}
            >
              {allChecked && <span className={styles.checkIcon}><CheckMark size={12} /></span>}
              {indeterminate && !allChecked && <span className={styles.dashIcon} />}
            </span>
          )}
          <span className={styles.headerTitle}>{title}</span>
          <span className={styles.headerCount}>
            {isReadOnly ? `${totalCount}` : `${selectedCount}/${totalCount}`}
          </span>
        </div>

        {/* Search */}
        {showSearch && !isReadOnly && (
          <div className={styles.search}>
            <span className={styles.searchIcon}><SearchRegular fontSize={12} /></span>
            <input
              className={styles.searchInput}
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={(e) => handleSearch(direction, e.target.value)}
              disabled={disabled}
            />
            {searchValue && (
              <button
                type="button"
                className={styles.searchClear}
                tabIndex={-1}
                onClick={() => handleSearch(direction, "")}
              >
                <DismissRegular fontSize={10} />
              </button>
            )}
          </div>
        )}

        {/* Body */}
        <div className={styles.body}>
          {data.length === 0 ? (
            <div className={styles.empty}>{notFoundContent}</div>
          ) : (
            <ul
              className={styles.list}
              onScroll={(e) => onScroll?.(direction, e as React.UIEvent<HTMLUListElement>)}
            >
              {data.map((item) => {
                const key = getKey(item, rowKey);
                const isSelected = selectedSet.has(key);
                const isItemDisabled = disabled || item.disabled;
                return (
                  <li
                    key={key}
                    className={[
                      styles.item,
                      isItemDisabled ? styles.itemDisabled : undefined,
                    ].filter(Boolean).join(" ")}
                    onClick={() => {
                      if (isItemDisabled || isReadOnly) return;
                      toggleItem(key);
                    }}
                  >
                    {!isReadOnly && (
                      <span
                        role="checkbox"
                        aria-checked={isSelected ? "true" : "false"}
                        className={[
                          styles.checkbox,
                          isSelected ? styles.checkboxChecked : undefined,
                          isItemDisabled ? styles.checkboxDisabled : undefined,
                        ].filter(Boolean).join(" ")}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isItemDisabled) return;
                          toggleItem(key);
                        }}
                      >
                        {isSelected && <span className={styles.checkIcon}><CheckMark size={12} /></span>}
                      </span>
                    )}
                    <span className={styles.itemContent}>
                      {render ? render(item) : (item.title as string) ?? key}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {footer && (
          <div className={styles.footer}>
            {footer(
              { direction, selectedKeys: sectionSelectedKeys, filteredItems: data },
              { direction },
            )}
          </div>
        )}
      </div>
    );
  };

  // ── Actions (center buttons) ───────────────────────────────────────
  const renderActions = () => {
    const toRightLabel = operations ? operations[0] : <ChevronRightRegular fontSize={14} />;
    const toLeftLabel = operations ? operations[1] : <ChevronLeftRegular fontSize={14} />;

    return (
      <div className={styles.actions}>
        <button
          type="button"
          className={[
            styles.actionBtn,
            canMoveRight ? styles.actionBtnPrimary : undefined,
            !canMoveRight ? styles.actionBtnDisabled : undefined,
          ].filter(Boolean).join(" ")}
          disabled={!canMoveRight}
          onClick={() => moveTo("right")}
          aria-label="Move to right"
        >
          {toRightLabel}
        </button>
        {!oneWay && (
          <button
            type="button"
            className={[
              styles.actionBtn,
              canMoveLeft ? styles.actionBtnPrimary : undefined,
              !canMoveLeft ? styles.actionBtnDisabled : undefined,
            ].filter(Boolean).join(" ")}
            disabled={!canMoveLeft}
            onClick={() => moveTo("left")}
            aria-label="Move to left"
          >
            {toLeftLabel}
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      ref={setRefs}
      className={[
        styles.root,
        disabled ? styles.rootDisabled : undefined,
        className,
      ].filter(Boolean).join(" ")}
      style={style}
    >
      {renderSection("left")}
      {renderActions()}
      {renderSection("right")}
    </div>
  );
});
