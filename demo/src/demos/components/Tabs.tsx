import { Tabs } from "@breeze-design/react";
import type { TabItem } from "@breeze-design/react";
import { useState } from "react";

const items: TabItem[] = [
  { key: "info", label: "Info", children: <p>Info tab content.</p> },
  { key: "mods", label: "Mods", children: <p>Mods tab content.</p> },
  { key: "settings", label: "Settings", children: <p>Settings tab content.</p> },
];

export default function TabsDemo() {
  const [key, setKey] = useState("mods");
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Tabs</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Tabbed navigation.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <Tabs items={items} activeKey={key} onChange={setKey} />
      </section>
    </div>
  );
}
