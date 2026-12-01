import { useState } from "react";
import { TimePicker } from "@breeze-design/react";
import type { TimePickerProps } from "@breeze-design/react";
import { breezeDate, type BreezeDate } from "@breeze-design/react";

const { RangePicker } = TimePicker;

export default function TimePickerDemo() {
  const [time, setTime] = useState<BreezeDate | null>(null);
  const [range, setRange] = useState<[BreezeDate, BreezeDate] | null>(null);

  const onChange: TimePickerProps["onChange"] = (v, s) => {
    console.log("change", v, s);
    setTime(v);
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>TimePicker</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Time selection with scrollable columns, range, 12-hour, and steps.</p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", display: "flex", flexDirection: "column", gap: "32px" }}>
        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Basic</h3>
          <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
            <TimePicker value={time} onChange={onChange} placeholder="Select time" style={{ width: "160px" }} />
            <TimePicker use12Hours format="h:mm A" placeholder="12-hour" style={{ width: "160px" }} />
            <TimePicker minuteStep={15} secondStep={10} placeholder="Steps" style={{ width: "160px" }} />
            <TimePicker showSeconds={false} format="HH:mm" placeholder="No seconds" style={{ width: "140px" }} />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Range</h3>
          <RangePicker value={range} onChange={(v) => setRange(v)} style={{ width: "280px" }} />
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Presets &amp; clear</h3>
          <TimePicker
            allowClear
            presets={[
              { label: "Now", value: breezeDate() },
              { label: "Morning", value: breezeDate().hour(9).minute(0).second(0) },
              { label: "Noon", value: breezeDate().hour(12).minute(0).second(0) },
              { label: "Evening", value: breezeDate().hour(18).minute(0).second(0) },
            ]}
            placeholder="Select time"
            style={{ width: "160px" }}
          />
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Disabled time</h3>
          <TimePicker
            disabledTime={{
              disabledHours: () => [0, 1, 2, 3, 4, 5, 22, 23],
              disabledMinutes: () => [30, 31, 32, 33, 34, 35],
            }}
            placeholder="Select time"
            style={{ width: "160px" }}
          />
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Sizes &amp; appearances</h3>
          <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" }}>
            <TimePicker defaultValue={breezeDate().hour(10).minute(30).second(0)} size="small" style={{ width: "140px" }} />
            <TimePicker defaultValue={breezeDate().hour(10).minute(30).second(0)} size="medium" style={{ width: "160px" }} />
            <TimePicker defaultValue={breezeDate().hour(10).minute(30).second(0)} size="large" style={{ width: "180px" }} />
            <TimePicker defaultValue={breezeDate().hour(10).minute(30).second(0)} appearance="outline" style={{ width: "160px" }} />
            <TimePicker defaultValue={breezeDate().hour(10).minute(30).second(0)} appearance="underline" style={{ width: "160px" }} />
          </div>
        </div>
      </section>
    </div>
  );
}
