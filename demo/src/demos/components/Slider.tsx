import { Slider } from "@breeze-design/react";
import { useState } from "react";

export default function SliderDemo() {
  const [value, setValue] = useState(50);
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Slider</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Draggable value slider.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <div style={{ width: "300px" }}>
          <Slider min={0} max={100} value={value} onChange={setValue} />
          <div style={{ marginTop: "8px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Value: {value}</div>
        </div>
      </section>
    </div>
  );
}
