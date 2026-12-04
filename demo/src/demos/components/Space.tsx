import { Space, Button, Divider, type SpaceSize } from "@breeze-design/react";
import { useState } from "react";

export default function SpaceDemo() {
  const [size, setSize] = useState<SpaceSize>("md");

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Space</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Even spacing between children — no per-item margin needed.
        </p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Size</h2>
        <div style={{ marginBottom: "12px", display: "flex", gap: "8px", alignItems: "center" }}>
          <span style={{ fontSize: "13px", color: "var(--breeze-text-2)" }}>size:</span>
          {(["xs", "sm", "md", "lg", "xl", "xxl"] as const).map((s) => (
            <Button key={s} size="sm" variant={size === s ? "primary" : "default"} onClick={() => setSize(s)}>
              {s}
            </Button>
          ))}
        </div>
        <Space size={size}>
          <Button>Save</Button>
          <Button>Cancel</Button>
          <Button variant="dashed">Draft</Button>
        </Space>
      </section>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Vertical</h2>
        <Space direction="vertical" size="md">
          <div style={{ padding: "12px", background: "var(--breeze-surface-2)", borderRadius: "8px" }}>Row A</div>
          <div style={{ padding: "12px", background: "var(--breeze-surface-2)", borderRadius: "8px" }}>Row B</div>
          <div style={{ padding: "12px", background: "var(--breeze-surface-2)", borderRadius: "8px" }}>Row C</div>
        </Space>
      </section>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>With split</h2>
        <Space split={<Divider orientation="vertical" />}>
          <a style={{ color: "var(--breeze-brand)", cursor: "pointer" }}>Terms</a>
          <a style={{ color: "var(--breeze-brand)", cursor: "pointer" }}>Privacy</a>
          <a style={{ color: "var(--breeze-brand)", cursor: "pointer" }}>Help</a>
        </Space>
      </section>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Wrap</h2>
        <Space wrap size="md">
          {Array.from({ length: 12 }, (_, i) => (
            <Button key={i}>Item {i + 1}</Button>
          ))}
        </Space>
      </section>
    </div>
  );
}
