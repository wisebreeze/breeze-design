/**
 * BreezeCalendarPanel — the month / quarter / year grid shared by
 * DatePicker and Calendar.
 *
 * Four layouts of the same state machine:
 *   - "compact" (280px): the dropdown panel used inside DatePicker
 *   - "full" (100%): the large grid used by the standalone Calendar
 *
 * Selection is delegated to the caller: the panel only reports clicks and
 * hover. Range preview, selected set, disabled rules and the visible month
 * all come from props so the same grid can serve a picker and a page-level
 * calendar.
 */

import { useCallback, useMemo, useState, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { BreezeDate, breezeDate } from "./utils/dateUtils";
import { lunarLabel } from "./utils/lunarUtils";
import { ChevronLeftRegular, ChevronRightRegular } from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export type CalendarPickerType = "date" | "week" | "month" | "quarter" | "year";
export type CalendarLayout = "compact" | "full";

export interface CalendarCellInfo {
  /** Is the cell part of the month currently shown? */
  inMonth: boolean;
  /** Is this date one of the selected values? */
  selected: boolean;
  /** Inside a completed range, or the live hover preview of one. */
  inRange: boolean;
  /** Range start or end. */
  rangeEdge: boolean;
  isToday: boolean;
  disabled: boolean;
  /** Which grid produced the cell. */
  type: "date" | "month" | "quarter" | "year";
}

// ── Constants ─────────────────────────────────────────────────────────

export const WEEKDAYS_SHORT = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
export const WEEKDAYS_LONG = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// ── Helpers ───────────────────────────────────────────────────────────

export function isSameDate(
  a: BreezeDate | null | undefined,
  b: BreezeDate | null | undefined,
  picker: CalendarPickerType,
): boolean {
  if (!a || !b) return false;
  if (picker === "date") return a.isSame(b, "day");
  if (picker === "week") return a.isSame(b, "week");
  if (picker === "month") return a.isSame(b, "month");
  if (picker === "quarter") return a.isSame(b, "quarter");
  if (picker === "year") return a.isSame(b, "year");
  return a.isSame(b, "day");
}

export function isDateDisabled(
  date: BreezeDate,
  picker: CalendarPickerType,
  disabledDate?: (d: BreezeDate) => boolean,
  minDate?: BreezeDate,
  maxDate?: BreezeDate,
): boolean {
  const unit = picker === "date" || picker === "week" ? "day" : picker;
  if (minDate && date.isBefore(minDate, unit)) return true;
  if (maxDate && date.isAfter(maxDate, unit)) return true;
  if (disabledDate && disabledDate(date)) return true;
  return false;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  // ── Container ───────────────────────────────────────────────────────
  panelCompact: { width: "280px" },
  panelFull: { width: "100%" },

  // ── Header ──────────────────────────────────────────────────────────
  header: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    marginBottom: "8px",
  },
  headerFull: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    marginBottom: "16px",
    gap: "12px",
  },
  headerBtn: {
    display: "flex", alignItems: "center", justifyContent: "center",
    width: "28px", height: "28px", border: "none",
    backgroundColor: "transparent", color: breeze.color.text2,
    cursor: "pointer", borderRadius: breeze.radius.sm, padding: 0,
    ":hover": { backgroundColor: breeze.color.cardHover, color: breeze.color.text },
  },
  headerBtnFull: {
    display: "flex", alignItems: "center", justifyContent: "center",
    width: "32px", height: "32px", border: "none",
    backgroundColor: "transparent", color: breeze.color.text2,
    cursor: "pointer", borderRadius: breeze.radius.sm, padding: 0,
    transitionProperty: "background-color, color",
    transitionDuration: breeze.duration.fast,
    ":hover": { backgroundColor: breeze.color.cardHover, color: breeze.color.text },
  },
  headerLabel: {
    fontSize: breeze.text.sm, fontWeight: breeze.weight.semibold,
    color: breeze.color.text, cursor: "pointer", padding: "4px 8px",
    borderRadius: breeze.radius.sm, userSelect: "none",
    ":hover": { backgroundColor: breeze.color.cardHover },
  },
  headerLabelFull: {
    fontSize: breeze.text.xl, fontWeight: breeze.weight.semibold,
    color: breeze.color.text, cursor: "pointer", padding: "4px 8px",
    marginLeft: "-8px", borderRadius: breeze.radius.sm, userSelect: "none",
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.fast,
    ":hover": { backgroundColor: breeze.color.cardHover },
  },
  headerNav: { display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 },
  todayBtn: {
    border: "none", backgroundColor: "transparent",
    color: breeze.color.brand, fontSize: breeze.text.sm,
    fontWeight: breeze.weight.medium, cursor: "pointer",
    padding: "6px 10px", borderRadius: breeze.radius.sm,
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.fast,
    ":hover": { backgroundColor: breeze.color.brandSoft },
  },

  // ── Date grid (compact) ─────────────────────────────────────────────
  grid: { display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "2px" },
  gridFull: { display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0" },
  weekHeader: {
    display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "2px",
    marginBottom: "4px",
  },
  weekHeaderFull: {
    display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0",
    marginBottom: "6px",
  },
  weekDay: {
    textAlign: "center", fontSize: breeze.text.xs, color: breeze.color.text3,
    padding: "4px 0", userSelect: "none",
  },
  weekDayFull: {
    textAlign: "center", fontSize: breeze.text.xs, color: breeze.color.text3,
    fontWeight: breeze.weight.medium, padding: "6px 0", userSelect: "none",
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

  // ── Date grid (full) ────────────────────────────────────────────────
  // Two pseudo-element layers, both on the day-number centre line:
  //   ::before — the range bar: a 30px strip running edge-to-edge behind the
  //              number (transparent unless the day is in range)
  //   ::after  — the hover circle: 30px, same size and position as the chip
  // Keeping the bar slim instead of tinting the whole 52px cell is what makes
  // a range read as a range instead of a slab.
  cellFull: {
    position: "relative",
    display: "flex", flexDirection: "column", alignItems: "center",
    gap: "2px", minHeight: "52px",
    paddingTop: "4px", paddingBottom: "4px",
    border: "none", backgroundColor: "transparent",
    fontSize: breeze.text.sm, color: breeze.color.text,
    cursor: "pointer", userSelect: "none",
    "::before": {
      content: '""',
      position: "absolute",
      top: "4px",
      left: "0",
      right: "0",
      height: "30px",
      backgroundColor: "transparent",
      transitionProperty: "background-color",
      transitionDuration: breeze.duration.fast,
      pointerEvents: "none",
    },
    "::after": {
      content: '""',
      position: "absolute",
      top: "4px",
      left: "50%",
      width: "30px",
      height: "30px",
      marginLeft: "-15px",
      borderRadius: breeze.radius.full,
      backgroundColor: "transparent",
      transitionProperty: "background-color",
      transitionDuration: breeze.duration.fast,
      pointerEvents: "none",
    },
    ":hover::after": { backgroundColor: breeze.color.brandSoft },
  },
  // In-range days: light brand bar across the cell. The hover circle deepens
  // one step so it stays visible on top of the bar.
  cellFullBand: {
    "&&::before": { backgroundColor: breeze.color.brandSoft },
    "&&:hover::after": { backgroundColor: `color-mix(in srgb, ${breeze.color.brand} 16%, transparent)` },
  },
  // Range endpoints: the bar turns solid brand and only the outer side is
  // rounded, so start + band + end join into one capped bar. Hover adds a
  // light wash instead of a brand circle (invisible on solid brand).
  cellFullRangeStart: {
    "&&::before": {
      backgroundColor: breeze.color.brand,
      borderTopLeftRadius: breeze.radius.md,
      borderBottomLeftRadius: breeze.radius.md,
    },
    "&&:hover::after": { backgroundColor: `color-mix(in srgb, ${breeze.color.textOnBrand} 18%, transparent)` },
  },
  cellFullRangeEnd: {
    "&&::before": {
      backgroundColor: breeze.color.brand,
      borderTopRightRadius: breeze.radius.md,
      borderBottomRightRadius: breeze.radius.md,
    },
    "&&:hover::after": { backgroundColor: `color-mix(in srgb, ${breeze.color.textOnBrand} 18%, transparent)` },
  },
  cellExtraSolid: { color: breeze.color.textOnBrand, opacity: 0.9 },
  cellFullOtherMonth: { color: breeze.color.text3 },
  cellFullDisabled: {
    color: breeze.color.text3,
    cursor: "not-allowed",
    "&&:hover::after": { backgroundColor: "transparent" },
  },
  dayChip: {
    position: "relative",
    zIndex: 1,
    display: "inline-flex", alignItems: "center", justifyContent: "center",
    width: "30px", height: "30px", borderRadius: breeze.radius.full,
    lineHeight: "1", flexShrink: 0,
    transitionProperty: "background-color, color",
    transitionDuration: breeze.duration.fast,
  },
  dayChipSelected: {
    backgroundColor: breeze.color.brand,
    color: breeze.color.textOnBrand,
    fontWeight: breeze.weight.semibold,
    "&&:hover": { backgroundColor: breeze.color.brandHover, color: breeze.color.textOnBrand },
  },
  dayChipToday: {
    boxShadow: `inset 0 0 0 1px ${breeze.color.brand}`,
    color: breeze.color.brand,
    fontWeight: breeze.weight.semibold,
  },
  // Range endpoints: the solid fill lives on the cell's ::before bar, so the
  // chip itself stays transparent and only carries the on-brand text color.
  dayChipEdge: {
    backgroundColor: "transparent",
    color: breeze.color.textOnBrand,
    fontWeight: breeze.weight.semibold,
    "&&:hover": { backgroundColor: "transparent", color: breeze.color.textOnBrand },
  },
  cellExtra: {
    fontSize: "10px", lineHeight: "1.3", color: breeze.color.text3,
    maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis",
    whiteSpace: "nowrap", paddingInline: "2px",
  },
  // Lunar date under the day number. Inherits the cell's color so range
  // endpoints (on-brand) and disabled days stay legible without extra rules.
  cellLunar: {
    fontSize: "10px", lineHeight: "1.2", color: breeze.color.text3,
    maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis",
    whiteSpace: "nowrap", paddingInline: "2px", flexShrink: 0,
  },
  // One extra line of content needs a taller cell, otherwise the row clips.
  cellFullLunar: { minHeight: "60px" },

  // ── Month / Quarter / Year grid ─────────────────────────────────────
  monthGrid: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "4px" },
  monthGridFull: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" },
  monthCell: {
    display: "flex", alignItems: "center", justifyContent: "center",
    height: "48px", borderRadius: breeze.radius.sm,
    fontSize: breeze.text.sm, color: breeze.color.text,
    cursor: "pointer", userSelect: "none",
    ":hover": { backgroundColor: breeze.color.brandSoft, color: breeze.color.brand },
  },
  monthCellFull: {
    display: "flex", alignItems: "center", justifyContent: "center",
    height: "64px", borderRadius: breeze.radius.md,
    fontSize: breeze.text.base, color: breeze.color.text,
    cursor: "pointer", userSelect: "none",
    transitionProperty: "background-color, color",
    transitionDuration: breeze.duration.fast,
    ":hover": { backgroundColor: breeze.color.brandSoft, color: breeze.color.brand },
  },
  yearGrid: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "4px" },
});

