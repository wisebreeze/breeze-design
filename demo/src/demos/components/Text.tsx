import { Text } from "@breeze-design/react";

export default function TextDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Text</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Typography variants.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", display: "flex", flexDirection: "column", gap: "12px" }}>
        <Text variant="display">Display</Text>
        <Text variant="title">Title</Text>
        <Text variant="heading">Heading</Text>
        <Text variant="subheading">Subheading</Text>
        <Text variant="body">Body text</Text>
        <Text variant="body2">Body 2 text</Text>
        <Text variant="caption">Caption</Text>
        <Text variant="keyboard" as="kbd">Ctrl</Text>
        <Text variant="code" as="code">variableName</Text>
      </section>
    </div>
  );
}
