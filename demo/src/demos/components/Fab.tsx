import { Fab } from "@breeze-design/react";
import { ArrowUpRegular, AddRegular } from "@fluentui/react-icons";

export default function FabDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Fab</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Floating action button.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <p style={{ color: "var(--breeze-text-2)", fontSize: "14px", marginBottom: "16px" }}>FABs are fixed-position. Scroll down to see them in the bottom-right corner.</p>
        <div style={{ height: "200px" }} />
        <Fab icon={<ArrowUpRegular />} aria-label="Back to top" visible onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} />
        <Fab icon={<AddRegular />} aria-label="New" text="New" variant="primary" visible onClick={() => alert("New!")} />
      </section>
    </div>
  );
}
