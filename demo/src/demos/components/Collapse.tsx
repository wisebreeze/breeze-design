import { Collapse, Tag } from "@breeze-design/react";
import type { CollapseItem } from "@breeze-design/react";
import { useState } from "react";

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

const textBlocks: CollapseItem[] = [
  {
    key: "1",
    label: "This is panel header 1",
    children: <p style={{ margin: 0 }}>Panel content 1. Collapsing slides the height up and down.</p>,
  },
  {
    key: "2",
    label: "This is panel header 2",
    children: <p style={{ margin: 0 }}>Panel content 2.</p>,
  },
  {
    key: "3",
    label: "Disabled panel",
    disabled: true,
    children: <p style={{ margin: 0 }}>You should not see this.</p>,
  },
  {
    key: "4",
    label: "Header with extra",
    extra: <Tag variant="brand">12 items</Tag>,
    children: <p style={{ margin: 0 }}>Panels can carry right-aligned extra content.</p>,
  },
];

export default function CollapseDemo() {
  const [multi, setMulti] = useState<string | string[]>(["2"]);
  const [accordionKey, setAccordionKey] = useState<string | string[]>("1");

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Collapse</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Expandable panels with nesting and accordion mode.</p>
      </header>

      <Section title="Basic" hint="Multiple panels can be open at once.">
        <Collapse items={textBlocks} defaultActiveKey={["1"]} />
      </Section>

      <Section title="Accordion" hint="Only one panel stays open; opening another closes the previous one.">
        <Collapse accordion items={textBlocks.filter((i) => !i.disabled)} defaultActiveKey="1" />
      </Section>

      <Section title="Controlled — single or multiple" hint="State lives outside; open key(s) are echoed below.">
        <div style={{ display: "grid", gap: "16px", gridTemplateColumns: "1fr 1fr" }}>
          <div>
            <p style={{ margin: "0 0 8px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Multiple: <code>{JSON.stringify(multi)}</code></p>
            <Collapse items={textBlocks.filter((i) => !i.disabled)} activeKey={multi} onChange={setMulti} />
          </div>
          <div>
            <p style={{ margin: "0 0 8px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Accordion: <code>{JSON.stringify(accordionKey)}</code></p>
            <Collapse accordion items={textBlocks.filter((i) => !i.disabled)} activeKey={accordionKey} onChange={setAccordionKey} />
          </div>
        </div>
      </Section>

      <Section title="Nested" hint="A Collapse inside a panel's content; the outer panel grows with the inner one.">
        <Collapse
          defaultActiveKey="outer"
          items={[
            {
              key: "outer",
              label: "Outer panel",
              children: (
                <Collapse
                  bordered={false}
                  size="sm"
                  defaultActiveKey="inner-1"
                  items={[
                    { key: "inner-1", label: "Inner 1", children: <p style={{ margin: 0 }}>Nested content one.</p> },
                    { key: "inner-2", label: "Inner 2", children: <p style={{ margin: 0 }}>Nested content two.</p> },
                    { key: "inner-3", label: "Inner 3", children: <p style={{ margin: 0 }}>Nested content three.</p> },
                  ]}
                />
              ),
            },
          ]}
        />
      </Section>

      <Section title="Ghost / borderless + icon at end" hint="No outer frame; arrow moves to the right edge.">
        <Collapse ghost expandIconPosition="end" items={textBlocks.filter((i) => !i.disabled)} defaultActiveKey="1" />
      </Section>

      <Section title="Sizes" hint="sm / md / lg control header padding and heights.">
        <div style={{ display: "grid", gap: "16px" }}>
          <Collapse size="sm" items={textBlocks.slice(0, 2)} />
          <Collapse size="md" items={textBlocks.slice(0, 2)} />
          <Collapse size="lg" items={textBlocks.slice(0, 2)} />
        </div>
      </Section>
    </div>
  );
}
