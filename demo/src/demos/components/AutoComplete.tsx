import { useState } from "react";
import { AutoComplete } from "@breeze-design/react";
import type { AutoCompleteOption } from "@breeze-design/react";

const options: AutoCompleteOption[] = [
  { key: "apple", value: "apple", label: "Apple" },
  { key: "banana", value: "banana", label: "Banana" },
  { key: "cherry", value: "cherry", label: "Cherry" },
  { key: "durian", value: "durian", label: "Durian" },
  { key: "elderberry", value: "elderberry", label: "Elderberry" },
];

export default function AutoCompleteDemo() {
  const [value, setValue] = useState("");
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>AutoComplete</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Input with suggestion dropdown.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <AutoComplete options={options} value={value} onChange={setValue} placeholder="Type a fruit..." style={{ width: "300px" }} />
      </section>
    </div>
  );
}
