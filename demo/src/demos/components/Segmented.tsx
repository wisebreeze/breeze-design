import { Segmented } from "@breeze-design/react";
import { useState } from "react";

const segOptions = [
  { value: "list", label: "List" },
  { value: "grid", label: "Grid" },
  { value: "gallery", label: "Gallery" },
  { value: "details", label: "Details" },
];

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

function Elevated() {
  const [v, setV] = useState("grid");
  return (
    <Section title="Elevated variant" hint="The white pill slides to the active segment and sits exactly behind it.">
      <Segmented options={segOptions} value={v} onChange={setV} variant="elevated" />
    </Section>
  );
}

function Filled() {
  const [v, setV] = useState("list");
  return (
    <Section title="Filled variant" hint="Brand-filled pill slides between segments.">
      <Segmented options={segOptions} value={v} onChange={setV} variant="filled" />
    </Section>
  );
}

function Sizes() {
  const [v1, setV1] = useState("list");
  const [v2, setV2] = useState("grid");
  const [v3, setV3] = useState("gallery");
  return (
    <Section title="Sizes sm / md / lg" hint="Indicator height tracks each size; position stays aligned.">
      <div style={{ marginBottom: "12px" }}>
        <Segmented options={segOptions} value={v1} onChange={setV1} size="sm" />
      </div>
      <div style={{ marginBottom: "12px" }}>
        <Segmented options={segOptions} value={v2} onChange={setV2} size="md" />
      </div>
      <Segmented options={segOptions} value={v3} onChange={setV3} size="lg" />
    </Section>
  );
}

function Overflow() {
  const [v, setV] = useState("opt-5");
  const opts = Array.from({ length: 10 }, (_, i) => ({ value: `opt-${i}`, label: `Option ${i + 1}` }));
  return (
    <Section title="Overflow (10 options)" hint="Narrow the track so it scrolls; the indicator aligns to the active segment after scroll.">
      <div style={{ maxWidth: "400px" }}>
        <Segmented options={opts} value={v} onChange={setV} />
      </div>
    </Section>
  );
}

function Vertical() {
  const [v1, setV1] = useState("grid");
  const [v2, setV2] = useState("list");
  const [v3, setV3] = useState("opt-5");
  const overflowOpts = Array.from({ length: 10 }, (_, i) => ({ value: `opt-${i}`, label: `Option ${i + 1}` }));
  return (
    <Section title="Vertical" hint="Stack segments vertically with the vertical prop. The indicator slides up and down. When options overflow, a custom scrollbar appears on the right edge.">
      <div style={{ display: "flex", gap: "24px", flexWrap: "wrap", alignItems: "flex-start" }}>
        <Segmented options={segOptions} value={v1} onChange={setV1} vertical />
        <Segmented options={segOptions} value={v2} onChange={setV2} variant="filled" vertical />
        <div style={{ maxHeight: "160px" }}>
          <Segmented options={overflowOpts} value={v3} onChange={setV3} vertical />
        </div>
      </div>
    </Section>
  );
}

export default function SegmentedDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Segmented</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Segmented control.</p>
      </header>
      <Elevated />
      <Filled />
      <Sizes />
      <Vertical />
      <Overflow />
    </div>
  );
}
