/**
 * Breeze Design — Tabs & Segmented indicator demo.
 *
 * Each section exercises a different configuration so the sliding
 * indicator's position can be visually verified across:
 *   - horizontal / vertical placement
 *   - line / card / editable-card types
 *   - sm / md / lg sizes
 *   - controlled switching with many tabs (to trigger overflow scroll)
 *   - dynamic add / remove (editable-card)
 *   - Segmented elevated / filled variants and sizes
 *
 * The indicator bug manifested as "direction correct, position wrong":
 * the indicator slid the right way but was offset by the active tab's own
 * position (double offset). After the fix the indicator should sit exactly
 * under the active tab / segment in every scenario below.
 */

import { useState, useRef } from "react";
import { BreezeProvider } from "@breeze-design/react";
import { Tabs, Segmented } from "@breeze-design/react";
import type { TabItem } from "@breeze-design/react";

// ── Shared demo data ────────────────────────────────────────────────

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

const segOptions = [
  { value: "list", label: "List" },
  { value: "grid", label: "Grid" },
  { value: "gallery", label: "Gallery" },
  { value: "details", label: "Details" },
];

// ── Section wrapper ─────────────────────────────────────────────────

function Section({ title, hint, children }: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section style={{
      background: "var(--breeze-surface)",
      border: "1px solid var(--breeze-stroke)",
      borderRadius: "12px",
      padding: "24px",
      marginBottom: "24px",
    }}>
      <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 600, color: "var(--breeze-text)" }}>
        {title}
      </h2>
      {hint && (
        <p style={{ margin: "0 0 20px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
          {hint}
        </p>
      )}
      {children}
    </section>
  );
}

// ── Demo sections ───────────────────────────────────────────────────

function TabsLineHorizontal() {
  const [key, setKey] = useState("mods");
  return (
    <Section
      title="1. Line tabs — horizontal"
      hint="Switch tabs; the brand-colored indicator should slide and sit exactly under the active label. No double-offset."
    >
      <Tabs items={basicItems} activeKey={key} onChange={setKey} />
    </Section>
  );
}

function TabsLineVertical() {
  const [key, setKey] = useState("mods");
  return (
    <Section
      title="2. Line tabs — vertical (left placement)"
      hint="Indicator slides vertically along the left edge. Position must match the active tab's top."
    >
      <div style={{ height: "200px" }}>
        <Tabs items={basicItems} activeKey={key} onChange={setKey} tabPlacement="left" />
      </div>
    </Section>
  );
}

function TabsLineRight() {
  const [key, setKey] = useState("settings");
  return (
    <Section
      title="3. Line tabs — right placement"
      hint="Indicator on the right edge; content on the left."
    >
      <div style={{ height: "200px" }}>
        <Tabs items={basicItems} activeKey={key} onChange={setKey} tabPlacement="right" />
      </div>
    </Section>
  );
}

function TabsLineBottom() {
  const [key, setKey] = useState("about");
  return (
    <Section
      title="4. Line tabs — bottom placement"
      hint="Strip below content; indicator on the top edge of the strip."
    >
      <Tabs items={basicItems} activeKey={key} onChange={setKey} tabPlacement="bottom" />
    </Section>
  );
}

