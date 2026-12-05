import { useState } from "react";
import { Flex, Segmented, Text, type FlexDirection, type FlexJustify, type FlexAlign, type FlexWrap } from "@breeze-design/react";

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

function Box({ label, color }: { label: string; color: string }) {
  return (
    <div
      style={{
        background: color,
        color: "#fff",
        padding: "12px 16px",
        borderRadius: "8px",
        fontSize: "13px",
        fontWeight: 600,
        textAlign: "center",
        minWidth: "60px",
      }}
    >
      {label}
    </div>
  );
}

export default function FlexDemo() {
  const [direction, setDirection] = useState<FlexDirection>("row");
  const [justify, setJustify] = useState<FlexJustify>("start");
  const [align, setAlign] = useState<FlexAlign>("stretch");
  const [wrap, setWrap] = useState<FlexWrap>("nowrap");
  const [gap, setGap] = useState("md");

  const gapValue = gap === "none" ? 0 : gap;

  return (
    <div style={{ padding: "32px 24px", maxWidth: "900px", margin: "0 auto" }}>
      <h1 style={{ margin: "0 0 8px", fontSize: "28px", fontWeight: 700, color: "var(--breeze-text)" }}>Flex</h1>
      <p style={{ margin: "0 0 32px", fontSize: "15px", color: "var(--breeze-text-2)" }}>
        Flexible box layout container with typed props for direction,
        justification, alignment, wrapping, and gap.
      </p>

      <Section title="Interactive" hint="Adjust the props to see how Flex lays out its children.">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
          <Segmented
            value={direction}
            onChange={(v) => setDirection(v as FlexDirection)}
            options={[
              { label: "→ row", value: "row" },
              { label: "↓ column", value: "column" },
              { label: "← row-rev", value: "row-reverse" },
              { label: "↑ col-rev", value: "column-reverse" },
            ]}
          />
          <Segmented
            value={justify}
            onChange={(v) => setJustify(v as FlexJustify)}
            options={[
              { label: "start", value: "start" },
              { label: "center", value: "center" },
              { label: "end", value: "end" },
              { label: "between", value: "between" },
              { label: "around", value: "around" },
              { label: "evenly", value: "evenly" },
            ]}
          />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
          <Segmented
            value={align}
            onChange={(v) => setAlign(v as FlexAlign)}
            options={[
              { label: "stretch", value: "stretch" },
              { label: "start", value: "start" },
              { label: "center", value: "center" },
              { label: "end", value: "end" },
              { label: "baseline", value: "baseline" },
            ]}
          />
          <Segmented
            value={wrap}
            onChange={(v) => setWrap(v as FlexWrap)}
            options={[
              { label: "nowrap", value: "nowrap" },
              { label: "wrap", value: "wrap" },
              { label: "wrap-rev", value: "wrap-reverse" },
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
        <div
          style={{
            background: "var(--breeze-surface-2)",
            borderRadius: "8px",
            padding: "16px",
            minHeight: "200px",
            overflow: "hidden",
          }}
        >
          <Flex direction={direction} justify={justify} align={align} wrap={wrap} gap={gapValue === "none" ? 0 : gapValue as any}>
            <Box label="A" color="#6366f1" />
            <Box label="B" color="#ec4899" />
            <Box label="C" color="#f59e0b" />
            <Box label="D" color="#10b981" />
            <Box label="E" color="#3b82f6" />
          </Flex>
        </div>
      </Section>

      <Section title="Vertical stack" hint="direction='column' with gap for vertical layouts.">
        <div style={{ background: "var(--breeze-surface-2)", borderRadius: "8px", padding: "16px" }}>
          <Flex direction="column" gap={12}>
            <Box label="Header" color="#6366f1" />
            <Box label="Content" color="#ec4899" />
            <Box label="Footer" color="#f59e0b" />
          </Flex>
        </div>
      </Section>

      <Section title="Space between" hint="justify='between' for nav bars and toolbars.">
        <div style={{ background: "var(--breeze-surface-2)", borderRadius: "8px", padding: "16px" }}>
          <Flex justify="between" align="center">
            <Box label="Logo" color="#6366f1" />
            <Box label="Menu" color="#ec4899" />
            <Box label="User" color="#10b981" />
          </Flex>
        </div>
      </Section>

      <Section title="Wrap" hint="wrap='wrap' lets items flow to the next line.">
        <div style={{ background: "var(--breeze-surface-2)", borderRadius: "8px", padding: "16px", maxWidth: "400px" }}>
          <Flex wrap="wrap" gap={8}>
            {Array.from({ length: 8 }, (_, i) => (
              <Box key={i} label={`#${i + 1}`} color="#6366f1" />
            ))}
          </Flex>
        </div>
      </Section>
    </div>
  );
}
