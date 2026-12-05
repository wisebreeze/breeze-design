import { useState } from "react";
import { Clock, Text, type ClockValue, type ClockView } from "@breeze-design/react";

function Section({ title, hint, children }: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
      <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 600, color: "var(--breeze-text)" }}>{title}</h2>
      {hint && <p style={{ margin: "0 0 20px", fontSize: "13px", color: "var(--breeze-text-2)" }}>{hint}</p>}
      {children}
    </section>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (v: ClockValue) => `${pad(v.hour)}:${pad(v.minute)}${v.second !== undefined ? `:${pad(Math.floor(v.second))}` : ""}`;

export default function ClockDemo() {
  const [hm, setHm] = useState<ClockValue>({ hour: 9, minute: 30 });
  const [hms, setHms] = useState<ClockValue>({ hour: 14, minute: 10, second: 20 });
  const [ticks, setTicks] = useState<ClockValue>({ hour: 7, minute: 45 });
  const [stopwatch, setStopwatch] = useState<ClockValue>({ hour: 3, minute: 12, second: 0 });
  const [hourOnly, setHourOnly] = useState<ClockValue>({ hour: 8, minute: 0 });
  const [view, setView] = useState<ClockView>("hour");

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Clock</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Analog dial; pick hours, minutes and seconds, with optional tick-only faces and nested dials.
        </p>
      </header>

      <Section title="Hour and minute" hint={`Dial click sets the active hand. Tabs switch which hand. Value: ${fmt(hm)}`}>
        <Clock views={["hour", "minute"]} value={hm} onChange={setHm} />
      </Section>

      <Section title="Hours, minutes and seconds" hint={`Three units; the second hand also shows in the dial. Value: ${fmt(hms)}`}>
        <Clock views={["hour", "minute", "second"]} value={hms} onChange={setHms} activeView={view} onActiveViewChange={setView} />
      </Section>

      <Section title="Ticks only" hint="numbers='none' removes the 1–12 labels, leaving the 60 ticks.">
        <Clock numbers="none" views={["hour", "minute"]} value={ticks} onChange={setTicks} />
      </Section>

      <Section title="Numbers only" hint="numbers='numbers' removes the ticks and keeps just the 1–12 labels.">
        <Clock numbers="numbers" views={["hour", "minute"]} value={ticks} onChange={setTicks} />
      </Section>

      <Section title="Nested seconds" hint="The inner ring picks seconds; click inside it to edit. The outer dial keeps hour/minute.">
        <Clock views={["hour", "minute"]} nest="second" value={stopwatch} onChange={setStopwatch} numbers="none" />
      </Section>

      <Section title="Stopwatch" hint="A 0–59 seconds dial with a 30-minute register below the centre; click the small dial to set minutes (0–30).">
        <Clock views={["second", "hour"]} nest="stopwatch" value={stopwatch} onChange={setStopwatch} numbers="none" size={260} />
      </Section>

      <Section title="Nested minutes inside hours" hint="nest='minute': the inner ring picks minutes, the outer dial picks the hour.">
        <Clock views={["hour"]} nest="minute" value={hourOnly} onChange={setHourOnly} />
      </Section>

      <Section title="Live clock" hint="readOnly shows the time; the second hand sweeps continuously.">
        <div style={{ display: "flex", gap: "24px", flexWrap: "wrap" }}>
          <Clock readOnly size={200} />
          <Clock
            readOnly
            date={new Date(2026, 0, 1, 10, 10, 30)}
            size={200}
            center={<Text variant="caption">10:10:30</Text>}
          />
        </div>
      </Section>
    </div>
  );
}
