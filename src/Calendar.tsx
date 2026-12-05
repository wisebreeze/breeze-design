/**
 * BreezeCalendar — a standalone month calendar built on the same grid that
 * powers DatePicker, without the trigger input or the dropdown.
 *
 * Two variants:
 *   - "fullscreen" (default): fills its container, large headline, range band,
 *     optional per-day content via cellRender.
 *   - "mini": the compact card version, same density as the picker panel.
 *
 * Two selection modes:
 *   - "single": one date
 *   - "range": click start, click end (reverse clicks are normalised), a third
 *     click starts a new range. Hover previews the pending range.
 *
 * The calendar is fully controlled or uncontrolled, like DatePicker.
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
import { BreezeDate, breezeDate } from "./utils/dateUtils";
import { CalendarPanel, type CalendarCellInfo, type CalendarLayout } from "./CalendarPanel";

// ── Types ─────────────────────────────────────────────────────────────

export type CalendarSelectionMode = "single" | "range";
export type CalendarVariant = "fullscreen" | "mini";
export type CalendarRange = [BreezeDate, BreezeDate];

export interface CalendarCellContext extends CalendarCellInfo {
  /** Which selection mode produced this render. */
  mode: CalendarSelectionMode;
}

export interface CalendarProps {
  /** Selected date (single) or [start, end] tuple (range). Controlled. */
  value?: BreezeDate | CalendarRange | null;
  /** Initial value for uncontrolled usage. */
  defaultValue?: BreezeDate | CalendarRange | null;
  /** Fired on selection. Formats are "YYYY-MM-DD" / ["YYYY-MM-DD", "YYYY-MM-DD"]. */
  onChange?: (value: BreezeDate | BreezeDate[] | null, dateString: string | string[]) => void;
  /** "single" (default) or "range". */
  selectionMode?: CalendarSelectionMode;
  /** "fullscreen" (default) or "mini". */
  variant?: CalendarVariant;
  /** Disable specific dates. */
  disabledDate?: (current: BreezeDate) => boolean;
  /** Minimum selectable date. */
  minDate?: BreezeDate;
  /** Maximum selectable date. */
  maxDate?: BreezeDate;
  /** Show the "Today" shortcut in the header. Default: fullscreen only. */
  showToday?: boolean;
  /**
   * Extra content rendered under the day number. Use this to plug in lunar
   * dates, festivals or events from your own data source — the component
   * ships no calendar data of its own.
   */
  cellRender?: (date: BreezeDate, info: CalendarCellContext) => ReactNode;
  /** Fired when the panel drills between date / month / year grids. */
  onPanelChange?: (date: BreezeDate, mode: "date" | "month" | "year") => void;
  /** Fired when the visible month changes. */
  onViewChange?: (date: BreezeDate) => void;
  style?: CSSProperties;
  className?: string;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    boxSizing: "border-box",
    backgroundColor: breeze.color.surface,
    border: `1px solid ${breeze.color.stroke}`,
    borderRadius: breeze.radius.lg,
    color: breeze.color.text,
  },
  fullscreen: { width: "100%", padding: "20px" },
  mini: { width: "304px", padding: "12px" },
});

// ── Component ─────────────────────────────────────────────────────────

