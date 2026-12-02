/**
 * BreezeDate — lightweight date utility replacing dayjs.
 *
 * A minimal immutable date wrapper that provides only the methods used by
 * BreezeDatePicker and BreezeTimePicker. It wraps a native Date and exposes
 * a chainable API for date arithmetic, comparison, and formatting.
 *
 * Supported methods:
 *   - year(), month(), date(), day(), hour(), minute(), second()
 *   - year(n), month(n), date(n), hour(n), minute(n), second(n) — setters
 *   - add(n, unit), subtract(n, unit) — returns new BreezeDate
 *   - startOf(unit), endOf(unit) — returns new BreezeDate
 *   - isSame(other, unit), isBefore(other, unit), isAfter(other, unit)
 *   - format(fmt) — token-based formatting (YYYY MM DD HH mm ss dddd ddd)
 *   - daysInMonth() — number of days in the current month
 *   - quarter() — 1–4
 *   - toDate() — underlying native Date
 *   - valueOf() — timestamp
 *
 * Units: "year" | "month" | "day" | "week" | "hour" | "minute" | "second"
 * | "quarter" | "date"
 */

export type BreezeDateUnit =
  | "year"
  | "month"
  | "day"
  | "week"
  | "hour"
  | "minute"
  | "second"
  | "quarter"
  | "date";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const MONTH_NAMES_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const DAY_NAMES = [
  "Sunday", "Monday", "Tuesday", "Wednesday",
  "Thursday", "Friday", "Saturday",
];

