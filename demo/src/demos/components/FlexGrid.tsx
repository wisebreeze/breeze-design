import { Flex, Grid, Text, Segmented } from "@breeze-design/react";
import { useState } from "react";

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
      <h2
        style={{
          margin: "0 0 4px",
          fontSize: "18px",
          fontWeight: 600,
          color: "var(--breeze-text)",
        }}
      >
        {title}
      </h2>
      {hint && (
        <p
          style={{
            margin: "0 0 20px",
            fontSize: "13px",
            color: "var(--breeze-text-2)",
          }}
        >
          {hint}
        </p>
      )}
      {children}
    </section>
  );
}

function Box({ children, color = "var(--breeze-brand-soft)" }: {
  children: React.ReactNode;
  color?: string;
}) {
  return (
    <div
      style={{
        background: color,
        borderRadius: "8px",
        padding: "16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "60px",
        color: "var(--breeze-brand)",
        fontWeight: 600,
      }}
    >
      {children}
    </div>
  );
}

export default function FlexGridDemo() {
  const [direction, setDirection] = useState<"row" | "column">("row");
  const [justify, setJustify] = useState<"start" | "center" | "between" | "end">("between");
  const [cols, setCols] = useState("3");

  return (
    <div style={{ padding: "32px 24px", maxWidth: "900px", margin: "0 auto" }}>
      <h1
        style={{
          margin: "0 0 8px",
          fontSize: "28px",
          fontWeight: 700,
          color: "var(--breeze-text)",
        }}
      >
        Flex & Grid
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Layout primitives: Flex for one-dimensional layouts, Grid for
        two-dimensional layouts.
      </p>

      {/* ── Flex ── */}
      <Section
        title="Flex — justify & direction"
        hint="Interactive: switch direction and justify to see how items distribute."
      >
        <div style={{ display: "flex", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
          <Segmented
            value={direction}
            onChange={(v) => setDirection(v as typeof direction)}
            options={[
              { label: "row", value: "row" },
              { label: "column", value: "column" },
            ]}
          />
          <Segmented
            value={justify}
            onChange={(v) => setJustify(v as typeof justify)}
            options={[
              { label: "start", value: "start" },
              { label: "center", value: "center" },
              { label: "between", value: "between" },
              { label: "end", value: "end" },
            ]}
          />
        </div>
        <Flex direction={direction} justify={justify} align="center" gap={12}>
          <Box>A</Box>
          <Box>B</Box>
          <Box>C</Box>
        </Flex>
      </Section>

      <Section
        title="Flex — grow item"
        hint="A box with flexGrow fills the remaining space."
      >
        <Flex gap={12} align="stretch">
          <Box>Fixed</Box>
          <div style={{ flexGrow: 1, minWidth: 0 }}>
            <Box color="var(--breeze-success-soft)">Grows to fill</Box>
          </div>
          <Box>Fixed</Box>
        </Flex>
      </Section>

      <Section
        title="Flex — wrap"
        hint="wrap='wrap' lets items flow to the next line when they don't fit."
      >
        <Flex wrap="wrap" gap={12}>
          {Array.from({ length: 8 }, (_, i) => (
            <Box key={i}>{i + 1}</Box>
          ))}
        </Flex>
      </Section>

      {/* ── Grid ── */}
      <Section
        title="Grid — columns"
        hint="Interactive: change the column count."
      >
        <div style={{ marginBottom: "16px" }}>
          <Segmented
            value={cols}
            onChange={setCols}
            options={[
              { label: "2", value: "2" },
              { label: "3", value: "3" },
              { label: "4", value: "4" },
            ]}
          />
        </div>
        <Grid columns={parseInt(cols)} gap={12}>
          {Array.from({ length: 6 }, (_, i) => (
            <Box key={i}>{i + 1}</Box>
          ))}
        </Grid>
      </Section>

      <Section
        title="Grid — span"
        hint="A child with gridColumn spans multiple columns."
      >
        <Grid columns={3} gap={12}>
          <Box>1</Box>
          <Box>2</Box>
          <Box>3</Box>
          <div style={{ gridColumn: "span 2" }}>
            <Box color="var(--breeze-accent-soft)">Spans 2 columns</Box>
          </div>
          <Box>5</Box>
          <Box>6</Box>
          <Box>7</Box>
          <div style={{ gridColumn: "span 3" }}>
            <Box color="var(--breeze-warning-soft)">Spans all 3 columns</Box>
          </div>
        </Grid>
      </Section>

      <Section
        title="Grid — template areas"
        hint="Named areas for a classic header / sidebar / main / footer layout."
      >
        <Grid
          columns="200px 1fr"
          rows="auto 1fr auto"
          gap={12}
          areas={[
            "header header",
            "sidebar main",
            "footer footer",
          ]}
        >
          <div style={{ gridArea: "header" }}>
            <Box color="var(--breeze-brand-soft)">Header</Box>
          </div>
          <div style={{ gridArea: "sidebar" }}>
            <Box color="var(--breeze-accent-soft)">Sidebar</Box>
          </div>
          <div style={{ gridArea: "main" }}>
            <Box color="var(--breeze-success-soft)">Main content</Box>
          </div>
          <div style={{ gridArea: "footer" }}>
            <Box color="var(--breeze-warning-soft)">Footer</Box>
          </div>
        </Grid>
      </Section>

      <Section
        title="Grid — custom tracks"
        hint='columns="1fr 2fr 1fr" creates a 1:2:1 ratio layout.'
      >
        <Grid columns="1fr 2fr 1fr" gap={12}>
          <Box>1fr</Box>
          <Box color="var(--breeze-accent-soft)">2fr</Box>
          <Box>1fr</Box>
        </Grid>
      </Section>
    </div>
  );
}
