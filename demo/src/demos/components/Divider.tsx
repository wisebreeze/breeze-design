import { Divider } from "@breeze-design/react";

export default function DividerDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Divider</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Horizontal and vertical separators.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Horizontal</h2>
        <div>Content above</div>
        <Divider />
        <div>Content below</div>
        <Divider label="With label" />
        <div>Content after labeled divider</div>
      </section>
    </div>
  );
}
