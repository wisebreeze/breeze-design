import { useState } from "react";
import { DatePicker } from "@breeze-design/react";
import type { DatePickerProps } from "@breeze-design/react";
import { breezeDate, type BreezeDate } from "@breeze-design/react";

const { RangePicker } = DatePicker;

export default function DatePickerDemo() {
  const [date, setDate] = useState<BreezeDate | null>(null);
  const [range, setRange] = useState<[BreezeDate, BreezeDate] | null>(null);
  const [multi, setMulti] = useState<BreezeDate[]>([]);
  const [dateTime, setDateTime] = useState<BreezeDate | null>(null);

  const onChange: DatePickerProps["onChange"] = (v, s) => {
    console.log("change", v, s);
    setDate(v as BreezeDate | null);
  };

  const disabledDate: DatePickerProps["disabledDate"] = (current) => {
    return current && current < breezeDate().endOf("day").subtract(1, "day");
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>DatePicker</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Date, week, month, quarter, year picker with range and multiple modes.</p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", display: "flex", flexDirection: "column", gap: "32px" }}>
        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Basic</h3>
          <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
            <DatePicker value={date} onChange={onChange} placeholder="Select date" style={{ width: "200px" }} />
            <DatePicker picker="week" placeholder="Select week" style={{ width: "200px" }} />
            <DatePicker picker="month" placeholder="Select month" style={{ width: "200px" }} />
            <DatePicker picker="quarter" placeholder="Select quarter" style={{ width: "200px" }} />
            <DatePicker picker="year" placeholder="Select year" style={{ width: "200px" }} />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Range</h3>
          <RangePicker value={range} onChange={(v) => setRange(v)} style={{ width: "320px" }} />
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Multiple</h3>
          <DatePicker multiple value={multi} onChange={(v) => setMulti(v as BreezeDate[])} placeholder="Select dates" style={{ width: "200px" }} />
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Date + Time</h3>
          <DatePicker value={dateTime} onChange={(v) => setDateTime(v as BreezeDate | null)} showTime style={{ width: "240px" }} />
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Disabled date &amp; presets</h3>
          <DatePicker
            disabledDate={disabledDate}
            presets={[
              { label: "Today", value: breezeDate() },
              { label: "Tomorrow", value: breezeDate().add(1, "day") },
              { label: "Next Week", value: breezeDate().add(7, "day") },
            ]}
            allowClear
            style={{ width: "200px" }}
          />
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Range with presets</h3>
          <RangePicker
            presets={[
              { label: "Last 7 Days", value: [breezeDate().add(-7, "day"), breezeDate()] },
              { label: "Last 30 Days", value: [breezeDate().add(-30, "day"), breezeDate()] },
              { label: "This Month", value: [breezeDate().startOf("month"), breezeDate().endOf("month")] },
            ]}
            allowClear
            style={{ width: "320px" }}
          />
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Sizes &amp; appearances</h3>
          <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" }}>
            <DatePicker defaultValue={breezeDate()} size="small" style={{ width: "180px" }} />
            <DatePicker defaultValue={breezeDate()} size="medium" style={{ width: "200px" }} />
            <DatePicker defaultValue={breezeDate()} size="large" style={{ width: "220px" }} />
            <DatePicker defaultValue={breezeDate()} appearance="outline" style={{ width: "200px" }} />
            <DatePicker defaultValue={breezeDate()} appearance="underline" style={{ width: "200px" }} />
          </div>
        </div>
      </section>
    </div>
  );
}