export function Calendar({
  value: valueProp,
  defaultValue,
  onChange,
  selectionMode = "single",
  variant = "fullscreen",
  disabledDate,
  minDate,
  maxDate,
  showToday,
  cellRender,
  onPanelChange,
  onViewChange,
  style,
  className,
}: CalendarProps) {
  const styles = useStyles();
  const isRange = selectionMode === "range";
  const layout: CalendarLayout = variant === "fullscreen" ? "full" : "compact";
  const isControlled = valueProp !== undefined;

  const normalize = useCallback(
    (v: BreezeDate | CalendarRange | null | undefined): [BreezeDate | null, BreezeDate | null] => {
      if (!v) return [null, null];
      if (Array.isArray(v)) return [v[0] ?? null, v[1] ?? null];
      return [v, null];
    },
    [],
  );

  const initial = normalize(isControlled ? valueProp : defaultValue);
  const [start, setStart] = useState<BreezeDate | null>(initial[0]);
  const [end, setEnd] = useState<BreezeDate | null>(initial[1]);
  // Range mode: true while we're waiting for the second click.
  const [pending, setPending] = useState(false);
  const [hovered, setHovered] = useState<BreezeDate | null>(null);
  const [viewDate, setViewDate] = useState<BreezeDate>(
    () => initial[0]?.startOf("month") ?? breezeDate().startOf("month"),
  );

  // Re-sync when the controlled value actually changes. Comparing a signature
  // keeps the effect from clobbering a half-finished range on unrelated renders.
  const signature = useMemo(() => {
    const v = isControlled ? valueProp : null;
    if (v === null || v === undefined) return "";
    const pair = normalize(v);
    return `${pair[0]?.valueOf() ?? ""}|${pair[1]?.valueOf() ?? ""}`;
  }, [isControlled, normalize, valueProp]);
  const lastSignature = useRef(signature);

  useEffect(() => {
    if (!isControlled) return;
    if (signature === lastSignature.current) return;
    lastSignature.current = signature;
    const pair = normalize(valueProp ?? null);
    setStart(pair[0]);
    setEnd(pair[1]);
    setPending(false);
    setHovered(null);
    if (pair[0]) setViewDate(pair[0].startOf("month"));
  }, [isControlled, normalize, signature, valueProp]);

  // Keep the visible month in step with the selected date on the first render
  // of a new uncontrolled value.
  const setView = useCallback((d: BreezeDate) => {
    setViewDate(d);
    onViewChange?.(d);
  }, [onViewChange]);

  const emit = useCallback((s: BreezeDate | null, e: BreezeDate | null) => {
    if (isRange) {
      if (!s || !e) return;
      onChange?.([s, e], [s.format("YYYY-MM-DD"), e.format("YYYY-MM-DD")]);
    } else {
      onChange?.(s, s ? s.format("YYYY-MM-DD") : "");
    }
  }, [isRange, onChange]);

  const handleSelect = useCallback((d: BreezeDate) => {
    if (!isRange) {
      setStart(d);
      setEnd(null);
      emit(d, null);
      return;
    }
    // Starting a new range: no start yet, or the previous one is complete.
    if (!start || (start && end)) {
      setStart(d);
      setEnd(null);
      setPending(true);
      setHovered(d);
      return;
    }
    // Second click completes the range. Reverse order is normalised so the
    // band always reads left-to-right.
    const s = d.isBefore(start, "day") ? d : start;
    const e = d.isBefore(start, "day") ? start : d;
    setStart(s);
    setEnd(e);
    setPending(false);
    setHovered(null);
    emit(s, e);
  }, [emit, end, isRange, start]);

  const handleToday = useCallback(() => {
    const today = breezeDate().startOf("day");
    setView(today.startOf("month"));
    if (!isRange) handleSelect(today);
  }, [handleSelect, isRange, setView]);

  const selectedDates = useMemo(() => (start ? [start] : []), [start]);
  const resolvedShowToday = showToday ?? variant === "fullscreen";

  const renderCell = useCallback(
    (date: BreezeDate, info: CalendarCellInfo) => cellRender?.(date, { ...info, mode: selectionMode }),
    [cellRender, selectionMode],
  );

  return (
    <div
      className={[
        styles.root,
        variant === "fullscreen" ? styles.fullscreen : styles.mini,
        className,
      ].filter(Boolean).join(" ")}
      style={style}
    >
      <CalendarPanel
        picker="date"
        layout={layout}
        viewDate={viewDate}
        onViewDateChange={setView}
        selected={selectedDates}
        hoveredDate={hovered}
        onHover={setHovered}
        onSelect={handleSelect}
        disabledDate={disabledDate}
        minDate={minDate}
        maxDate={maxDate}
        rangeMode={isRange}
        rangeStart={start}
        rangeEnd={end}
        selectingRange={pending}
        cellRender={cellRender ? renderCell : undefined}
        onToday={resolvedShowToday ? handleToday : undefined}
        onPanelModeChange={(mode) => onPanelChange?.(viewDate, mode)}
      />
    </div>
  );
}
