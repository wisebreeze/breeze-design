import { Radio } from "@breeze-design/react";
import { useState } from "react";

export default function RadioDemo() {
  const [value, setValue] = useState("a");
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Radio</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Single radio button with label.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <Radio name="grp" value="a" checked={value === "a"} onChange={() => setValue("a")}>Option A</Radio>
          <Radio name="grp" value="b" checked={value === "b"} onChange={() => setValue("b")}>Option B</Radio>
          <Radio name="grp" value="c" checked={value === "c"} onChange={() => setValue("c")}>Option C</Radio>
        </div>
      </section>
    </div>
  );
}
