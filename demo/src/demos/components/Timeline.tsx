import { Timeline, Tag } from "@breeze-design/react";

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

const baseItems = [
  { time: "2026-12-01 09:00", title: "Build started", content: "CI picked up commit a1b2c3d on main.", status: "finish" as const },
  { time: "2026-12-01 09:04", title: "Tests passed", content: "1,204 tests, 0 failures in 3m 12s.", status: "finish" as const },
  { time: "2026-12-01 09:08", title: "Deploying", content: "Rolling out to 3 of 5 nodes.", status: "process" as const },
  { time: "2026-12-01 09:12", title: "Smoke check", content: "Pending — waiting for health probes.", status: "wait" as const },
];

export default function TimelineDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Timeline</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Vertical timeline with left / right / alternate / both layouts, custom dots, sorting, and pending state.
        </p>
      </header>

      <Section title="Left (default)" hint="Axis on the left, content on the right.">
        <Timeline items={baseItems} />
      </Section>

      <Section title="Right" hint="Axis on the right, content on the left.">
        <Timeline items={baseItems} mode="right" />
      </Section>

      <Section title="Alternate" hint="Axis in the center; items alternate sides.">
        <Timeline items={baseItems} mode="alternate" />
      </Section>

      <Section title="Both sides" hint="Axis on the left; each item carries leftContent + content.">
        <Timeline
          mode="both"
          items={baseItems.map((it) => ({
            ...it,
            leftContent: <Tag variant="brand">{it.title}</Tag>,
          }))}
        />
      </Section>

      <Section title="Pending" hint="A dashed ghost dot signals more events to come.">
        <Timeline items={baseItems} pending pendingDot={<span style={{ fontSize: "10px", color: "var(--breeze-text-3)" }}>…</span>} />
      </Section>

      <Section title="Descending order" hint="order=desc reverses the visual order without mutating the source.">
        <Timeline items={baseItems} order="desc" />
      </Section>

      <Section title="Custom dots & colors" hint="Per-item dot node or color override; error status shows a dismiss icon.">
        <Timeline
          items={[
            { ...baseItems[0], dot: <span style={{ width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "var(--breeze-brand)" }} /> },
            { ...baseItems[1], color: "#52c41a" },
            { ...baseItems[2], status: "error", content: "Deploy failed: node-2 rejected the image." },
            { ...baseItems[3], status: "wait" },
          ]}
        />
      </Section>

      <Section title="Clickable items" hint="onClick per item or onItemClick globally.">
        <Timeline
          items={baseItems.map((it) => ({
            ...it,
            onClick: () => window.alert(`Clicked: ${it.title}`),
          }))}
        />
      </Section>
    </div>
  );
}
