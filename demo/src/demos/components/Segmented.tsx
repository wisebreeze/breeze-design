import { Segmented } from "@breeze-design/react";
import { useState } from "react";

const options = [
  { value: "list", label: "List" },
  { value: "grid", label: "Gallery" },
  { value: "details", label: "Details" },
];

export default function SegmentedDemo() {
  const [value, setValue] = useState("list");
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Segmented</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Segmented control.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <Segmented options={options} value={value} onChange={setValue} />
      </section>
    </div>
  );
}
