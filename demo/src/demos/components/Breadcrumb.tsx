import { useState } from "react";
import { Breadcrumb, type BreadcrumbItem } from "@breeze-design/react";

export default function BreadcrumbDemo() {
  const [path, setPath] = useState("Components / Form / Input / Validation / Rules / Custom");

  const makeItems = (labels: string[]): BreadcrumbItem[] =>
    labels.map((label, i) => ({
      key: label,
      label,
      onClick: () => setPath(labels.slice(0, i + 1).join(" / ")),
    }));

  const shortItems = makeItems(["Home", "Components", "Button"]);
  const longItems = makeItems(["Home", "Components", "Form", "Input", "Validation", "Rules", "Custom"]);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Breadcrumb</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Navigation trail with overflow ellipsis — click "…" to see the hidden items in a menu.
        </p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600 }}>Basic</h2>
        <Breadcrumb items={shortItems} />
      </section>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600 }}>Overflow (maxItems: 3)</h2>
        <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
          7 items collapsed to 3 — click the "…" to open a menu with the hidden items.
        </p>
        <Breadcrumb items={longItems} maxItems={3} />
      </section>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600 }}>Current path</h2>
        <p style={{ margin: 0, fontSize: "14px", color: "var(--breeze-text-2)" }}>
          {path}
        </p>
      </section>
    </div>
  );
}
