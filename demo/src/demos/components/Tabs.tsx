import { Tabs } from "@breeze-design/react";
import type { TabItem } from "@breeze-design/react";
import { useState, useRef } from "react";

const basicItems: TabItem[] = [
  { key: "info", label: "Info", children: <p>Info tab content.</p> },
  { key: "mods", label: "Mods", children: <p>Mods tab content.</p> },
  { key: "settings", label: "Settings", children: <p>Settings tab content.</p> },
  { key: "about", label: "About", children: <p>About tab content.</p> },
];

const manyItems: TabItem[] = Array.from({ length: 12 }, (_, i) => ({
  key: `tab-${i}`,
  label: `Tab ${i + 1}`,
  children: <p>Content for tab {i + 1}.</p>,
}));

function Section({ title, hint, children }: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
      <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 600, color: "var(--breeze-text)" }}>{title}</h2>
      {hint && <p style={{ margin: "0 0 20px", fontSize: "13px", color: "var(--breeze-text-2)" }}>{hint}</p>}
      {children}
    </section>
  );
}

function LineHorizontal() {
  const [key, setKey] = useState("mods");
  return (
    <Section title="Line tabs" hint="Switch tabs; the brand-colored indicator slides and sits exactly under the active label.">
      <Tabs items={basicItems} activeKey={key} onChange={setKey} />
    </Section>
  );
}

function LineVertical() {
  const [key, setKey] = useState("mods");
  return (
    <Section title="Vertical (left placement)" hint="Indicator slides vertically along the left edge.">
      <div style={{ height: "200px" }}>
        <Tabs items={basicItems} activeKey={key} onChange={setKey} tabPlacement="left" />
      </div>
    </Section>
  );
}

function LineRight() {
  const [key, setKey] = useState("settings");
  return (
    <Section title="Right placement" hint="Indicator on the right edge; content on the left.">
      <div style={{ height: "200px" }}>
        <Tabs items={basicItems} activeKey={key} onChange={setKey} tabPlacement="right" />
      </div>
    </Section>
  );
}

function LineBottom() {
  const [key, setKey] = useState("about");
  return (
    <Section title="Bottom placement" hint="Strip below content; indicator on the top edge of the strip.">
      <Tabs items={basicItems} activeKey={key} onChange={setKey} tabPlacement="bottom" />
    </Section>
  );
}

function Sizes() {
  const [k1, setK1] = useState("mods");
  const [k2, setK2] = useState("mods");
  const [k3, setK3] = useState("mods");
  return (
    <Section title="Sizes sm / md / lg" hint="Indicator thickness stays 3px; width tracks each tab.">
      <div style={{ marginBottom: "16px" }}>
        <Tabs items={basicItems} activeKey={k1} onChange={setK1} size="sm" />
      </div>
      <div style={{ marginBottom: "16px" }}>
        <Tabs items={basicItems} activeKey={k2} onChange={setK2} size="md" />
      </div>
      <Tabs items={basicItems} activeKey={k3} onChange={setK3} size="lg" />
    </Section>
  );
}

function CardType() {
  const [key, setKey] = useState("mods");
  return (
    <Section title="Card tabs" hint="Card type has no sliding indicator (border-based); the active card merges with content.">
      <Tabs items={basicItems} activeKey={key} onChange={setKey} type="card" />
    </Section>
  );
}

function Overflow() {
  const [key, setKey] = useState("tab-5");
  return (
    <Section title="Overflow (12 tabs)" hint="Narrow the browser window so the strip scrolls; the indicator still aligns to the active tab.">
      <Tabs items={manyItems} activeKey={key} onChange={setKey} />
    </Section>
  );
}

function EditableCard() {
  const [items, setItems] = useState<TabItem[]>(
    Array.from({ length: 4 }, (_, i) => ({
      key: `t${i}`,
      label: `Tab ${i + 1}`,
      children: <p>Editable content {i + 1}.</p>,
    })),
  );
  const [key, setKey] = useState("t0");
  const counter = useRef(4);

  return (
    <Section title="Editable-card tabs — add / remove" hint="After removing the active tab the indicator moves to the new active tab.">
      <Tabs
        items={items}
        activeKey={key}
        onChange={setKey}
        type="editable-card"
        onEdit={(action, k) => {
          if (action === "add") {
            const newKey = `t${counter.current++}`;
            setItems((prev) => [...prev, { key: newKey, label: `Tab ${items.length + 1}`, children: <p>New content.</p> }]);
            setKey(newKey);
          } else {
            setItems((prev) => {
              const next = prev.filter((it) => it.key !== k);
              if (k === key && next.length > 0) setKey(next[0].key);
              return next;
            });
          }
        }}
      />
    </Section>
  );
}

export default function TabsDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Tabs</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Tabbed navigation.</p>
      </header>
      <LineHorizontal />
      <LineVertical />
      <LineRight />
      <LineBottom />
      <Sizes />
      <CardType />
      <Overflow />
      <EditableCard />
    </div>
  );
}
