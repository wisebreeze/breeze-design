/**
 * BreezeTimePicker — time selection with scrollable columns.
 *
 * Built on breezeDate. The trigger visually matches Breeze Input. The dropdown
 * renders three scrollable columns (hours, minutes, seconds) and an optional
 * AM/PM column for 12-hour mode.
 *
 * Features:
 *   - Single time and time range (TimePicker.RangePicker)
 *   - 12-hour mode (use12Hours)
 *   - hourStep / minuteStep / secondStep
 *   - disabledTime: disable specific hours/minutes/seconds
 *   - format: custom display format (default "HH:mm:ss")
 *   - allowClear, disabled, readOnly
 *   - presets: quick-select buttons
 *   - Keyboard: ArrowUp/Down to move within a column, Enter to select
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
import { BreezeDate, breezeDate } from "./dateUtils";
import { breeze } from "./tokens";
import { Button } from "./Button";
import {
  ChevronDownRegular,
  DismissRegular,
} from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export type TimePickerSize = "small" | "medium" | "large";
export type TimePickerAppearance = "filled" | "outline" | "underline" | "none";
export type TimePickerStatus = "default" | "success" | "warning" | "error";

export interface TimePickerPreset {
  label: ReactNode;
  value: BreezeDate | (() => BreezeDate);
}

export interface DisabledTimeOptions {
  disabledHours?: () => number[];
  disabledMinutes?: (selectedHour: number) => number[];
  disabledSeconds?: (selectedHour: number, selectedMinute: number) => number[];
}

export interface TimePickerProps {
  value?: BreezeDate | null;
  defaultValue?: BreezeDate | null;
  onChange?: (value: BreezeDate | null, timeString: string) => void;
  format?: string;
  use12Hours?: boolean;
  hourStep?: number;
  minuteStep?: number;
  secondStep?: number;
  showSeconds?: boolean;
  disabledTime?: DisabledTimeOptions;
  placeholder?: ReactNode;
  presets?: TimePickerPreset[];
  allowClear?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  size?: TimePickerSize;
  appearance?: TimePickerAppearance;
  status?: TimePickerStatus;
  onOpenChange?: (open: boolean) => void;
  suffixIcon?: ReactNode;
  style?: CSSProperties;
  className?: string;
}

export interface TimeRangePickerProps extends Omit<TimePickerProps, "value" | "defaultValue" | "onChange"> {
  value?: [BreezeDate, BreezeDate] | null;
  defaultValue?: [BreezeDate, BreezeDate] | null;
  onChange?: (value: [BreezeDate, BreezeDate] | null, timeStrings: [string, string]) => void;
  placeholders?: [ReactNode, ReactNode];
  separator?: ReactNode;
}

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  // ── Trigger ─────────────────────────────────────────────────────────
  root: {
    position: "relative", display: "inline-flex", alignItems: "center",
    width: "100%", minWidth: "0", minHeight: "32px",
    borderRadius: breeze.radius.md,
    transitionProperty: "background-color, border-color, box-shadow",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    cursor: "pointer", boxSizing: "border-box",
  },
  rootSmall: { minHeight: "28px" },
  rootLarge: { minHeight: "40px" },
  filled: { backgroundColor: breeze.color.surface2, border: "1px solid transparent", ":hover": { backgroundColor: breeze.color.cardHover } },
  outline: { backgroundColor: "transparent", border: `1px solid ${breeze.color.stroke}`, ":hover": { border: `1px solid ${breeze.color.text3}` } },
  underline: { backgroundColor: "transparent", border: "none", borderBottom: `1px solid ${breeze.color.stroke}`, borderRadius: 0, ":hover": { borderBottom: `1px solid ${breeze.color.text3}` } },
  none: { backgroundColor: "transparent", border: "none" },
  statusSuccess: {}, statusWarning: {}, statusError: {},
  disabled: { cursor: "not-allowed", opacity: 0.5, pointerEvents: "none" },

  selection: { flex: "1", minWidth: "0", display: "flex", alignItems: "center", gap: "4px", paddingInline: "12px", minHeight: "100%" },
  selectionSmall: { paddingInline: "8px" },
  selectionLarge: { paddingInline: "16px" },
  label: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: breeze.color.text, fontSize: breeze.text.sm, lineHeight: "20px", flex: "1", minWidth: "0" },
  labelLarge: { fontSize: breeze.text.base },
  placeholder: { color: breeze.color.text3, userSelect: "none" },
  separator: { color: breeze.color.text3, flexShrink: 0, fontSize: breeze.text.sm },
  actions: { display: "flex", alignItems: "center", gap: "2px", flexShrink: 0, paddingRight: "8px", color: breeze.color.text3 },
  actionsLarge: { paddingRight: "12px" },
  actionBtn: { display: "flex", alignItems: "center", justifyContent: "center", width: "16px", height: "16px", border: "none", backgroundColor: "transparent", color: breeze.color.text3, cursor: "pointer", padding: 0, flexShrink: 0, ":hover": { color: breeze.color.text } },
  chevron: { transitionProperty: "transform", transitionDuration: breeze.duration.fast, transitionTimingFunction: breeze.ease.standard },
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
    animationName: { from: { opacity: "0", transform: "scale(0.96)" }, to: { opacity: "1", transform: "scale(1)" } },
    animationDuration: breeze.duration.fast,
    animationTimingFunction: breeze.ease.out,
  },
  panelClosing: {
    // `&&` so the exit animation reliably wins over the base enter rule,
    // and `forwards` so the panel stays faded out between the animation
    // ending and the unmount timer firing (otherwise it flashes back to
    // opacity 1 for a frame).
    "&&": {
      animationName: { from: { opacity: "1", transform: "scale(1)" }, to: { opacity: "0", transform: "scale(0.96)" } },
      animationDuration: breeze.duration.fast,
      animationTimingFunction: breeze.ease.standard,
      animationFillMode: "forwards",
      transformOrigin: "center top",
    },
  },
  panelWithPresets: { display: "flex", gap: "0" },
  presets: { flexShrink: 0, width: "100px", paddingInlineEnd: "12px", borderRight: `1px solid ${breeze.color.stroke}`, marginInlineEnd: "12px" },
  presetBtn: { display: "block", width: "100%", textAlign: "left", padding: "6px 8px", border: "none", backgroundColor: "transparent", color: breeze.color.text2, fontSize: breeze.text.sm, cursor: "pointer", borderRadius: breeze.radius.sm, ":hover": { backgroundColor: breeze.color.cardHover, color: breeze.color.text } },

  // ── Columns ─────────────────────────────────────────────────────────
  columns: { display: "flex", gap: "0", justifyContent: "center" },
  column: {
    flex: "1", height: "200px", overflowY: "auto",
    scrollbarWidth: "thin",
    "::-webkit-scrollbar": { width: "4px" },
    "::-webkit-scrollbar-thumb": { backgroundColor: breeze.color.stroke, borderRadius: "2px" },
  },
  columnItem: {
    display: "flex", alignItems: "center", justifyContent: "center",
    height: "32px", cursor: "pointer", userSelect: "none",
    fontSize: breeze.text.sm, color: breeze.color.text2,
    transitionProperty: "background-color, color",
    transitionDuration: breeze.duration.fast,
    // Brand tint rather than neutral grey: hover stays in the same color
    // family as the selected row instead of replacing it.
    ":hover": { backgroundColor: breeze.color.brandSoft, color: breeze.color.brand },
  },
  columnItemSelected: {
    // Low-saturation brand tint background + brand-colored text for contrast,
    // matching the Menu itemSelected pattern. Hover deepens the tint one step
    // (menu-selected-hover) instead of lifting toward white.
    backgroundColor: breeze.color.brandSoft,
    color: breeze.color.brand,
    fontWeight: breeze.weight.semibold,
    ":hover": { backgroundColor: "var(--breeze-menu-selected-hover)", color: breeze.color.brand },
  },
  columnItemDisabled: {
    color: breeze.color.text3,
    cursor: "not-allowed",
    ":hover": { backgroundColor: "transparent", color: breeze.color.text3 },
  },
  columnSeparator: { width: "1px", backgroundColor: breeze.color.stroke, margin: "0" },

  // ── Footer ──────────────────────────────────────────────────────────
  footer: { marginTop: "8px", paddingTop: "8px", borderTop: `1px solid ${breeze.color.stroke}`, display: "flex", justifyContent: "flex-end", gap: "8px" },
});

// ── Time Column ───────────────────────────────────────────────────────

interface TimeColumnProps {
  values: number[];
  selectedValue: number;
  onSelect: (v: number) => void;
  disabledValues?: Set<number>;
  formatValue?: (v: number) => string;
}

function TimeColumn({ values, selectedValue, onSelect, disabledValues, formatValue }: TimeColumnProps) {
  const styles = useStyles();
  const ref = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Center the selected item inside the column. Uses bounding rects rather
  // than offsetTop because the column is not the offsetParent (the panel is
  // `position: fixed`), so offsetTop would be measured against the panel.
  useEffect(() => {
    const container = ref.current;
    const el = itemRefs.current[selectedValue];
    if (!el || !container) return;
    const cRect = container.getBoundingClientRect();
    const iRect = el.getBoundingClientRect();
    container.scrollTop += iRect.top - cRect.top - (cRect.height - iRect.height) / 2;
  }, [selectedValue]);

  return (
    <div ref={ref} className={styles.column}>
      {values.map((v) => {
        const isDisabled = disabledValues?.has(v);
        const isSelected = v === selectedValue;
        return (
          <div
            key={v}
            ref={(el) => { itemRefs.current[v] = el; }}
            className={[
              styles.columnItem,
              isSelected ? styles.columnItemSelected : undefined,
              isDisabled ? styles.columnItemDisabled : undefined,
            ].filter(Boolean).join(" ")}
            onClick={() => !isDisabled && onSelect(v)}
          >
            {formatValue ? formatValue(v) : String(v).padStart(2, "0")}
          </div>
        );
      })}
    </div>
  );
}

// ── Time Panel ────────────────────────────────────────────────────────

interface TimePanelProps {
  value: BreezeDate | null;
  onChange: (d: BreezeDate) => void;
  use12Hours?: boolean;
  hourStep?: number;
  minuteStep?: number;
  secondStep?: number;
  showSeconds?: boolean;
  disabledTime?: DisabledTimeOptions;
}

export function TimePanel({
  value, onChange, use12Hours = false, hourStep = 1, minuteStep = 1,
  secondStep = 1, showSeconds = true, disabledTime,
}: TimePanelProps) {
  const styles = useStyles();
  const v = value ?? breezeDate().startOf("day");

  const disabledHours = useMemo(() => new Set(disabledTime?.disabledHours?.() ?? []), [disabledTime]);
  const disabledMinutes = useMemo(() => new Set(disabledTime?.disabledMinutes?.(v.hour()) ?? []), [disabledTime, v.hour()]);
  const disabledSeconds = useMemo(() => new Set(disabledTime?.disabledSeconds?.(v.hour(), v.minute()) ?? []), [disabledTime, v.hour(), v.minute()]);

  const hours = useMemo(() => {
    const max = use12Hours ? 12 : 24;
    const arr: number[] = [];
    for (let i = 0; i < max; i += hourStep) arr.push(i);
    return arr;
  }, [use12Hours, hourStep]);

  const minutes = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i < 60; i += minuteStep) arr.push(i);
    return arr;
  }, [minuteStep]);

  const seconds = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i < 60; i += secondStep) arr.push(i);
    return arr;
  }, [secondStep]);

  const isPM = v.hour() >= 12;

  return (
    <div className={styles.columns} style={{ width: showSeconds ? "200px" : "140px" }}>
      <TimeColumn
        values={hours}
        selectedValue={use12Hours ? (v.hour() % 12) : v.hour()}
        disabledValues={disabledHours}
        formatValue={(h) => use12Hours ? String(h === 0 ? 12 : h).padStart(2, "0") : String(h).padStart(2, "0")}
        onSelect={(h) => {
          let newHour = h;
          if (use12Hours) {
            newHour = isPM ? (h % 12) + 12 : h % 12;
          }
          onChange(v.hour(newHour));
        }}
      />
      <div className={styles.columnSeparator} />
      <TimeColumn
        values={minutes}
        selectedValue={v.minute()}
        disabledValues={disabledMinutes}
        onSelect={(m) => onChange(v.minute(m))}
      />
      {showSeconds && (
        <>
          <div className={styles.columnSeparator} />
          <TimeColumn
            values={seconds}
            selectedValue={v.second()}
            disabledValues={disabledSeconds}
            onSelect={(s) => onChange(v.second(s))}
          />
        </>
      )}
      {use12Hours && (
        <>
          <div className={styles.columnSeparator} />
          <TimeColumn
            values={[0, 1]}
            selectedValue={isPM ? 1 : 0}
            formatValue={(v) => v === 0 ? "AM" : "PM"}
            onSelect={(val) => {
              const wantPM = val === 1;
              if (wantPM !== isPM) {
                onChange(v.hour(wantPM ? v.hour() + 12 : v.hour() - 12));
              }
            }}
          />
        </>
      )}
    </div>
  );
}

// ── TimePicker (single) ───────────────────────────────────────────────

const TimePicker = forwardRef<HTMLDivElement, TimePickerProps>(
  function TimePicker(
    {
      value: valueProp, defaultValue, onChange, format = "HH:mm:ss",
      use12Hours = false, hourStep = 1, minuteStep = 1, secondStep = 1,
      showSeconds = true, disabledTime, placeholder = "Select time",
      presets, allowClear = false, disabled = false, readOnly = false,
      size = "medium", appearance = "filled", status = "default",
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
    const [internalValue, setInternalValue] = useState<BreezeDate | null>(
      () => (defaultValue ?? null) as BreezeDate | null,
    );
    const rawValue = isControlled ? (valueProp as BreezeDate | null) : internalValue;

    const [open, setOpen] = useState(false);
    const [closing, setClosing] = useState(false);
    const [anchor, setAnchor] = useState<{ top: number; left: number; width: number } | null>(null);
    const [panelValue, setPanelValue] = useState<BreezeDate | null>(rawValue);

    const openPanel = useCallback(() => {
      if (disabled || readOnly) return;
      const el = triggerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setAnchor({ top: rect.bottom + 4, left: rect.left, width: rect.width });
      setClosing(false);
      setOpen(true);
      setPanelValue(rawValue ?? breezeDate().startOf("day"));
      onOpenChange?.(true);
    }, [disabled, readOnly, rawValue, onOpenChange]);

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

    const handleTimeChange = useCallback((d: BreezeDate) => {
      setPanelValue(d);
      if (!isControlled) setInternalValue(d);
      onChange?.(d, d.format(format));
    }, [isControlled, onChange, format]);

    const handleClear = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (disabled || readOnly) return;
      if (!isControlled) setInternalValue(null);
      onChange?.(null, "");
    }, [disabled, readOnly, isControlled, onChange]);

    const displayLabel = rawValue ? rawValue.format(format) : "";
    const hasValue = !!displayLabel;

    // Close when clicking anywhere outside the trigger / panel.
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
            <span className={[styles.label, size === "large" ? styles.labelLarge : undefined, !hasValue ? styles.placeholder : undefined].filter(Boolean).join(" ")}>
              {hasValue ? displayLabel : placeholder}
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

        {open && anchor && createPortal(
          <div
            ref={panelRef}
            className={[styles.panel, closing ? styles.panelClosing : undefined, presets ? styles.panelWithPresets : undefined].filter(Boolean).join(" ")}
            style={{ top: anchor.top, left: anchor.left }}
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
                      const val = typeof p.value === "function" ? (p.value as () => BreezeDate)() : p.value;
                      handleTimeChange(val);
                      closePanel();
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
            <div>
              <TimePanel
                value={panelValue}
                onChange={handleTimeChange}
                use12Hours={use12Hours}
                hourStep={hourStep}
                minuteStep={minuteStep}
                secondStep={secondStep}
                showSeconds={showSeconds}
                disabledTime={disabledTime}
              />
              <div className={styles.footer}>
                <Button variant="primary" size="sm" onClick={closePanel}>OK</Button>
              </div>
            </div>
          </div>,
          document.body,
        )}
      </>
    );
  },
);

// ── TimeRangePicker ───────────────────────────────────────────────────

export const TimeRangePicker = forwardRef<HTMLDivElement, TimeRangePickerProps>(
  function TimeRangePicker(
    {
      value: valueProp, defaultValue, onChange, format = "HH:mm:ss",
      use12Hours = false, hourStep = 1, minuteStep = 1, secondStep = 1,
      showSeconds = true, disabledTime, placeholders = ["Start time", "End time"],
      separator = "~", presets, allowClear = false, disabled = false, readOnly = false,
      size = "medium", appearance = "filled", status = "default",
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
    const [internalValue, setInternalValue] = useState<[BreezeDate, BreezeDate] | null>(
      () => (defaultValue ?? null) as [BreezeDate, BreezeDate] | null,
    );
    const rawValue = isControlled ? (valueProp as [BreezeDate, BreezeDate] | null) : internalValue;

    const [open, setOpen] = useState(false);
    const [closing, setClosing] = useState(false);
    const [anchor, setAnchor] = useState<{ top: number; left: number; width: number } | null>(null);
    const [panelStart, setPanelStart] = useState<BreezeDate | null>(rawValue?.[0] ?? null);
    const [panelEnd, setPanelEnd] = useState<BreezeDate | null>(rawValue?.[1] ?? null);

    const openPanel = useCallback(() => {
      if (disabled || readOnly) return;
      const el = triggerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setAnchor({ top: rect.bottom + 4, left: rect.left, width: rect.width });
      setClosing(false);
      setOpen(true);
      setPanelStart(rawValue?.[0] ?? breezeDate().startOf("day"));
      setPanelEnd(rawValue?.[1] ?? breezeDate().startOf("day"));
      onOpenChange?.(true);
    }, [disabled, readOnly, rawValue, onOpenChange]);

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

    const commit = useCallback((start: BreezeDate | null, end: BreezeDate | null) => {
      if (start && end) {
        const val: [BreezeDate, BreezeDate] = [start, end];
        if (!isControlled) setInternalValue(val);
        onChange?.(val, [start.format(format), end.format(format)]);
      }
    }, [isControlled, onChange, format]);

    const handleClear = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (disabled || readOnly) return;
      setPanelStart(null);
      setPanelEnd(null);
      if (!isControlled) setInternalValue(null);
      onChange?.(null, ["", ""]);
    }, [disabled, readOnly, isControlled, onChange]);

    const startLabel = panelStart ? panelStart.format(format) : "";
    const endLabel = panelEnd ? panelEnd.format(format) : "";
    const hasValue = !!(startLabel || endLabel);

    // Close when clicking anywhere outside the trigger / panel.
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

        {open && anchor && createPortal(
          <div
            ref={panelRef}
            className={[styles.panel, closing ? styles.panelClosing : undefined].filter(Boolean).join(" ")}
            style={{ top: anchor.top, left: anchor.left }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", gap: "16px" }}>
              <div>
                <div style={{ textAlign: "center", fontSize: breeze.text.xs, color: breeze.color.text3, marginBottom: "4px" }}>Start</div>
                <TimePanel
                  value={panelStart}
                  onChange={(d) => { setPanelStart(d); commit(d, panelEnd); }}
                  use12Hours={use12Hours}
                  hourStep={hourStep}
                  minuteStep={minuteStep}
                  secondStep={secondStep}
                  showSeconds={showSeconds}
                  disabledTime={disabledTime}
                />
              </div>
              <div>
                <div style={{ textAlign: "center", fontSize: breeze.text.xs, color: breeze.color.text3, marginBottom: "4px" }}>End</div>
                <TimePanel
                  value={panelEnd}
                  onChange={(d) => { setPanelEnd(d); commit(panelStart, d); }}
                  use12Hours={use12Hours}
                  hourStep={hourStep}
                  minuteStep={minuteStep}
                  secondStep={secondStep}
                  showSeconds={showSeconds}
                  disabledTime={disabledTime}
                />
              </div>
            </div>
            <div className={styles.footer}>
              <Button variant="primary" size="sm" onClick={closePanel}>OK</Button>
            </div>
          </div>,
          document.body,
        )}
      </>
    );
  },
);

// Attach RangePicker as TimePicker.RangePicker
const CompoundedTimePicker = Object.assign(TimePicker, { RangePicker: TimeRangePicker });
export { CompoundedTimePicker as TimePicker };
