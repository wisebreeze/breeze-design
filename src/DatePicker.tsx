/**
 * BreezeDatePicker — date / week / month / quarter / year picker with
 * optional time selection, range mode, and multiple mode.
 *
 * Built on breezeDate for date math. The trigger visually matches Breeze Input
 * (filled / outline / underline × small / medium / large × status colors).
 * The dropdown is a custom calendar panel portalled to document.body.
 *
 * Modes:
 *   - Single (default): pick one date
 *   - Range (RangePicker): pick a start and end date
 *   - Multiple (multiple={true}): pick multiple individual dates
 *
 * Picker types (picker prop):
 *   - "date" (default): day-level selection
 *   - "week": select a week (Monday-based)
 *   - "month": select a month
 *   - "quarter": select a quarter (Q1–Q4)
 *   - "year": select a year
 *
 * Features:
 *   - showTime: adds a time panel (HH:mm:ss) below the calendar
 *   - format: custom display format (default depends on picker type)
 *   - presets: quick-select buttons (e.g. "Today", "Last 7 Days")
 *   - disabledDate: function to disable specific dates
 *   - minDate / maxDate: bound the selectable range
 *   - allowClear, disabled, readOnly
 *   - Keyboard: Arrow keys to navigate, Enter to select, Escape to close
 */

import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { BreezeDate, breezeDate } from "./utils/dateUtils";
import { Button } from "./Button";
import { TimePanel } from "./TimePicker";
import { useAnchoredPanel } from "./useAnchoredPanel";
import {
  ChevronDownRegular,
  ChevronLeftRegular,
  ChevronRightRegular,
  DismissRegular,
} from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export type DatePickerType = "date" | "week" | "month" | "quarter" | "year";
export type DatePickerSize = "small" | "medium" | "large";
export type DatePickerAppearance = "filled" | "outline" | "underline" | "none";
export type DatePickerStatus = "default" | "success" | "warning" | "error";

export interface DatePickerPreset {
  label: ReactNode;
  value: BreezeDate | BreezeDate[] | (() => BreezeDate | BreezeDate[]);
}

export interface DatePickerProps {
  /** Current value (controlled). BreezeDate for single, [BreezeDate, BreezeDate] for range, BreezeDate[] for multiple. */
  value?: BreezeDate | BreezeDate[] | [BreezeDate, BreezeDate] | null;
  /** Initial value (uncontrolled). */
  defaultValue?: BreezeDate | BreezeDate[] | [BreezeDate, BreezeDate] | null;
  /** Fired when the value changes. */
  onChange?: (
    value: BreezeDate | BreezeDate[] | [BreezeDate, BreezeDate] | null,
    dateString: string | string[],
  ) => void;
  /** Picker type. Default "date". */
  picker?: DatePickerType;
  /** Enable multiple date selection (single picker only). */
  multiple?: boolean;
  /** Show time selection panel. */
  showTime?: boolean;
  /** Display format. Default depends on picker type. */
  format?: string;
  /** Placeholder text. */
  placeholder?: ReactNode;
  /** Quick-select presets. */
  presets?: DatePickerPreset[];
  /** Disable specific dates. */
  disabledDate?: (current: BreezeDate) => boolean;
  /** Minimum selectable date. */
  minDate?: BreezeDate;
  /** Maximum selectable date. */
  maxDate?: BreezeDate;
  /** Show a clear (×) button. */
  allowClear?: boolean;
  /** Disable the entire picker. */
  disabled?: boolean;
  /** Read-only. */
  readOnly?: boolean;
  /** Size preset. Default "medium". */
  size?: DatePickerSize;
  /** Visual style. Default "filled". */
  appearance?: DatePickerAppearance;
  /** Validation status. */
  status?: DatePickerStatus;
  /** Fired when the dropdown visibility changes. */
  onOpenChange?: (open: boolean) => void;
  /** Custom suffix icon. */
  suffixIcon?: ReactNode;
  style?: CSSProperties;
  className?: string;
}

export interface RangePickerProps extends Omit<DatePickerProps, "value" | "defaultValue" | "onChange" | "multiple"> {
  value?: [BreezeDate, BreezeDate] | null;
  defaultValue?: [BreezeDate, BreezeDate] | null;
  onChange?: (value: [BreezeDate, BreezeDate] | null, dateString: [string, string]) => void;
  /** Placeholder for the start and end inputs. */
  placeholders?: [ReactNode, ReactNode];
  /** Separator between the two inputs. */
  separator?: ReactNode;
}

// ── Constants ─────────────────────────────────────────────────────────

const WEEKDAYS_SHORT = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const WEEKDAYS_MIN = ["S", "M", "T", "W", "T", "F", "S"];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const QUARTERS = ["Q1", "Q2", "Q3", "Q4"];

const DEFAULT_FORMATS: Record<DatePickerType, string> = {
  date: "YYYY-MM-DD",
  week: "YYYY-[W]ww",
  month: "YYYY-MM",
  quarter: "YYYY-[Q]Q",
  year: "YYYY",
};