function TabsSizes() {
  const [k1, setK1] = useState("mods");
  const [k2, setK2] = useState("mods");
  const [k3, setK3] = useState("mods");
  return (
    <Section
      title="5. Line tabs — sizes sm / md / lg"
      hint="Indicator thickness stays 3px; width tracks each tab. Verify all three."
    >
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

function TabsCard() {
  const [key, setKey] = useState("mods");
  return (
    <Section
      title="6. Card tabs"
      hint="Card type has no sliding indicator (border-based). Verify the active card's bottom border merges with content."
    >
      <Tabs items={basicItems} activeKey={key} onChange={setKey} type="card" />
    </Section>
  );
}

function TabsOverflow() {
  const [key, setKey] = useState("tab-5");
  return (
    <Section
      title="7. Line tabs — overflow (12 tabs)"
      hint="Narrow the browser window so the strip scrolls. The indicator must still align to the active tab even after horizontal scroll."
    >
      <Tabs items={manyItems} activeKey={key} onChange={setKey} />
    </Section>
  );
}

function TabsEditableCard() {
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
    <Section
      title="8. Editable-card tabs — add / remove"
      hint="Add and remove tabs. After removing the active tab the indicator should move to the new active tab correctly."
    >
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

function SegmentedElevated() {
  const [v, setV] = useState("grid");
  return (
    <Section
      title="9. Segmented — elevated variant"
      hint="The white pill should slide to the active segment and sit exactly behind it. No double-offset."
    >
      <Segmented options={segOptions} value={v} onChange={setV} variant="elevated" />
    </Section>
  );
}

function SegmentedFilled() {
  const [v, setV] = useState("list");
  return (
    <Section
      title="10. Segmented — filled variant"
      hint="Brand-filled pill slides between segments; position must match the active one."
    >
      <Segmented options={segOptions} value={v} onChange={setV} variant="filled" />
    </Section>
  );
}

function SegmentedSizes() {
  const [v1, setV1] = useState("list");
  const [v2, setV2] = useState("grid");
  const [v3, setV3] = useState("gallery");
  return (
    <Section
      title="11. Segmented — sizes sm / md / lg"
      hint="Indicator height tracks each size; position stays aligned."
    >
      <div style={{ marginBottom: "12px" }}>
        <Segmented options={segOptions} value={v1} onChange={setV1} size="sm" />
      </div>
      <div style={{ marginBottom: "12px" }}>
        <Segmented options={segOptions} value={v2} onChange={setV2} size="md" />
      </div>
      <Segmented options={segOptions} value={v3} onChange={setV3} size="lg" />
    </Section>
  );
}

function SegmentedOverflow() {
  const [v, setV] = useState("opt-5");
  const opts = Array.from({ length: 10 }, (_, i) => ({ value: `opt-${i}`, label: `Option ${i + 1}` }));
  return (
    <Section
      title="12. Segmented — overflow (10 options)"
      hint="Narrow the window so the track scrolls. The indicator must align to the active segment after scroll."
    >
      <div style={{ maxWidth: "400px" }}>
        <Segmented options={opts} value={v} onChange={setV} />
      </div>
    </Section>
  );
}

// ── App ─────────────────────────────────────────────────────────────

export default function App() {
  const [dark, setDark] = useState(false);
  return (
    <BreezeProvider mode={dark ? "dark" : "light"} accentColor="#0a6cff">
      <div style={{
        minHeight: "100vh",
        background: "var(--breeze-surface-2)",
        padding: "40px 24px",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}>
        <div style={{ maxWidth: "900px", margin: "0 auto" }}>
          <header style={{ marginBottom: "32px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>
                Tabs & Segmented — Indicator Demo
              </h1>
              <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
                Verify the sliding indicator sits exactly under the active tab / segment in every scenario.
              </p>
            </div>
            <button
              onClick={() => setDark((d) => !d)}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                border: "1px solid var(--breeze-stroke)",
                background: "var(--breeze-surface)",
                color: "var(--breeze-text)",
                cursor: "pointer",
                fontSize: "13px",
              }}
            >
              {dark ? "Light" : "Dark"} mode
            </button>
          </header>

          <TabsLineHorizontal />
          <TabsLineVertical />
          <TabsLineRight />
          <TabsLineBottom />
          <TabsSizes />
          <TabsCard />
          <TabsOverflow />
          <TabsEditableCard />
          <SegmentedElevated />
          <SegmentedFilled />
          <SegmentedSizes />
          <SegmentedOverflow />
        </div>
      </div>
    </BreezeProvider>
  );
}
