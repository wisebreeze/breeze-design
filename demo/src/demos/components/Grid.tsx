import { useState } from "react";
import { Grid, Segmented, Text } from "@breeze-design/react";

function Section({ title, hint, children }: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
        marginBottom: "24px",
      }}
    >
      <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 600, color: "var(--breeze-text)" }}>{title}</h2>
      {hint && <p style={{ margin: "0 0 20px", fontSize: "13px", color: "var(--breeze-text-2)" }}>{hint}</p>}
      {children}
    </section>
  );
}

function Cell({ label, color }: { label: string; color: string }) {
  return (
    <div
      style={{
        background: color,
        color: "#fff",
        padding: "20px",
        borderRadius: "8px",
        fontSize: "14px",
        fontWeight: 600,
        textAlign: "center",
        minHeight: "60px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {label}
    </div>
  );
}

export default function GridDemo() {
  const [columns, setColumns] = useState("3");
  const [gap, setGap] = useState("md");

  const gapValue = gap === "none" ? 0 : gap;

  return (
    <div style={{ padding: "32px 24px", maxWidth: "900px", margin: "0 auto" }}>
      <h1 style={{ margin: "0 0 8px", fontSize: "28px", fontWeight: 700, color: "var(--breeze-text)" }}>Grid</h1>
      <p style={{ margin: "0 0 32px", fontSize: "15px", color: "var(--breeze-text-2)" }}>
        CSS grid layout container with typed props for columns, rows, gaps,
        and alignment.
      </p>

      <Section title="Interactive" hint="Adjust columns and gap to see the grid respond.">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
          <Segmented
            value={columns}
            onChange={setColumns}
            options={[
              { label: "1 col", value: "1" },
              { label: "2 col", value: "2" },
              { label: "3 col", value: "3" },
              { label: "4 col", value: "4" },
            ]}
          />
          <Segmented
            value={gap}
            onChange={setGap}
            options={[
              { label: "none", value: "none" },
              { label: "sm", value: "sm" },
              { label: "md", value: "md" },
              { label: "lg", value: "lg" },
              { label: "xl", value: "xl" },
            ]}
          />
        </div>
        <div style={{ background: "var(--breeze-surface-2)", borderRadius: "8px", padding: "16px" }}>
          <Grid columns={parseInt(columns)} gap={gapValue === "none" ? 0 : gapValue as any}>
            {Array.from({ length: 6 }, (_, i) => (
              <Cell key={i} label={`Cell ${i + 1}`} color={`hsl(${i * 60}, 70%, 55%)`} />
            ))}
          </Grid>
        </div>
      </Section>

      <Section title="Custom template" hint='columns="1fr 2fr 1fr" for asymmetric layouts.'>
        <div style={{ background: "var(--breeze-surface-2)", borderRadius: "8px", padding: "16px" }}>
          <Grid columns="1fr 2fr 1fr" gap={12}>
            <Cell label="Sidebar" color="#6366f1" />
            <Cell label="Main Content" color="#ec4899" />
            <Cell label="Aside" color="#f59e0b" />
            <Cell label="Nav" color="#10b981" />
            <Cell label="Article" color="#3b82f6" />
            <Cell label="Ads" color="#ef4444" />
          </Grid>
        </div>
      </Section>

      <Section title="Holy grail layout" hint="A classic header / sidebar / main / aside / footer grid using template areas.">
        <div style={{ background: "var(--breeze-surface-2)", borderRadius: "8px", padding: "16px", minHeight: "300px" }}>
          <Grid
            columns="200px 1fr 200px"
            rows="auto 1fr auto"
            gap={12}
            areas={[
              "header header header",
              "nav    main   aside",
              "footer footer footer",
            ]}
          >
            <div style={{ gridArea: "header", background: "#6366f1", color: "#fff", padding: "12px", borderRadius: "8px", fontWeight: 600, textAlign: "center" }}>Header</div>
            <div style={{ gridArea: "nav", background: "#ec4899", color: "#fff", padding: "12px", borderRadius: "8px", fontWeight: 600, textAlign: "center" }}>Nav</div>
            <div style={{ gridArea: "main", background: "#f59e0b", color: "#fff", padding: "12px", borderRadius: "8px", fontWeight: 600, textAlign: "center" }}>Main</div>
            <div style={{ gridArea: "aside", background: "#10b981", color: "#fff", padding: "12px", borderRadius: "8px", fontWeight: 600, textAlign: "center" }}>Aside</div>
            <div style={{ gridArea: "footer", background: "#3b82f6", color: "#fff", padding: "12px", borderRadius: "8px", fontWeight: 600, textAlign: "center" }}>Footer</div>
          </Grid>
        </div>
      </Section>

      <Section title="Auto-flow dense" hint="autoFlow='dense' fills gaps with smaller items.">
        <div style={{ background: "var(--breeze-surface-2)", borderRadius: "8px", padding: "16px" }}>
          <Grid columns={4} gap={8} autoFlow="dense">
            <div style={{ background: "#6366f1", color: "#fff", padding: "20px", borderRadius: "8px", gridColumn: "span 2", fontWeight: 600, textAlign: "center" }}>Wide (span 2)</div>
            <div style={{ background: "#ec4899", color: "#fff", padding: "20px", borderRadius: "8px", fontWeight: 600, textAlign: "center" }}>1</div>
            <div style={{ background: "#f59e0b", color: "#fff", padding: "20px", borderRadius: "8px", fontWeight: 600, textAlign: "center" }}>2</div>
            <div style={{ background: "#10b981", color: "#fff", padding: "20px", borderRadius: "8px", gridColumn: "span 2", fontWeight: 600, textAlign: "center" }}>Wide (span 2)</div>
            <div style={{ background: "#3b82f6", color: "#fff", padding: "20px", borderRadius: "8px", fontWeight: 600, textAlign: "center" }}>3</div>
            <div style={{ background: "#ef4444", color: "#fff", padding: "20px", borderRadius: "8px", fontWeight: 600, textAlign: "center" }}>4</div>
          </Grid>
        </div>
      </Section>
    </div>
  );
}
