import { useState } from "react";
import { SwatchPicker, type SwatchSize } from "@breeze-design/react";

const PALETTE = [
  "#ff4d4f", "#ff7a45", "#fa8c16", "#faad14", "#a0d911",
  "#52c41a", "#13c2c2", "#1677ff", "#2f54eb", "#722ed1",
  "#eb2f96", "#f5222d", "#fa541c", "#faad14", "#fa8c16",
];

const NEUTRALS = [
  "#000000", "#333333", "#666666", "#999999", "#cccccc", "#ffffff",
];

export default function SwatchPickerDemo() {
  const [color, setColor] = useState("#1677ff");
  const [neutral, setNeutral] = useState<string | undefined>("#666666");
  const [size, setSize] = useState<SwatchSize>("medium");

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>SwatchPicker</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Simple preset colour picker — click a swatch to select.
        </p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600 }}>Basic</h2>
        <SwatchPicker colors={PALETTE} value={color} onChange={setColor} showLabel />
      </section>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600 }}>Grid (columns: 5)</h2>
        <SwatchPicker colors={PALETTE} value={color} onChange={setColor} columns={5} />
      </section>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600 }}>Sizes</h2>
        <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
          {(["small", "medium", "large"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSize(s)}
              style={{
                padding: "4px 12px", border: "1px solid var(--breeze-stroke)", borderRadius: "6px",
                background: size === s ? "var(--breeze-brand)" : "transparent",
                color: size === s ? "#fff" : "var(--breeze-text)", cursor: "pointer", fontSize: "13px",
              }}
            >
              {s}
            </button>
          ))}
        </div>
        <SwatchPicker colors={NEUTRALS} value={neutral} onChange={setNeutral} size={size} showLabel />
      </section>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600 }}>Disabled</h2>
        <SwatchPicker colors={PALETTE} defaultValue="#52c41a" disabled />
      </section>
    </div>
  );
}