const DAY_NAMES_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export class BreezeDate {
  private _d: Date;

  constructor(date?: Date | BreezeDate | string | number | null) {
    if (date instanceof BreezeDate) {
      this._d = new Date(date._d.getTime());
    } else if (date === null) {
      // Explicit null means "no value" — keep an invalid date so callers can
      // clear a value (`breezeDate(null)`).
      this._d = new Date(NaN);
    } else if (date === undefined) {
      // No argument means "now", matching dayjs() — `breezeDate()`.
      this._d = new Date();
    } else if (typeof date === "string") {
      // Try ISO parse; if it fails, try YYYY-MM-DD manually.
      const parsed = new Date(date);
      if (isNaN(parsed.getTime()) && /^\d{4}-\d{2}-\d{2}/.test(date)) {
        this._d = new Date(date.replace(/-/g, "/"));
      } else {
        this._d = parsed;
      }
    } else {
      this._d = new Date(date);
    }
  }

  // ── Getters / Setters (return new BreezeDate when setting) ───────

  year(): number;
  year(n: number): BreezeDate;
  year(n?: number): number | BreezeDate {
    if (n === undefined) return this._d.getFullYear();
    const d = new BreezeDate(this);
    d._d.setFullYear(n);
    return d;
  }

  /** 0-indexed month (0–11), matching native Date and dayjs. */
  month(): number;
  month(n: number): BreezeDate;
  month(n?: number): number | BreezeDate {
    if (n === undefined) return this._d.getMonth();
    const d = new BreezeDate(this);
    d._d.setMonth(n);
    return d;
  }

  /** Day of month (1–31). */
  date(): number;
  date(n: number): BreezeDate;
  date(n?: number): number | BreezeDate {
    if (n === undefined) return this._d.getDate();
    const d = new BreezeDate(this);
    d._d.setDate(n);
    return d;
  }

  /** Day of week (0=Sunday – 6=Saturday). */
  day(): number {
    return this._d.getDay();
  }

  hour(): number;
  hour(n: number): BreezeDate;
  hour(n?: number): number | BreezeDate {
    if (n === undefined) return this._d.getHours();
    const d = new BreezeDate(this);
    d._d.setHours(n);
    return d;
  }

  minute(): number;
  minute(n: number): BreezeDate;
  minute(n?: number): number | BreezeDate {
    if (n === undefined) return this._d.getMinutes();
    const d = new BreezeDate(this);
    d._d.setMinutes(n);
    return d;
  }

  second(): number;
  second(n: number): BreezeDate;
  second(n?: number): number | BreezeDate {
    if (n === undefined) return this._d.getSeconds();
    const d = new BreezeDate(this);
    d._d.setSeconds(n);
    return d;
  }

  // ── Arithmetic ───────────────────────────────────────────────────

  add(n: number, unit: BreezeDateUnit): BreezeDate {
    const d = new BreezeDate(this);
    switch (unit) {
      case "year": d._d.setFullYear(d._d.getFullYear() + n); break;
      case "month": d._d.setMonth(d._d.getMonth() + n); break;
      case "week": d._d.setDate(d._d.getDate() + n * 7); break;
      case "day":
      case "date": d._d.setDate(d._d.getDate() + n); break;
      case "hour": d._d.setHours(d._d.getHours() + n); break;
      case "minute": d._d.setMinutes(d._d.getMinutes() + n); break;
      case "second": d._d.setSeconds(d._d.getSeconds() + n); break;
      case "quarter": d._d.setMonth(d._d.getMonth() + n * 3); break;
    }
    return d;
  }

  subtract(n: number, unit: BreezeDateUnit): BreezeDate {
    return this.add(-n, unit);
  }

  // ── Start / end of ───────────────────────────────────────────────

  startOf(unit: BreezeDateUnit): BreezeDate {
    const d = new BreezeDate(this);
    switch (unit) {
      case "year":
        d._d.setMonth(0, 1);
        d._d.setHours(0, 0, 0, 0);
        break;
      case "month":
        d._d.setDate(1);
        d._d.setHours(0, 0, 0, 0);
        break;
      case "quarter": {
        const q = Math.floor(d._d.getMonth() / 3);
        d._d.setMonth(q * 3, 1);
        d._d.setHours(0, 0, 0, 0);
        break;
      }
      case "week": {
        // Monday-based week start
        const day = d._d.getDay();
        const diff = (day + 6) % 7; // 0 for Monday, 6 for Sunday
        d._d.setDate(d._d.getDate() - diff);
        d._d.setHours(0, 0, 0, 0);
        break;
      }
      case "day":
      case "date":
        d._d.setHours(0, 0, 0, 0);
        break;
      case "hour":
        d._d.setMinutes(0, 0, 0);
        break;
      case "minute":
        d._d.setSeconds(0, 0);
        break;
      case "second":
        d._d.setMilliseconds(0);
        break;
    }
    return d;
  }

  endOf(unit: BreezeDateUnit): BreezeDate {
    const d = new BreezeDate(this);
    switch (unit) {
      case "year":
        d._d.setMonth(11, 31);
        d._d.setHours(23, 59, 59, 999);
        break;
      case "month":
        d._d.setMonth(d._d.getMonth() + 1, 0);
        d._d.setHours(23, 59, 59, 999);
        break;
      case "quarter": {
        const q = Math.floor(d._d.getMonth() / 3);
        d._d.setMonth(q * 3 + 3, 0);
        d._d.setHours(23, 59, 59, 999);
        break;
      }
      case "week": {
        const day = d._d.getDay();
        const diff = (day + 6) % 7;
        d._d.setDate(d._d.getDate() - diff + 6);
        d._d.setHours(23, 59, 59, 999);
        break;
      }
      case "day":
      case "date":
        d._d.setHours(23, 59, 59, 999);
        break;
      case "hour":
        d._d.setMinutes(59, 59, 999);
        break;
      case "minute":
        d._d.setSeconds(59, 999);
        break;
      case "second":
        d._d.setMilliseconds(999);
        break;
    }
    return d;
  }

  // ── Comparison ───────────────────────────────────────────────────

  isSame(other: BreezeDate, unit: BreezeDateUnit = "day"): boolean {
    const a = this.startOf(unit)._d.getTime();
    const b = other.startOf(unit)._d.getTime();
    return a === b;
  }

  isBefore(other: BreezeDate, unit: BreezeDateUnit = "day"): boolean {
    return this.startOf(unit)._d.getTime() < other.startOf(unit)._d.getTime();
  }

  isAfter(other: BreezeDate, unit: BreezeDateUnit = "day"): boolean {
    return this.startOf(unit)._d.getTime() > other.startOf(unit)._d.getTime();
  }

  // ── Misc ─────────────────────────────────────────────────────────

  daysInMonth(): number {
    return new Date(this._d.getFullYear(), this._d.getMonth() + 1, 0).getDate();
  }

  quarter(): number {
    return Math.floor(this._d.getMonth() / 3) + 1;
  }

  /** ISO 8601 week-of-year (1–53), Monday-based. Week 1 is the week containing
   *  the year's first Thursday. Matches the Monday-based week start used by
   *  startOf("week") / isSame("week"). */
  isoWeek(): number {
    const d = this._d;
    // Work in UTC so a DST shift can't move the day boundary overnight.
    const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = date.getUTCDay() || 7; // Mon=1 … Sun=7
    // Move to the nearest Thursday — its year is the ISO week-year.
    date.setUTCDate(date.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    return Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  }

  isValid(): boolean {
    return !isNaN(this._d.getTime());
  }

  toDate(): Date {
    return new Date(this._d.getTime());
  }

  valueOf(): number {
    return this._d.getTime();
  }

  // ── Format ───────────────────────────────────────────────────────
  //
  // Supported tokens (like dayjs/date-fns):
  //   YYYY  4-digit year
  //   ww    2-digit ISO week-of-year (01–53)
  //   MM    2-digit month (01–12)
  //   DD    2-digit day (01–31)
  //   HH    2-digit hour (00–23)
  //   mm    2-digit minute (00–59)
  //   ss    2-digit second (00–59)
  //   dddd  full day name (Monday)
  //   ddd   short day name (Mon)
  //   MMMM  full month name (January)
  //   MMM   short month name (Jan)
  //   M     month (1–12, no padding)
  //   D     day (1–31, no padding)
  //   H     hour (0–23, no padding)
  //   A     AM/PM
  //   a     am/pm
  //   h     hour (1–12, no padding)
  //   Q     quarter (1–4)
  //   [..]  literal text (brackets removed, content kept)

  format(fmt: string): string {
    const h12 = this._d.getHours() % 12 || 12;
    const weekNum = this.isoWeek();
    // Extract literal [..] segments first, replace with placeholders, then
    // restore at the end so token replacement doesn't touch them.
    const literals: string[] = [];
    let work = fmt.replace(/\[([^\]]*)\]/g, (_, content) => {
      literals.push(content);
      return `\x00${literals.length - 1}\x00`;
    });
    work = work
      .replace(/YYYY/g, String(this._d.getFullYear()))
      .replace(/ww/g, pad2(weekNum))
      .replace(/MMMM/g, MONTH_NAMES[this._d.getMonth()])
      .replace(/MMM/g, MONTH_NAMES_SHORT[this._d.getMonth()])
      .replace(/MM/g, pad2(this._d.getMonth() + 1))
      .replace(/M/g, String(this._d.getMonth() + 1))
      .replace(/DD/g, pad2(this._d.getDate()))
      .replace(/D/g, String(this._d.getDate()))
      .replace(/dddd/g, DAY_NAMES[this._d.getDay()])
      .replace(/ddd/g, DAY_NAMES_SHORT[this._d.getDay()])
      .replace(/HH/g, pad2(this._d.getHours()))
      .replace(/H/g, String(this._d.getHours()))
      .replace(/hh/g, pad2(h12))
      .replace(/h/g, String(h12))
      .replace(/mm/g, pad2(this._d.getMinutes()))
      .replace(/ss/g, pad2(this._d.getSeconds()))
      .replace(/A/g, this._d.getHours() >= 12 ? "PM" : "AM")
      .replace(/a/g, this._d.getHours() >= 12 ? "pm" : "am")
      .replace(/Q/g, String(this.quarter()));
    // Restore literals.
    work = work.replace(/\x00(\d+)\x00/g, (_, i) => literals[Number(i)]);
    return work;
  }
}

/** Factory function, matching dayjs() calling convention. */
export function breezeDate(
  date?: Date | BreezeDate | string | number | null,
): BreezeDate {
  return new BreezeDate(date);
}