const TIME_FORMAT = "HH:mm:ss";

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  // ── Trigger (matches Select/Input visual style) ─────────────────────
  root: {
    position: "relative",
    display: "inline-flex",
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
  none: { backgroundColor: "transparent", border: "none" },
  statusSuccess: {}, statusWarning: {}, statusError: {},
  focused: {},
  disabled: { cursor: "not-allowed", opacity: 0.5, pointerEvents: "none" },

  prefix: {
    display: "flex", alignItems: "center", flexShrink: 0,
    color: breeze.color.text3, paddingLeft: "8px",
  },
  prefixLarge: { paddingLeft: "12px" },
  selection: {
    flex: "1", minWidth: "0", display: "flex", alignItems: "center",
    gap: "4px", paddingInline: "12px", minHeight: "100%",
  },
  selectionSmall: { paddingInline: "8px" },
  selectionLarge: { paddingInline: "16px" },
  label: {
    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
    color: breeze.color.text, fontSize: breeze.text.sm, lineHeight: "20px",
    flex: "1", minWidth: "0",
  },
  labelLarge: { fontSize: breeze.text.base },
  placeholder: { color: breeze.color.text3, userSelect: "none" },

  // Multiple-mode date tags (mirror Select's tag styles; single row, clip with
  // a right-edge fade so horizontal overflow reads as a soft gradient)
  tagsWrap: {
    display: "flex",
    alignItems: "center",
    flexWrap: "nowrap",
    gap: "4px",
    width: "100%",
    maxHeight: "24px",
    overflow: "hidden",
    maskImage: "linear-gradient(to right, black calc(100% - 20px), transparent)",
    WebkitMaskImage: "linear-gradient(to right, black calc(100% - 20px), transparent)",
  },
  dateTag: {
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
  dateTagText: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  dateTagClose: {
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
  separator: {
    color: breeze.color.text3, flexShrink: 0, fontSize: breeze.text.sm,
  },
  actions: {
    display: "flex", alignItems: "center", gap: "2px",
    flexShrink: 0, paddingRight: "8px", color: breeze.color.text3,
  },
  actionsLarge: { paddingRight: "12px" },
  actionBtn: {
    display: "flex", alignItems: "center", justifyContent: "center",
    width: "16px", height: "16px", border: "none",
    backgroundColor: "transparent", color: breeze.color.text3,
    cursor: "pointer", padding: 0, flexShrink: 0,
    ":hover": { color: breeze.color.text },
  },
  chevron: {
    transitionProperty: "transform", transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
  },
  chevronOpen: { transform: "rotate(180deg)" },

  // ── Dropdown panel ──────────────────────────────────────────────────
  panel: {
    position: "fixed",
    backgroundColor: breeze.color.elevated,
    borderRadius: breeze.radius.md,
    boxShadow: breeze.shadow.lg,
    padding: "12px",
    zIndex: 1000002,
    boxSizing: "border-box",
    animationName: {
      from: { opacity: "0", transform: "scale(0.96)" },
      to: { opacity: "1", transform: "scale(1)" },
    },
    animationDuration: breeze.duration.fast,
    animationTimingFunction: breeze.ease.out,
  },
  panelClosing: {
    // `&&` so the exit animation reliably wins over the base enter rule,
    // and `forwards` so the panel stays faded out between the animation
    // ending and the unmount timer firing (otherwise it flashes back to
    // opacity 1 for a frame).
    "&&": {
      animationName: {
        from: { opacity: "1", transform: "scale(1)" },
        to: { opacity: "0", transform: "scale(0.96)" },
      },
      animationDuration: breeze.duration.fast,
      animationTimingFunction: breeze.ease.standard,
      animationFillMode: "forwards",
      transformOrigin: "center top",
    },
  },
  panelWithPresets: { display: "flex", gap: "0" },
  presets: {
    flexShrink: 0, width: "120px", paddingInlineEnd: "12px",
    borderRight: `1px solid ${breeze.color.stroke}`,
    marginInlineEnd: "12px",
  },
  presetBtn: {
    display: "block", width: "100%", textAlign: "left",
    padding: "6px 8px", border: "none",
    backgroundColor: "transparent", color: breeze.color.text2,
    fontSize: breeze.text.sm, cursor: "pointer",
    borderRadius: breeze.radius.sm,
    ":hover": { backgroundColor: breeze.color.cardHover, color: breeze.color.text },
  },

  // ── Calendar header ─────────────────────────────────────────────────
  header: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    marginBottom: "8px",
  },
  headerBtn: {
    display: "flex", alignItems: "center", justifyContent: "center",
    width: "28px", height: "28px", border: "none",
    backgroundColor: "transparent", color: breeze.color.text2,
    cursor: "pointer", borderRadius: breeze.radius.sm, padding: 0,
    ":hover": { backgroundColor: breeze.color.cardHover, color: breeze.color.text },
  },
  headerLabel: {
    fontSize: breeze.text.sm, fontWeight: breeze.weight.semibold,
    color: breeze.color.text, cursor: "pointer", padding: "4px 8px",
    borderRadius: breeze.radius.sm, userSelect: "none",
    ":hover": { backgroundColor: breeze.color.cardHover },
  },

  // ── Date grid ───────────────────────────────────────────────────────
  grid: { display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "2px" },
  weekHeader: {
    display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "2px",
    marginBottom: "4px",
  },
  weekDay: {
    textAlign: "center", fontSize: breeze.text.xs, color: breeze.color.text3,
    padding: "4px 0", userSelect: "none",
  },
  cell: {
    display: "flex", alignItems: "center", justifyContent: "center",
    height: "32px", borderRadius: breeze.radius.sm,
    fontSize: breeze.text.sm, color: breeze.color.text,
    cursor: "pointer", userSelect: "none", transitionProperty: "background-color, color",
    transitionDuration: breeze.duration.fast,
    // Hover is a light brand tint (not the neutral cardHover grey) so it reads
    // as "one step stronger than rest" and stays in the same color family as
    // the selected / in-range states instead of fighting them.
    ":hover": { backgroundColor: breeze.color.brandSoft, color: breeze.color.brand },
  },
  cellDisabled: { color: breeze.color.text3, cursor: "not-allowed", ":hover": { backgroundColor: "transparent", color: breeze.color.text3 } },
  cellToday: { fontWeight: breeze.weight.semibold, border: `1px solid ${breeze.color.brand}` },
  // Selected is the strongest state. Use a low-saturation brand tint
  // (brandSoft) background with brand-colored text for contrast, matching the
  // Menu itemSelected pattern. Hover deepens the tint one step
  // (menu-selected-hover). Range start/end stay distinguishable from the
  // in-range band via bold brand text + restored rounded corners.
  cellSelected: {
    backgroundColor: breeze.color.brandSoft,
    color: breeze.color.brand,
    fontWeight: breeze.weight.semibold,
    ":hover": { backgroundColor: "var(--breeze-menu-selected-hover)", color: breeze.color.brand },
  },
  // In-range days keep their tint on hover; just deepen it a step so the
  // grey cardHover never swallows the range band.
  cellInRange: {
    backgroundColor: breeze.color.brandSoft,
    borderRadius: "0",
    ":hover": { backgroundColor: `color-mix(in srgb, ${breeze.color.brand} 20%, transparent)` },
  },
  cellRangeStart: { borderTopLeftRadius: breeze.radius.sm, borderBottomLeftRadius: breeze.radius.sm },
  cellRangeEnd: { borderTopRightRadius: breeze.radius.sm, borderBottomRightRadius: breeze.radius.sm },
  cellOtherMonth: { color: breeze.color.text3 },
  // Week-mode row hover: same brand tint as the single-cell hover, applied to
  // every day in the hovered week so the whole row reads as one unit. Defined
  // after cellOtherMonth so its color wins over the dimmed other-month text.
  cellWeekHover: {
    backgroundColor: breeze.color.brandSoft,
    color: breeze.color.brand,
  },

  // ── Month / Quarter / Year grid ─────────────────────────────────────
  monthGrid: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "4px" },
  monthCell: {
    display: "flex", alignItems: "center", justifyContent: "center",
    height: "48px", borderRadius: breeze.radius.sm,
    fontSize: breeze.text.sm, color: breeze.color.text,
    cursor: "pointer", userSelect: "none",
    ":hover": { backgroundColor: breeze.color.brandSoft, color: breeze.color.brand },
  },
  yearGrid: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "4px" },

  // ── Calendar + Time side-by-side (showTime) ────────────────────────
  // When showTime is on, the calendar sits on the left and the time columns
  // on the right (left-right) instead of stacked top-to-bottom. A vertical
  // stroke separates them; the time side stretches to the calendar height and
  // centers its columns vertically.
  calendarWithTime: {
    display: "flex",
    alignItems: "stretch",
  },
  timeSide: {
    borderLeft: `1px solid ${breeze.color.stroke}`,
    paddingLeft: "12px",
    marginLeft: "12px",
    display: "flex",
    alignItems: "center",
    alignSelf: "stretch",
  },

  // ── Footer ──────────────────────────────────────────────────────────
  footer: {
    marginTop: "8px", paddingTop: "8px",
    borderTop: `1px solid ${breeze.color.stroke}`,
    display: "flex", justifyContent: "flex-end", gap: "8px",
  },
});

