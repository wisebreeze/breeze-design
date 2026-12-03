import { Steps } from "@breeze-design/react";
import type { StepItem } from "@breeze-design/react";
import { useState } from "react";

const items: StepItem[] = [
  { key: "1", title: "Download" },
  { key: "2", title: "Install" },
  { key: "3", title: "Configure" },
  { key: "4", title: "Finish" },
];

export default function StepsDemo() {
  const [current, setCurrent] = useState(1);
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Steps</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Step-by-step progress.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <Steps items={items} current={current} onChange={setCurrent} />
      </section>
    </div>
  );
}
