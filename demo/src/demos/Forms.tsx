/**
 * Forms demo — Checkbox, Radio, Slider.
 */
import { useState } from "react";
import { Checkbox, Radio, Slider } from "@breeze-design/react";

export default function Forms() {
  const [checked, setChecked] = useState(true);
  const [radio, setRadio] = useState("a");
  const [slider, setSlider] = useState(50);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>
          Forms
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Checkbox, Radio, Slider.
        </p>
      </header>

      <section style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
        marginBottom: "24px",
      }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Checkbox</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <Checkbox checked={checked} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setChecked(e.target.checked)}>Enable feature</Checkbox>
          <Checkbox checked={false} onChange={() => {}}>Unchecked</Checkbox>
          <Checkbox checked disabled>Disabled checked</Checkbox>
        </div>
      </section>

      <section style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
        marginBottom: "24px",
      }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Radio</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <Radio name="grp" value="a" checked={radio === "a"} onChange={() => setRadio("a")}>Option A</Radio>
          <Radio name="grp" value="b" checked={radio === "b"} onChange={() => setRadio("b")}>Option B</Radio>
          <Radio name="grp" value="c" checked={radio === "c"} onChange={() => setRadio("c")}>Option C</Radio>
        </div>
      </section>

      <section style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
      }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Slider</h2>
        <div style={{ width: "300px" }}>
          <Slider min={0} max={100} value={slider} onChange={setSlider} />
          <div style={{ marginTop: "8px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
            Value: {slider}
          </div>
        </div>
      </section>
    </div>
  );
}