// ── Helpers ───────────────────────────────────────────────────────────

function isSameDate(a: BreezeDate | null | undefined, b: BreezeDate | null | undefined, picker: DatePickerType): boolean {
  if (!a || !b) return false;
  if (picker === "date") return a.isSame(b, "day");
  if (picker === "week") return a.isSame(b, "week");
  if (picker === "month") return a.isSame(b, "month");
  if (picker === "quarter") return a.isSame(b, "quarter");
  if (picker === "year") return a.isSame(b, "year");
  return a.isSame(b, "day");
}

function isDateDisabled(date: BreezeDate, picker: DatePickerType, disabledDate?: (d: BreezeDate) => boolean, minDate?: BreezeDate, maxDate?: BreezeDate): boolean {
  if (minDate && date.isBefore(minDate, picker === "date" || picker === "week" ? "day" : picker)) return true;
  if (maxDate && date.isAfter(maxDate, picker === "date" || picker === "week" ? "day" : picker)) return true;
  if (disabledDate && disabledDate(date)) return true;
  return false;
}

function startOfQuarter(date: BreezeDate): BreezeDate {
  const q = Math.floor(date.month() / 3);
  return date.month(q * 3).startOf("month");
}

// ── Calendar Panel ────────────────────────────────────────────────────

interface CalendarPanelProps {
  picker: DatePickerType;
  viewDate: BreezeDate;
  onViewDateChange: (d: BreezeDate) => void;
  selected: BreezeDate[];
  hoveredDate: BreezeDate | null;
  onHover: (d: BreezeDate | null) => void;
  onSelect: (d: BreezeDate) => void;
  disabledDate?: (d: BreezeDate) => boolean;
  minDate?: BreezeDate;
  maxDate?: BreezeDate;
  rangeMode: boolean;
  rangeStart: BreezeDate | null;
  rangeEnd: BreezeDate | null;
  selectingRange: boolean;
}

