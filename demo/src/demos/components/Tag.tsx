import { Tag } from "@breeze-design/react";

export default function TagDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Tag</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Status indicators.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
          <Tag variant="neutral">Default</Tag>
          <Tag variant="brand">Brand</Tag>
          <Tag variant="success">Success</Tag>
          <Tag variant="danger">Danger</Tag>
          <Tag variant="warning">Warning</Tag>
          <Tag variant="accent">Accent</Tag>
        </div>
      </section>
    </div>
  );
}