// ── Panel ─────────────────────────────────────────────────────────────

export interface CalendarPanelProps {
  picker: CalendarPickerType;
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
  /** Grid density. "compact" is the picker panel, "full" the page calendar. */
  layout?: CalendarLayout;
  /** Extra content per day cell (full layout mostly). */
  cellRender?: (date: BreezeDate, info: CalendarCellInfo) => ReactNode;
  /** Render the lunar (农历) day under the number. Full layout only. */
  showLunar?: boolean;
  /** Renders a "Today" shortcut in the header when provided. */
  onToday?: () => void;
  /** Fired when the grid drills between date / month / year views. */
  onPanelModeChange?: (mode: "date" | "month" | "year") => void;
}

export function CalendarPanel({
  picker, viewDate, onViewDateChange, selected, hoveredDate, onHover,
  onSelect, disabledDate, minDate, maxDate, rangeMode, rangeStart, rangeEnd,
  selectingRange, layout = "compact", cellRender, showLunar, onToday, onPanelModeChange,
}: CalendarPanelProps) {
  const styles = useStyles();
  const full = layout === "full";
  const [panelMode, setPanelMode] = useState<"date" | "month" | "year">(
    picker === "month" ? "month" : picker === "year" ? "year" : "date",
  );
  // Week-mode row hover: tracks which week the pointer is over so the whole
  // row (all 7 days) highlights together, not just the single cell under the
  // cursor. Cleared on grid mouseleave.
  const [hoveredWeek, setHoveredWeek] = useState<BreezeDate | null>(null);

  const changeMode = useCallback((mode: "date" | "month" | "year") => {
    setPanelMode(mode);
    onPanelModeChange?.(mode);
  }, [onPanelModeChange]);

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
    if (panelMode === "date") {
      return full
        ? `${MONTHS_LONG[viewDate.month()]} ${viewDate.year()}`
        : `${viewDate.year()} ${MONTHS_SHORT[viewDate.month()]}`;
    }
    if (panelMode === "month") return `${viewDate.year()}`;
    const start = Math.floor(viewDate.year() / 10) * 10;
    return `${start} - ${start + 9}`;
  }, [full, panelMode, viewDate]);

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

  // ── Shared header ──────────────────────────────────────────────────
  // Compact keeps the picker's centred layout (arrow – label – arrow). Full
  // puts the label on the left and groups Today + arrows on the right, so the
  // two arrows have to live in one flex row instead of stacking as blocks.
  const prevBtn = (
    <button type="button" className={full ? styles.headerBtnFull : styles.headerBtn} onClick={goPrev}>
      <ChevronLeftRegular fontSize={full ? 16 : 14} />
    </button>
  );
  const nextBtn = (
    <button type="button" className={full ? styles.headerBtnFull : styles.headerBtn} onClick={goNext}>
      <ChevronRightRegular fontSize={full ? 16 : 14} />
    </button>
  );
  const label = (
    <span
      className={full ? styles.headerLabelFull : styles.headerLabel}
      onClick={() => changeMode(panelMode === "date" ? "month" : panelMode === "month" ? "year" : "date")}
    >
      {headerLabel}
    </span>
  );

  const header = full ? (
    <div className={styles.headerFull}>
      {label}
      <div className={styles.headerNav}>
        {onToday && (
          <button type="button" className={styles.todayBtn} onClick={onToday}>Today</button>
        )}
        {prevBtn}
        {nextBtn}
      </div>
    </div>
  ) : (
    <div className={styles.header}>
      {prevBtn}
      {label}
      {nextBtn}
    </div>
  );

  const wrapperClass = full ? styles.panelFull : styles.panelCompact;

  if (picker === "quarter") {
    return (
      <div className={wrapperClass}>
        {header}
        <div className={full ? styles.monthGridFull : styles.monthGrid}>
          {quarters.map((q) => {
            const qNum = Math.floor(q.month() / 3) + 1;
            const isSelected = selected.some((s) => s.isSame(q, "quarter"));
            const isDisabled = isDateDisabled(q, "quarter", disabledDate, minDate, maxDate);
            return (
              <div
                key={qNum}
                className={[
                  full ? styles.monthCellFull : styles.monthCell,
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
      <div className={wrapperClass}>
        {header}
        <div className={full ? styles.monthGridFull : styles.yearGrid}>
          {years.map((y) => {
            const isSelected = selected.some((s) => s.isSame(y, "year"));
            const isDisabled = isDateDisabled(y, "year", disabledDate, minDate, maxDate);
            return (
              <div
                key={y.year()}
                className={[
                  full ? styles.monthCellFull : styles.monthCell,
                  isSelected ? styles.cellSelected : undefined,
                  isDisabled ? styles.cellDisabled : undefined,
                ].filter(Boolean).join(" ")}
                onClick={() => {
                  if (isDisabled) return;
                  if (picker === "year") { handleCellClick(y); }
                  else { onViewDateChange(y); changeMode("month"); }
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
      <div className={wrapperClass}>
        {header}
        <div className={full ? styles.monthGridFull : styles.monthGrid}>
          {months.map((m) => {
            const isSelected = selected.some((s) => s.isSame(m, "month"));
            const isDisabled = isDateDisabled(m, "month", disabledDate, minDate, maxDate);
            return (
              <div
                key={m.month()}
                className={[
                  full ? styles.monthCellFull : styles.monthCell,
                  isSelected ? styles.cellSelected : undefined,
                  isDisabled ? styles.cellDisabled : undefined,
                ].filter(Boolean).join(" ")}
                onClick={() => {
                  if (isDisabled) return;
                  if (picker === "month") { handleCellClick(m); }
                  else { onViewDateChange(m); changeMode("date"); }
                }}
              >
                {full ? MONTHS_LONG[m.month()] : MONTHS_SHORT[m.month()]}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Date / Week grid ───────────────────────────────────────────────
  return (
    <div className={wrapperClass}>
      {header}
      <div className={full ? styles.weekHeaderFull : styles.weekHeader}>
        {(full ? WEEKDAYS_LONG : WEEKDAYS_SHORT).map((wd, i) => (
          <div key={i} className={full ? styles.weekDayFull : styles.weekDay}>{wd}</div>
        ))}
      </div>
      <div
        className={full ? styles.gridFull : styles.grid}
        onMouseLeave={() => {
          if (picker === "week") setHoveredWeek(null);
          if (rangeMode && selectingRange) onHover(null);
        }}
      >
        {days.map((d) => {
          const isOtherMonth = !d.isSame(viewDate, "month");
          const isSelected = selected.some((s) => isSameDate(s, d, picker));
          const isToday = d.isSame(breezeDate(), "day");
          const isDisabled = isDateDisabled(d, "date", disabledDate, minDate, maxDate);
          const isRangeStart = rangeMode && rangeStart && d.isSame(rangeStart, "day");
          const isRangeEnd = rangeMode && rangeEnd && d.isSame(rangeEnd, "day");
          const inRange = isInRange(d);
          const isWeekSelected = picker === "week" && selected.some((s) => s.isSame(d, "week"));
          const isMarked = !!(isSelected || isWeekSelected || isRangeStart || isRangeEnd);
          // Week-mode row hover: highlight every day in the hovered week,
          // except when the week is already selected or the day is disabled.
          const isWeekHovered = picker === "week" && !rangeMode && !!hoveredWeek && d.isSame(hoveredWeek, "week") && !isWeekSelected && !isDisabled;

          if (full) {
            const edgeStart = !!(rangeMode && isRangeStart);
            const edgeEnd = !!(rangeMode && isRangeEnd);
            const extra = cellRender?.(d, {
              inMonth: !isOtherMonth,
              selected: isMarked,
              inRange,
              rangeEdge: edgeStart || edgeEnd,
              isToday,
              disabled: isDisabled,
              type: "date",
            });
            return (
              <div
                key={d.format("YYYY-MM-DD")}
                className={[
                  styles.cellFull,
                  showLunar ? styles.cellFullLunar : undefined,
                  isOtherMonth ? styles.cellFullOtherMonth : undefined,
                  inRange ? styles.cellFullBand : undefined,
                  edgeStart ? styles.cellFullRangeStart : undefined,
                  edgeEnd ? styles.cellFullRangeEnd : undefined,
                  isDisabled ? styles.cellFullDisabled : undefined,
                ].filter(Boolean).join(" ")}
                onClick={() => handleCellClick(d)}
                onMouseEnter={() => rangeMode && onHover(d)}
              >
                <span
                  className={[
                    styles.dayChip,
                    edgeStart || edgeEnd
                      ? styles.dayChipEdge
                      : isMarked ? styles.dayChipSelected : undefined,
                    isToday && !isMarked ? styles.dayChipToday : undefined,
                  ].filter(Boolean).join(" ")}
                >
                  {d.date()}
                </span>
                {showLunar && (
                  <div
                    className={[styles.cellLunar, edgeStart || edgeEnd ? styles.cellExtraSolid : undefined]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    {lunarLabel(d.year(), d.month() + 1, d.date())}
                  </div>
                )}
                {extra != null && (
                  <div
                    className={[styles.cellExtra, edgeStart || edgeEnd ? styles.cellExtraSolid : undefined]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    {extra}
                  </div>
                )}
              </div>
            );
          }

          return (
            <div
              key={d.format("YYYY-MM-DD")}
              className={[
                styles.cell,
                isOtherMonth ? styles.cellOtherMonth : undefined,
                isWeekHovered ? styles.cellWeekHover : undefined,
                isToday && !isMarked ? styles.cellToday : undefined,
                isMarked ? styles.cellSelected : undefined,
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