function CalendarPanel({
  picker, viewDate, onViewDateChange, selected, hoveredDate, onHover,
  onSelect, disabledDate, minDate, maxDate, rangeMode, rangeStart, rangeEnd, selectingRange,
}: CalendarPanelProps) {
  const styles = useStyles();
  const [panelMode, setPanelMode] = useState<"date" | "month" | "year">(picker === "month" ? "month" : picker === "year" ? "year" : "date");
  // Week-mode row hover: tracks which week the pointer is over so the whole
  // row (all 7 days) highlights together, not just the single cell under the
  // cursor. Cleared on grid mouseleave.
  const [hoveredWeek, setHoveredWeek] = useState<BreezeDate | null>(null);

  // ── Navigation ─────────────────────────────────────────────────────
  const goPrev = useCallback(() => {
    if (picker === "quarter") onViewDateChange(viewDate.subtract(1, "year"));
    else if (panelMode === "date") onViewDateChange(viewDate.subtract(1, "month"));
    else if (panelMode === "month") onViewDateChange(viewDate.subtract(1, "year"));
    else onViewDateChange(viewDate.subtract(10, "year"));
  }, [panelMode, picker, viewDate, onViewDateChange]);

  const goNext = useCallback(() => {
    if (picker === "quarter") onViewDateChange(viewDate.add(1, "year"));
    else if (panelMode === "date") onViewDateChange(viewDate.add(1, "month"));
    else if (panelMode === "month") onViewDateChange(viewDate.add(1, "year"));
    else onViewDateChange(viewDate.add(10, "year"));
  }, [panelMode, picker, viewDate, onViewDateChange]);

  // ── Header label ───────────────────────────────────────────────────
  const headerLabel = useMemo(() => {
    if (panelMode === "date") return `${viewDate.year()} ${MONTHS_SHORT[viewDate.month()]}`;
    if (panelMode === "month") return `${viewDate.year()}`;
    const start = Math.floor(viewDate.year() / 10) * 10;
    return `${start} - ${start + 9}`;
  }, [panelMode, viewDate]);

  // ── Date grid (picker === "date" or "week") ────────────────────────
  const days = useMemo(() => {
    if (panelMode !== "date") return [];
    const start = viewDate.startOf("month");
    const end = viewDate.endOf("month");
    const gridStart = start.startOf("week");
    const gridEnd = end.endOf("week");
    const cells: BreezeDate[] = [];
    let d = gridStart;
    while (d.isBefore(gridEnd) || d.isSame(gridEnd, "day")) {
      cells.push(d);
      d = d.add(1, "day");
    }
    return cells;
  }, [panelMode, viewDate]);

  // ── Month grid (picker === "month" or panelMode === "month") ───────
  const months = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => viewDate.month(i));
  }, [viewDate]);

  // ── Year grid (panelMode === "year") ───────────────────────────────
  const years = useMemo(() => {
    const start = Math.floor(viewDate.year() / 10) * 10;
    return Array.from({ length: 10 }, (_, i) => viewDate.year(start + i));
  }, [viewDate]);

  // ── Quarter grid (picker === "quarter") ────────────────────────────
  const quarters = useMemo(() => {
    const yearStart = viewDate.startOf("year");
    return Array.from({ length: 4 }, (_, i) => yearStart.add(i * 3, "month"));
  }, [viewDate]);

  // ── Cell click ─────────────────────────────────────────────────────
  const handleCellClick = useCallback((d: BreezeDate) => {
    if (isDateDisabled(d, picker, disabledDate, minDate, maxDate)) return;
    onSelect(d);
  }, [picker, disabledDate, minDate, maxDate, onSelect]);

  // ── Check if a date is in range (for range mode hover preview) ─────
  const isInRange = useCallback((d: BreezeDate) => {
    if (!rangeMode || !rangeStart) return false;
    const end = selectingRange ? hoveredDate : rangeEnd;
    if (!end) return false;
    const s = rangeStart.isBefore(end) ? rangeStart : end;
    const e = rangeStart.isBefore(end) ? end : rangeStart;
    return d.isAfter(s, "day") && d.isBefore(e, "day");
  }, [rangeMode, rangeStart, rangeEnd, hoveredDate, selectingRange]);

  // ── Render ─────────────────────────────────────────────────────────
  if (picker === "quarter") {
    return (
      <div style={{ width: "280px" }}>
        <div className={styles.header}>
          <button type="button" className={styles.headerBtn} onClick={goPrev}><ChevronLeftRegular fontSize={14} /></button>
          <span className={styles.headerLabel}>{viewDate.year()}</span>
          <button type="button" className={styles.headerBtn} onClick={goNext}><ChevronRightRegular fontSize={14} /></button>
        </div>
        <div className={styles.monthGrid}>
          {quarters.map((q) => {
            const qNum = Math.floor(q.month() / 3) + 1;
            const isSelected = selected.some((s) => s.isSame(q, "quarter"));
            const isDisabled = isDateDisabled(q, "quarter", disabledDate, minDate, maxDate);
            return (
              <div
                key={qNum}
                className={[
                  styles.monthCell,
                  isSelected ? styles.cellSelected : undefined,
                  isDisabled ? styles.cellDisabled : undefined,
                ].filter(Boolean).join(" ")}
                onClick={() => !isDisabled && handleCellClick(q)}
              >
                Q{qNum}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (picker === "year" || panelMode === "year") {
    return (
      <div style={{ width: "280px" }}>
        <div className={styles.header}>
          <button type="button" className={styles.headerBtn} onClick={goPrev}><ChevronLeftRegular fontSize={14} /></button>
          <span className={styles.headerLabel} onClick={() => setPanelMode("date")}>{headerLabel}</span>
          <button type="button" className={styles.headerBtn} onClick={goNext}><ChevronRightRegular fontSize={14} /></button>
        </div>
        <div className={styles.yearGrid}>
          {years.map((y) => {
            const isSelected = selected.some((s) => s.isSame(y, "year"));
            const isDisabled = isDateDisabled(y, "year", disabledDate, minDate, maxDate);
            return (
              <div
                key={y.year()}
                className={[
                  styles.monthCell,
                  isSelected ? styles.cellSelected : undefined,
                  isDisabled ? styles.cellDisabled : undefined,
                ].filter(Boolean).join(" ")}
                onClick={() => {
                  if (isDisabled) return;
                  if (picker === "year") { handleCellClick(y); }
                  else { onViewDateChange(y); setPanelMode("month"); }
                }}
              >
                {y.year()}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (picker === "month" || panelMode === "month") {
    return (
      <div style={{ width: "280px" }}>
        <div className={styles.header}>
          <button type="button" className={styles.headerBtn} onClick={goPrev}><ChevronLeftRegular fontSize={14} /></button>
          <span className={styles.headerLabel} onClick={() => setPanelMode("year")}>{headerLabel}</span>
          <button type="button" className={styles.headerBtn} onClick={goNext}><ChevronRightRegular fontSize={14} /></button>
        </div>
        <div className={styles.monthGrid}>
          {months.map((m) => {
            const isSelected = selected.some((s) => s.isSame(m, "month"));
            const isDisabled = isDateDisabled(m, "month", disabledDate, minDate, maxDate);
            return (
              <div
                key={m.month()}
                className={[
                  styles.monthCell,
                  isSelected ? styles.cellSelected : undefined,
                  isDisabled ? styles.cellDisabled : undefined,
                ].filter(Boolean).join(" ")}
                onClick={() => {
                  if (isDisabled) return;
                  if (picker === "month") { handleCellClick(m); }
                  else { onViewDateChange(m); setPanelMode("date"); }
                }}
              >
                {MONTHS_SHORT[m.month()]}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Date / Week grid ───────────────────────────────────────────────
  return (
    <div style={{ width: "280px" }}>
      <div className={styles.header}>
        <button type="button" className={styles.headerBtn} onClick={goPrev}><ChevronLeftRegular fontSize={14} /></button>
        <span className={styles.headerLabel} onClick={() => setPanelMode("month")}>{headerLabel}</span>
        <button type="button" className={styles.headerBtn} onClick={goNext}><ChevronRightRegular fontSize={14} /></button>
      </div>
      <div className={styles.weekHeader}>
        {WEEKDAYS_SHORT.map((wd, i) => (
          <div key={i} className={styles.weekDay}>{wd}</div>
        ))}
      </div>
      <div className={styles.grid} onMouseLeave={() => picker === "week" && setHoveredWeek(null)}>
        {days.map((d) => {
          const isOtherMonth = !d.isSame(viewDate, "month");
          const isSelected = selected.some((s) => isSameDate(s, d, picker));
          const isToday = d.isSame(breezeDate(), "day");
          const isDisabled = isDateDisabled(d, "date", disabledDate, minDate, maxDate);
          const isRangeStart = rangeMode && rangeStart && d.isSame(rangeStart, "day");
          const isRangeEnd = rangeMode && rangeEnd && d.isSame(rangeEnd, "day");
          const inRange = isInRange(d);
          const isWeekSelected = picker === "week" && selected.some((s) => s.isSame(d, "week"));
          // Week-mode row hover: highlight every day in the hovered week,
          // except when the week is already selected or the day is disabled.
          const isWeekHovered = picker === "week" && !rangeMode && !!hoveredWeek && d.isSame(hoveredWeek, "week") && !isWeekSelected && !isDisabled;

          return (
            <div
              key={d.format("YYYY-MM-DD")}
              className={[
                styles.cell,
                isOtherMonth ? styles.cellOtherMonth : undefined,
                isWeekHovered ? styles.cellWeekHover : undefined,
                isToday && !isSelected && !isWeekSelected ? styles.cellToday : undefined,
                (isSelected || isWeekSelected || isRangeStart || isRangeEnd) ? styles.cellSelected : undefined,
                inRange ? styles.cellInRange : undefined,
                isRangeStart ? styles.cellRangeStart : undefined,
                isRangeEnd ? styles.cellRangeEnd : undefined,
                isDisabled ? styles.cellDisabled : undefined,
              ].filter(Boolean).join(" ")}
              onClick={() => handleCellClick(d)}
              onMouseEnter={() => {
                if (rangeMode) onHover(d);
                else if (picker === "week") setHoveredWeek(d);
              }}
            >
              {d.date()}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── DatePicker (single / multiple) ────────────────────────────────────

const DatePicker = forwardRef<HTMLDivElement, DatePickerProps>(
  function DatePicker(
    {
      value: valueProp, defaultValue, onChange, picker = "date", multiple = false,
      showTime = false, format, placeholder = "Select date", presets,
      disabledDate, minDate, maxDate, allowClear = false, disabled = false,
      readOnly = false, size = "medium", appearance = "filled", status = "default",
      onOpenChange, suffixIcon, style, className,
    },
    ref,
  ) {
    const styles = useStyles();
    const triggerRef = useRef<HTMLDivElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const closeAnimTimer = useRef<number | undefined>(undefined);
    const dismissTimeRef = useRef(0);

    const isControlled = valueProp !== undefined;
    const fmt = format ?? DEFAULT_FORMATS[picker];
    const fullFmt = showTime ? `${fmt} ${TIME_FORMAT}` : fmt;

    // ── Value state ───────────────────────────────────────────────────
    const [internalValue, setInternalValue] = useState<BreezeDate | BreezeDate[] | null>(
      () => (defaultValue ?? null) as BreezeDate | BreezeDate[] | null,
    );
    const rawValue = isControlled ? (valueProp as BreezeDate | BreezeDate[] | null) : internalValue;
    const selectedDates: BreezeDate[] = useMemo(() => {
      if (!rawValue) return [];
      if (multiple) return rawValue as BreezeDate[];
      return [rawValue as BreezeDate];
    }, [rawValue, multiple]);

    // ── UI state ──────────────────────────────────────────────────────
    const [open, setOpen] = useState(false);
    const [closing, setClosing] = useState(false);
    const { placement, placeInitial } = useAnchoredPanel(triggerRef, panelRef, open);
    const [viewDate, setViewDate] = useState<BreezeDate>(() => selectedDates[0] ?? breezeDate());
    const [timeValue, setTimeValue] = useState<BreezeDate | null>(selectedDates[0] ?? null);

    // ── Open / close ──────────────────────────────────────────────────
    const openPanel = useCallback(() => {
      if (disabled || readOnly) return;
      placeInitial();
      setClosing(false);
      setOpen(true);
      setViewDate(selectedDates[0] ?? breezeDate());
      setTimeValue(selectedDates[0] ?? null);
      onOpenChange?.(true);
    }, [disabled, readOnly, selectedDates, onOpenChange, placeInitial]);

    const closePanel = useCallback(() => {
      if (!open) return;
      setClosing(true);
      if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current);
      closeAnimTimer.current = window.setTimeout(() => {
        setOpen(false);
        setClosing(false);
        closeAnimTimer.current = undefined;
      }, 150);
      onOpenChange?.(false);
    }, [open, onOpenChange]);

    const handleDismiss = useCallback(() => {
      dismissTimeRef.current = Date.now();
      closePanel();
    }, [closePanel]);

    const handleTriggerClick = useCallback(() => {
      if (Date.now() - dismissTimeRef.current < 150) return;
      if (open) closePanel();
      else openPanel();
    }, [open, openPanel, closePanel]);

    // ── Select date ───────────────────────────────────────────────────
    const handleSelect = useCallback((d: BreezeDate) => {
      // Merge time from timeValue
      const withTime = showTime && timeValue ? d.hour(timeValue.hour()).minute(timeValue.minute()).second(timeValue.second()) : d;

      if (multiple) {
        const current = (rawValue as BreezeDate[]) ?? [];
        const idx = current.findIndex((s) => isSameDate(s, d, picker));
        let next: BreezeDate[];
        if (idx >= 0) {
          next = current.filter((_, i) => i !== idx);
        } else {
          next = [...current, withTime];
        }
        if (!isControlled) setInternalValue(next);
        onChange?.(next, next.map((n) => n.format(fullFmt)));
      } else {
        if (!isControlled) setInternalValue(withTime);
        // Keep the time selects in sync with the committed value so a
        // subsequent time tweak merges into the right date.
        if (showTime) setTimeValue(withTime);
        onChange?.(withTime, withTime.format(fullFmt));
        if (!showTime) closePanel();
      }
    }, [multiple, rawValue, picker, showTime, timeValue, isControlled, onChange, fullFmt, closePanel]);

    // ── Remove a single date (multiple mode) ──────────────────────────
    const removeDate = useCallback((e: React.MouseEvent, idx: number) => {
      e.stopPropagation();
      e.preventDefault();
      if (disabled || readOnly) return;
      const current = (rawValue as BreezeDate[]) ?? [];
      const next = current.filter((_, i) => i !== idx);
      if (!isControlled) setInternalValue(next);
      onChange?.(next, next.map((n) => n.format(fullFmt)));
    }, [disabled, readOnly, rawValue, isControlled, onChange, fullFmt]);

    // ── Clear ─────────────────────────────────────────────────────────
    const handleClear = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (disabled || readOnly) return;
      if (!isControlled) setInternalValue(null);
      onChange?.(null, "");
    }, [disabled, readOnly, isControlled, onChange]);

    // ── Display label ─────────────────────────────────────────────────
    const displayLabel = useMemo(() => {
      if (!rawValue) return "";
      if (multiple) {
        const arr = rawValue as BreezeDate[];
        if (arr.length === 0) return "";
        return `${arr.length} selected`;
      }
      return (rawValue as BreezeDate).format(fullFmt);
    }, [rawValue, multiple, fullFmt]);

    const hasValue = !!displayLabel;

    // ── Close on outside pointer-down ─────────────────────────────────
    useEffect(() => {
      if (!open) return;
      const onPointerDown = (e: PointerEvent) => {
        const target = e.target as Node | null;
        if (!target) return;
        if (panelRef.current?.contains(target)) return;
        if (triggerRef.current?.contains(target)) return;
        handleDismiss();
      };
      const timer = window.setTimeout(() => {
        document.addEventListener("pointerdown", onPointerDown, true);
      }, 0);
      return () => {
        window.clearTimeout(timer);
        document.removeEventListener("pointerdown", onPointerDown, true);
      };
    }, [open, handleDismiss]);

    useEffect(() => () => { if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current); }, []);

    // ── Classes ───────────────────────────────────────────────────────
    const sizeClass = size === "small" ? styles.rootSmall : size === "large" ? styles.rootLarge : undefined;
    const variantClass = appearance === "outline" ? styles.outline : appearance === "underline" ? styles.underline : appearance === "none" ? styles.none : styles.filled;
    const statusClass = status === "success" ? styles.statusSuccess : status === "warning" ? styles.statusWarning : status === "error" ? styles.statusError : undefined;
    const rootClasses = [styles.root, sizeClass, variantClass, statusClass, disabled && styles.disabled, className].filter(Boolean).join(" ");

    return (
      <>
        <div
          ref={(el) => {
            triggerRef.current = el;
            if (typeof ref === "function") ref(el);
            else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = el;
          }}
          className={rootClasses}
          style={style}
          onClick={handleTriggerClick}
          tabIndex={disabled ? -1 : 0}
          role="combobox"
          aria-expanded={open}
          aria-disabled={disabled}
        >
          <div className={[styles.selection, size === "small" ? styles.selectionSmall : size === "large" ? styles.selectionLarge : undefined].filter(Boolean).join(" ")}>
            {multiple && hasValue ? (
              <div className={styles.tagsWrap}>
                {(rawValue as BreezeDate[]).map((d, i) => (
                  <span key={i} className={styles.dateTag}>
                    <span className={styles.dateTagText} title={d.format(fullFmt)}>{d.format(fullFmt)}</span>
                    <button
                      type="button"
                      className={styles.dateTagClose}
                      tabIndex={-1}
                      aria-label="Remove"
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => removeDate(e, i)}
                    >
                      <DismissRegular fontSize={10} />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <span className={[styles.label, size === "large" ? styles.labelLarge : undefined, !hasValue ? styles.placeholder : undefined].filter(Boolean).join(" ")}>
                {hasValue ? displayLabel : placeholder}
              </span>
            )}
          </div>
          <div className={[styles.actions, size === "large" ? styles.actionsLarge : undefined].filter(Boolean).join(" ")}>
            {allowClear && hasValue && !disabled && !readOnly && (
              <button type="button" className={styles.actionBtn} tabIndex={-1} aria-label="Clear" onMouseDown={(e) => e.stopPropagation()} onClick={handleClear}>
                <DismissRegular fontSize={12} />
              </button>
            )}
            {suffixIcon ?? (
              <span className={[styles.chevron, open ? styles.chevronOpen : undefined].filter(Boolean).join(" ")}>
                <ChevronDownRegular fontSize={14} />
              </span>
            )}
          </div>
        </div>

        {open && placement && createPortal(
          <div
            ref={panelRef}
            className={[styles.panel, closing ? styles.panelClosing : undefined, presets ? styles.panelWithPresets : undefined].filter(Boolean).join(" ")}
            style={{ top: placement.top, left: placement.left }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {presets && (
              <div className={styles.presets}>
                {presets.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    className={styles.presetBtn}
                    onClick={() => {
                      const val = typeof p.value === "function" ? (p.value as () => BreezeDate | BreezeDate[])() : p.value;
                      if (multiple) {
                        const arr = val as BreezeDate[];
                        if (!isControlled) setInternalValue(arr);
                        onChange?.(arr, arr.map((n) => n.format(fullFmt)));
                      } else {
                        const d = val as BreezeDate;
                        if (!isControlled) setInternalValue(d);
                        onChange?.(d, d.format(fullFmt));
                        closePanel();
                      }
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
            <div>
              <div className={styles.calendarWithTime}>
                <CalendarPanel
                  picker={picker}
                  viewDate={viewDate}
                  onViewDateChange={setViewDate}
                  selected={selectedDates}
                  hoveredDate={null}
                  onHover={() => {}}
                  onSelect={handleSelect}
                  disabledDate={disabledDate}
                  minDate={minDate}
                  maxDate={maxDate}
                  rangeMode={false}
                  rangeStart={null}
                  rangeEnd={null}
                  selectingRange={false}
                />
                {showTime && (
                  <div className={styles.timeSide}>
                    <TimePanel
                      value={timeValue}
                      onChange={(d) => {
                        setTimeValue(d);
                        if (selectedDates[0]) {
                          const merged = selectedDates[0].hour(d.hour()).minute(d.minute()).second(d.second());
                          if (!isControlled) setInternalValue(merged);
                          onChange?.(merged, merged.format(fullFmt));
                        }
                      }}
                    />
                  </div>
                )}
              </div>
              {showTime && (
                <div className={styles.footer}>
                  <Button variant="primary" size="sm" onClick={closePanel}>OK</Button>
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
      </>
    );
  },
);

// ── RangePicker ───────────────────────────────────────────────────────

export const RangePicker = forwardRef<HTMLDivElement, RangePickerProps>(
  function RangePicker(
    {
      value: valueProp, defaultValue, onChange, picker = "date", showTime = false,
      format, placeholders = ["Start date", "End date"], separator = "~",
      presets, disabledDate, minDate, maxDate, allowClear = false, disabled = false,
      readOnly = false, size = "medium", appearance = "filled", status = "default",
      onOpenChange, suffixIcon, style, className,
    },
    ref,
  ) {
    const styles = useStyles();
    const triggerRef = useRef<HTMLDivElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const closeAnimTimer = useRef<number | undefined>(undefined);
    const dismissTimeRef = useRef(0);

    const isControlled = valueProp !== undefined;
    const fmt = format ?? DEFAULT_FORMATS[picker];
    const fullFmt = showTime ? `${fmt} ${TIME_FORMAT}` : fmt;

    const [internalValue, setInternalValue] = useState<[BreezeDate, BreezeDate] | null>(
      () => (defaultValue ?? null) as [BreezeDate, BreezeDate] | null,
    );
    const rawValue = isControlled ? (valueProp as [BreezeDate, BreezeDate] | null) : internalValue;

    const [open, setOpen] = useState(false);
    const [closing, setClosing] = useState(false);
    const { placement, placeInitial } = useAnchoredPanel(triggerRef, panelRef, open);
    const [viewDate, setViewDate] = useState<BreezeDate>(() => rawValue?.[0] ?? breezeDate());
    const [rangeStart, setRangeStart] = useState<BreezeDate | null>(rawValue?.[0] ?? null);
    const [rangeEnd, setRangeEnd] = useState<BreezeDate | null>(rawValue?.[1] ?? null);
    const [selectingEnd, setSelectingEnd] = useState(false);
    const [hoveredDate, setHoveredDate] = useState<BreezeDate | null>(null);

    const openPanel = useCallback(() => {
      if (disabled || readOnly) return;
      placeInitial();
      setClosing(false);
      setOpen(true);
      setViewDate(rawValue?.[0] ?? breezeDate());
      setRangeStart(rawValue?.[0] ?? null);
      setRangeEnd(rawValue?.[1] ?? null);
      setSelectingEnd(false);
      onOpenChange?.(true);
    }, [disabled, readOnly, rawValue, onOpenChange, placeInitial]);

    const closePanel = useCallback(() => {
      if (!open) return;
      setClosing(true);
      if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current);
      closeAnimTimer.current = window.setTimeout(() => {
        setOpen(false);
        setClosing(false);
        closeAnimTimer.current = undefined;
      }, 150);
      onOpenChange?.(false);
    }, [open, onOpenChange]);

    const handleDismiss = useCallback(() => {
      dismissTimeRef.current = Date.now();
      closePanel();
    }, [closePanel]);

    const handleTriggerClick = useCallback(() => {
      if (Date.now() - dismissTimeRef.current < 150) return;
      if (open) closePanel();
      else openPanel();
    }, [open, openPanel, closePanel]);

    // ── Range select ──────────────────────────────────────────────────
    const handleSelect = useCallback((d: BreezeDate) => {
      if (!selectingEnd) {
        // Selecting start
        setRangeStart(d);
        setRangeEnd(null);
        setSelectingEnd(true);
      } else {
        // Selecting end
        let start = rangeStart!;
        let end = d;
        if (end.isBefore(start)) { [start, end] = [end, start]; }
        setRangeEnd(end);
        setSelectingEnd(false);
        const val: [BreezeDate, BreezeDate] = [start, end];
        if (!isControlled) setInternalValue(val);
        onChange?.(val, [start.format(fullFmt), end.format(fullFmt)]);
        if (!showTime) closePanel();
      }
    }, [selectingEnd, rangeStart, isControlled, onChange, fullFmt, showTime, closePanel]);

    const handleClear = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (disabled || readOnly) return;
      setRangeStart(null);
      setRangeEnd(null);
      setSelectingEnd(false);
      if (!isControlled) setInternalValue(null);
      onChange?.(null, ["", ""]);
    }, [disabled, readOnly, isControlled, onChange]);

    const startLabel = rangeStart ? rangeStart.format(fullFmt) : "";
    const endLabel = rangeEnd ? rangeEnd.format(fullFmt) : "";
    const hasValue = !!(startLabel || endLabel);

    // ── Close on outside pointer-down ─────────────────────────────────
    useEffect(() => {
      if (!open) return;
      const onPointerDown = (e: PointerEvent) => {
        const target = e.target as Node | null;
        if (!target) return;
        if (panelRef.current?.contains(target)) return;
        if (triggerRef.current?.contains(target)) return;
        handleDismiss();
      };
      const timer = window.setTimeout(() => {
        document.addEventListener("pointerdown", onPointerDown, true);
      }, 0);
      return () => {
        window.clearTimeout(timer);
        document.removeEventListener("pointerdown", onPointerDown, true);
      };
    }, [open, handleDismiss]);

    useEffect(() => () => { if (closeAnimTimer.current) window.clearTimeout(closeAnimTimer.current); }, []);

    const sizeClass = size === "small" ? styles.rootSmall : size === "large" ? styles.rootLarge : undefined;
    const variantClass = appearance === "outline" ? styles.outline : appearance === "underline" ? styles.underline : appearance === "none" ? styles.none : styles.filled;
    const statusClass = status === "success" ? styles.statusSuccess : status === "warning" ? styles.statusWarning : status === "error" ? styles.statusError : undefined;
    const rootClasses = [styles.root, sizeClass, variantClass, statusClass, disabled && styles.disabled, className].filter(Boolean).join(" ");

    return (
      <>
        <div
          ref={(el) => {
            triggerRef.current = el;
            if (typeof ref === "function") ref(el);
            else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = el;
          }}
          className={rootClasses}
          style={style}
          onClick={handleTriggerClick}
          tabIndex={disabled ? -1 : 0}
          role="combobox"
          aria-expanded={open}
          aria-disabled={disabled}
        >
          <div className={[styles.selection, size === "small" ? styles.selectionSmall : size === "large" ? styles.selectionLarge : undefined].filter(Boolean).join(" ")}>
            <span className={[styles.label, size === "large" ? styles.labelLarge : undefined, !startLabel ? styles.placeholder : undefined].filter(Boolean).join(" ")}>
              {startLabel || placeholders[0]}
            </span>
            <span className={styles.separator}>{separator}</span>
            <span className={[styles.label, size === "large" ? styles.labelLarge : undefined, !endLabel ? styles.placeholder : undefined].filter(Boolean).join(" ")}>
              {endLabel || placeholders[1]}
            </span>
          </div>
          <div className={[styles.actions, size === "large" ? styles.actionsLarge : undefined].filter(Boolean).join(" ")}>
            {allowClear && hasValue && !disabled && !readOnly && (
              <button type="button" className={styles.actionBtn} tabIndex={-1} aria-label="Clear" onMouseDown={(e) => e.stopPropagation()} onClick={handleClear}>
                <DismissRegular fontSize={12} />
              </button>
            )}
            {suffixIcon ?? (
              <span className={[styles.chevron, open ? styles.chevronOpen : undefined].filter(Boolean).join(" ")}>
                <ChevronDownRegular fontSize={14} />
              </span>
            )}
          </div>
        </div>

        {open && placement && createPortal(
          <div
            ref={panelRef}
            className={[styles.panel, closing ? styles.panelClosing : undefined, presets ? styles.panelWithPresets : undefined].filter(Boolean).join(" ")}
            style={{ top: placement.top, left: placement.left }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {presets && (
              <div className={styles.presets}>
                {presets.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    className={styles.presetBtn}
                    onClick={() => {
                      const val = typeof p.value === "function" ? (p.value as () => BreezeDate | BreezeDate[])() : p.value;
                      const arr = val as BreezeDate[];
                      if (arr.length >= 2) {
                        const v: [BreezeDate, BreezeDate] = [arr[0], arr[1]];
                        setRangeStart(v[0]);
                        setRangeEnd(v[1]);
                        setSelectingEnd(false);
                        if (!isControlled) setInternalValue(v);
                        onChange?.(v, [v[0].format(fullFmt), v[1].format(fullFmt)]);
                        closePanel();
                      }
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
            <div>
              <CalendarPanel
                picker={picker}
                viewDate={viewDate}
                onViewDateChange={setViewDate}
                selected={[]}
                hoveredDate={hoveredDate}
                onHover={setHoveredDate}
                onSelect={handleSelect}
                disabledDate={disabledDate}
                minDate={minDate}
                maxDate={maxDate}
                rangeMode={true}
                rangeStart={rangeStart}
                rangeEnd={rangeEnd}
                selectingRange={selectingEnd}
              />
              {showTime && (
                <div className={styles.footer}>
                  <Button variant="primary" size="sm" onClick={closePanel}>OK</Button>
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
      </>
    );
  },
);

// Attach RangePicker as DatePicker.RangePicker
const CompoundedDatePicker = Object.assign(DatePicker, { RangePicker: RangePicker });
export { CompoundedDatePicker as DatePicker };
