import { useState } from "react";
import { Cascader } from "@breeze-design/react";
import type { CascaderOption } from "@breeze-design/react";

const options: CascaderOption[] = [
  {
    value: "zhejiang", label: "Zhejiang",
    children: [
      { value: "hangzhou", label: "Hangzhou" },
      { value: "ningbo", label: "Ningbo" },
    ],
  },
  {
    value: "jiangsu", label: "Jiangsu",
    children: [
      { value: "nanjing", label: "Nanjing" },
      { value: "suzhou", label: "Suzhou" },
    ],
  },
];

export default function CascaderDemo() {
  const [value, setValue] = useState<string[]>([]);
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Cascader</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Multi-level dropdown selector.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <div style={{ width: "300px" }}>
          <Cascader options={options} value={value} onChange={(v) => setValue(v)} placeholder="Select region" clearable />
        </div>
      </section>
    </div>
  );
}
