import { Breadcrumb } from "@breeze-design/react";
import type { BreadcrumbItem } from "@breeze-design/react";

const items: BreadcrumbItem[] = [
  { key: "home", label: "Home" },
  { key: "settings", label: "Settings" },
  { key: "account", label: "Account" },
];

export default function BreadcrumbDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Breadcrumb</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Navigation trail.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <Breadcrumb items={items} />
      </section>
    </div>
  );
}
