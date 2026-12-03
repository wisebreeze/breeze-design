import { Progress, Button, Segmented } from "@breeze-design/react";
import { useState } from "react";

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

const rowStyle = { display: "grid", gap: "16px" } as const;

const segColors = [
  { percent: 30, color: "#0a6cff" },
  { percent: 25, color: "#2ea043" },
  { percent: 20, color: "#d29922" },
  { percent: 25, color: "#a374f0" },
];

export default function ProgressDemo() {
  const [percent, setPercent] = useState(45);
  const [circlePos, setCirclePos] = useState("below");

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Progress</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Bar, circle and dashboard progress with value placement.</p>
      </header>

      <Section title="Line" hint="Value sits outside by default. 100% switches to the success state automatically.">
        <div style={rowStyle}>
          <Progress percent={30} />
          <Progress percent={70} status="active" />
          <Progress percent={100} />
          <Progress percent={60} status="exception" />
        </div>
      </Section>

      <Section title="Value position" hint="inside places the label in the bar; it flips side with the fill to stay legible.">
        <div style={rowStyle}>
          <Progress percent={25} valuePosition="inside" />
          <Progress percent={60} valuePosition="inside" />
          <Progress percent={85} valuePosition="inside" />
        </div>
      </Section>

      <Section title="Segmented" hint="One bar split into coloured milestones; the exact percent fills across them, so a value can stop mid-segment.">
        <Progress percent={percent} segments={segColors} />
        <div style={{ marginTop: "16px", display: "flex", gap: "8px" }}>
          <Button size="sm" onClick={() => setPercent((p) => Math.max(0, p - 15))}>-15%</Button>
          <Button size="sm" onClick={() => setPercent((p) => Math.min(100, p + 15))}>+15%</Button>
        </div>
      </Section>

      <Section title="Steps" hint="The track renders as N gapped cells that fill one by one.">
        <div style={rowStyle}>
          <Progress percent={30} steps={5} />
          <Progress percent={70} steps={5} />
          <Progress percent={100} steps={5} />
        </div>
      </Section>

      <Section title="Circle" hint="Sweeps clockwise from 12 o'clock. Value position is switchable.">
        <div style={{ marginBottom: "20px" }}>
          <Segmented
            options={[
              { value: "inside", label: "inside" },
              { value: "above", label: "above" },
              { value: "below", label: "below" },
            ]}
            value={circlePos}
            onChange={setCirclePos}
          />
        </div>
        <div style={{ display: "flex", gap: "24px", flexWrap: "wrap" }}>
          <Progress type="circle" percent={75} valuePosition={circlePos as "inside" | "above" | "below"} />
          <Progress type="circle" percent={100} valuePosition={circlePos as "inside" | "above" | "below"} />
          <Progress type="circle" percent={60} status="exception" valuePosition={circlePos as "inside" | "above" | "below"} />
          <Progress type="circle" percent={40} size={80} strokeWidth={4} valuePosition={circlePos as "inside" | "above" | "below"} />
        </div>
      </Section>

      <Section title="Dashboard" hint="Circle with a bottom gap, centred on it.">
        <div style={{ display: "flex", gap: "24px", flexWrap: "wrap" }}>
          <Progress type="dashboard" percent={35} />
          <Progress type="dashboard" percent={70} status="active" />
          <Progress type="dashboard" percent={100} />
          <Progress type="dashboard" percent={90} valuePosition="inside" size={100} strokeWidth={6} />
        </div>
      </Section>

      <Section title="Segments on circle / dashboard" hint="segments reshape the arc into coloured slices; the gap between slices follows the stroke cap.">
        <div style={{ display: "flex", gap: "24px", flexWrap: "wrap", alignItems: "flex-start" }}>
          <Progress type="circle" percent={percent} size={140} segments={segColors} valuePosition="inside" />
          <Progress type="circle" percent={percent} size={140} segments={segColors} strokeWidth={10} valuePosition="inside" />
          <Progress type="dashboard" percent={percent} size={140} segments={segColors} valuePosition="inside" />
          <Progress type="dashboard" percent={percent} size={140} segments={segColors} strokeWidth={10} valuePosition="inside" />
        </div>
      </Section>

      <Section title="Steps on circle / dashboard" hint="The arc is cut into N equal slices of the span that light up one by one.">
        <div style={{ display: "flex", gap: "24px", flexWrap: "wrap", alignItems: "flex-start" }}>
          <Progress type="circle" percent={percent} size={140} steps={5} valuePosition="inside" />
          <Progress type="circle" percent={percent} size={140} steps={5} strokeWidth={10} valuePosition="inside" />
          <Progress type="dashboard" percent={percent} size={140} steps={5} valuePosition="inside" />
          <Progress type="dashboard" percent={percent} size={140} steps={5} strokeWidth={10} valuePosition="inside" />
        </div>
      </Section>

      <Section title="Indeterminate" hint="Use when the completion is unknown (e.g. an install in progress). Line shows a sweeping band; circle / dashboard show an orbiting arc.">
        <div style={rowStyle}>
          <Progress indeterminate />
          <Progress indeterminate strokeWidth={16} />
          <Progress indeterminate strokeColor={{ from: "#0a6cff", to: "#a374f0" }} />
        </div>
        <div style={{ display: "flex", gap: "24px", flexWrap: "wrap", alignItems: "flex-start", marginTop: "16px" }}>
          <Progress type="circle" indeterminate size={120} />
          <Progress type="circle" indeterminate size={120} strokeWidth={10} />
          <Progress type="dashboard" indeterminate size={120} />
          <Progress type="dashboard" indeterminate size={120} strokeWidth={10} strokeColor={{ from: "#0a6cff", to: "#a374f0" }} />
        </div>
      </Section>

      <Section title="Colour & format" hint="Gradient stroke and a custom label formatter.">
        <div style={rowStyle}>
          <Progress percent={65} strokeColor={{ from: "#0a6cff", to: "#a374f0" }} />
          <Progress percent={45} strokeColor="#2ea043" format={(p) => `${Math.round(p / 10)} / 10`} />
          <Progress percent={80} strokeWidth={16} valuePosition="inside" />
        </div>
      </Section>
    </div>
  );
}
