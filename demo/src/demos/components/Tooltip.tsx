import { Tooltip } from "@breeze-design/react";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
      <span style={{ width: "80px", fontSize: "13px", color: "var(--breeze-text-2)" }}>{label}</span>
      {children}
    </div>
  );
}

export default function TooltipDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Tooltip</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Hover to show tooltip.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <Row label="top"><Tooltip content="This is a tooltip" placement="top"><span style={{ cursor: "help", textDecoration: "underline", color: "var(--breeze-text)" }}>Hover me</span></Tooltip></Row>
        <Row label="bottom"><Tooltip content="Tooltip below" placement="bottom"><span style={{ cursor: "help", textDecoration: "underline", color: "var(--breeze-text)" }}>Hover me</span></Tooltip></Row>
        <Row label="left"><Tooltip content="Tooltip on left" placement="left"><span style={{ cursor: "help", textDecoration: "underline", color: "var(--breeze-text)" }}>Hover me</span></Tooltip></Row>
        <Row label="right"><Tooltip content="Tooltip on right" placement="right"><span style={{ cursor: "help", textDecoration: "underline", color: "var(--breeze-text)" }}>Hover me</span></Tooltip></Row>
        <Row label="no arrow"><Tooltip content="No pointing arrow" arrow={false}><span style={{ cursor: "help", textDecoration: "underline", color: "var(--breeze-text)" }}>Hover me</span></Tooltip></Row>
      </section>
    </div>
  );
}
