import { Spinner } from "@breeze-design/react";

export default function SpinnerDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Spinner</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Loading indicator.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", display: "flex", gap: "32px", alignItems: "center" }}>
        <Spinner size="tiny" />
        <Spinner size="small" />
        <Spinner size="medium" />
        <Spinner size="large" />
      </section>
    </div>
  );
}
