import { Link } from "@breeze-design/react";

export default function LinkDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Link</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Hyperlink component.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", display: "flex", flexDirection: "column", gap: "12px" }}>
        <Link href="https://example.com" target="_blank" rel="noreferrer">External link</Link>
        <Link href="#" tone="subtle">Subtle link</Link>
        <Link href="#" disabled>Disabled link</Link>
      </section>
    </div>
  );
}
