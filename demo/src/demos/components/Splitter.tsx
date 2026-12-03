import { Splitter } from "@breeze-design/react";

export default function SplitterDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Splitter</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Resizable panels.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <div style={{ height: "200px" }}>
          <Splitter>
            <Splitter.Panel defaultSize="50%" min="20%">
              <div style={{ padding: "16px", color: "var(--breeze-text-2)" }}>Left panel</div>
            </Splitter.Panel>
            <Splitter.Panel>
              <div style={{ padding: "16px", color: "var(--breeze-text-2)" }}>Right panel</div>
            </Splitter.Panel>
          </Splitter>
        </div>
      </section>
    </div>
  );
}
