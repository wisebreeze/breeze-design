import { Checkbox } from "@breeze-design/react";
import { useState } from "react";

export default function CheckboxDemo() {
  const [checked, setChecked] = useState(true);
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Checkbox</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Single checkbox with label.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <Checkbox checked={checked} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setChecked(e.target.checked)}>Enable feature</Checkbox>
          <Checkbox checked={false} onChange={() => {}}>Unchecked</Checkbox>
          <Checkbox checked disabled>Disabled checked</Checkbox>
        </div>
      </section>
    </div>
  );
}
