import { useState } from "react";
import { Calendar } from "@breeze-design/react";
import type { CalendarRange } from "@breeze-design/react";
import { breezeDate, type BreezeDate } from "@breeze-design/react";

const sectionStyle = {
  background: "var(--breeze-surface)",
  border: "1px solid var(--breeze-stroke)",
  borderRadius: "12px",
  padding: "24px",
  display: "flex",
  flexDirection: "column",
  gap: "12px",
} as const;

const headingStyle = {
  margin: "0 0 4px",
  fontSize: "15px",
  fontWeight: 600,
  color: "var(--breeze-text)",
} as const;

const metaStyle = {
  margin: 0,
  fontSize: "13px",
  color: "var(--breeze-text-2)",
} as const;

export default function CalendarDemo() {
  const [single, setSingle] = useState<BreezeDate | null>(breezeDate());
  const [range, setRange] = useState<CalendarRange | null>([
    breezeDate().subtract(4, "day"),
    breezeDate(),
  ]);
  const [mini, setMini] = useState<BreezeDate | null>(null);
  const [miniRange, setMiniRange] = useState<CalendarRange | null>(null);
  const [lunarRange, setLunarRange] = useState<CalendarRange | null>([
    breezeDate().subtract(10, "day"),
    breezeDate().add(5, "day"),
  ]);

  const disabledDate = (d: BreezeDate) => d.day() === 0 || d.day() === 6;

  return (
    <div style={{ maxWidth: "980px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Calendar</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Standalone month calendar sharing the DatePicker grid. Single or range selection, fullscreen or compact.
        </p>
      </header>

      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        <section style={sectionStyle}>
          <h3 style={headingStyle}>Fullscreen</h3>
          <p style={metaStyle}>
            Selected: <strong>{single ? single.format("YYYY-MM-DD") : "—"}</strong>
          </p>
          <Calendar
            value={single}
            onChange={(v) => setSingle(v as BreezeDate | null)}
            cellRender={(d, info) =>
              info.inMonth && d.date() % 7 === 0 ? (
                <span
                  style={{
                    display: "block",
                    width: "4px",
                    height: "4px",
                    borderRadius: "50%",
                    margin: "0 auto",
                    backgroundColor: "var(--breeze-brand)",
                  }}
                />
              ) : null
            }
          />
        </section>

        <section style={sectionStyle}>
          <h3 style={headingStyle}>Range</h3>
          <p style={metaStyle}>
            {range
              ? `${range[0].format("YYYY-MM-DD")} → ${range[1].format("YYYY-MM-DD")}`
              : "Click a start date, then an end date"}
          </p>
          <Calendar
            selectionMode="range"
            value={range}
            onChange={(v) => setRange(v as CalendarRange | null)}
          />
        </section>

        <section style={sectionStyle}>
          <h3 style={headingStyle}>Lunar calendar</h3>
          <p style={metaStyle}>
            农历 under every day: the first day of a lunar month shows the month name (正月 / 闰六月),
            other days show 初二 … 三十. Weekends disabled here to show the dimmed state.
          </p>
          <Calendar showLunar disabledDate={disabledDate} />
        </section>

        <section style={sectionStyle}>
          <h3 style={headingStyle}>Lunar + range</h3>
          <p style={metaStyle}>
            {lunarRange
              ? `${lunarRange[0].format("YYYY-MM-DD")} → ${lunarRange[1].format("YYYY-MM-DD")}`
              : "Range band with lunar dates"}
          </p>
          <Calendar
            showLunar
            selectionMode="range"
            defaultValue={[breezeDate().subtract(10, "day"), breezeDate().add(5, "day")]}
            onChange={(v) => setLunarRange(v as CalendarRange | null)}
          />
        </section>

        <section style={sectionStyle}>
          <h3 style={headingStyle}>Weekends disabled</h3>
          <Calendar variant="fullscreen" disabledDate={disabledDate} showToday />
        </section>

        <section style={sectionStyle}>
          <h3 style={headingStyle}>Compact card</h3>
          <div style={{ display: "flex", gap: "24px", flexWrap: "wrap" }}>
            <div>
              <p style={metaStyle}>Single · {mini ? mini.format("YYYY-MM-DD") : "—"}</p>
              <Calendar
                variant="mini"
                value={mini}
                onChange={(v) => setMini(v as BreezeDate | null)}
                style={{ marginTop: "8px" }}
              />
            </div>
            <div>
              <p style={metaStyle}>
                Range · {miniRange ? `${miniRange[0].format("MM-DD")} → ${miniRange[1].format("MM-DD")}` : "—"}
              </p>
              <Calendar
                variant="mini"
                selectionMode="range"
                value={miniRange}
                onChange={(v) => setMiniRange(v as CalendarRange | null)}
                style={{ marginTop: "8px" }}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
