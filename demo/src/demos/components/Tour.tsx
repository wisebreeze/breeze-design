import { useState } from "react";
import { Button, Tour } from "@breeze-design/react";
import type { TourStep } from "@breeze-design/react";

const steps: TourStep[] = [
  {
    target: "#tour-upload",
    title: "Upload files",
    description: "This button opens the file picker. Drag and drop works here too.",
    placement: "bottom",
  },
  {
    target: "#tour-save",
    title: "Save your work",
    description: "Changes are saved automatically, but you can force a save here.",
    placement: "bottom",
  },
  {
    target: "#tour-status",
    title: "Current status",
    description: "The status badge tells you whether everything is in sync.",
    placement: "left",
    type: "primary",
  },
];

export default function TourDemo() {
  const [modalOpen, setModalOpen] = useState(false);
  const [nonModalOpen, setNonModalOpen] = useState(false);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Tour</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Step-by-step bubbles that point at product features. Non-modal mode keeps the page usable.
        </p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 600 }}>Toolbar</h2>
        <p style={{ margin: "0 0 20px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
          The tour highlights these three elements in order.
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <Button id="tour-upload" size="sm" variant="primary">Upload</Button>
          <Button id="tour-save" size="sm">Save</Button>
          <span id="tour-status" style={{ padding: "4px 10px", borderRadius: "6px", background: "var(--breeze-success-soft)", color: "var(--breeze-success)" }}>
            All changes saved
          </span>
        </div>
        <div style={{ display: "flex", gap: "12px", marginTop: "28px" }}>
          <Button size="sm" variant="primary" onClick={() => setModalOpen(true)}>Begin modal tour</Button>
          <Button size="sm" onClick={() => setNonModalOpen(true)}>Begin non-modal tour</Button>
        </div>
        <p style={{ fontSize: "12px", color: "var(--breeze-text-3)" }}>
          In non-modal mode you can click the toolbar buttons while the guide is open.
        </p>
      </section>

      <Tour open={modalOpen} steps={steps} onClose={() => setModalOpen(false)} />
      <Tour open={nonModalOpen} steps={steps} mask={false} onClose={() => setNonModalOpen(false)} />
    </div>
  );
}
