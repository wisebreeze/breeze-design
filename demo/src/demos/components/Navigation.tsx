import { useState } from "react";
import { Navigation, Button, type NavItem, type NavExpandMode } from "@breeze-design/react";

const ITEMS: NavItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: <span>📊</span>,
  },
  {
    key: "docs",
    label: "Documentation",
    icon: <span>📚</span>,
    children: [
      { key: "docs/getting-started", label: "Getting Started" },
      { key: "docs/api", label: "API Reference" },
      { key: "docs/faq", label: "FAQ" },
    ],
  },
  {
    key: "components",
    label: "Components",
    icon: <span>🧩</span>,
    children: [
      {
        key: "components/general",
        label: "General",
        children: [
          { key: "components/general/button", label: "Button" },
          { key: "components/general/icon", label: "Icon" },
        ],
      },
      {
        key: "components/layout",
        label: "Layout",
        children: [
          { key: "components/layout/grid", label: "Grid" },
          { key: "components/layout/space", label: "Space" },
        ],
      },
    ],
  },
  {
    key: "settings",
    label: "Settings",
    icon: <span>⚙️</span>,
    disabled: true,
  },
];

export default function NavigationDemo() {
  const [selected, setSelected] = useState<string | undefined>("docs/api");
  const [openKeys, setOpenKeys] = useState<string[]>(["docs", "components"]);
  const [collapsed, setCollapsed] = useState(false);
  const [expandMode, setExpandMode] = useState<NavExpandMode>("toggle");

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Navigation</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Sidebar menu with collapsible groups, active highlighting, and a collapsed rail flyout.
        </p>
      </header>

      <div style={{ marginBottom: "16px", display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
        <Button size="sm" variant={collapsed ? "primary" : "default"} onClick={() => setCollapsed((c) => !c)}>
          {collapsed ? "Expand" : "Collapse"}
        </Button>
        <span style={{ marginInlineStart: "8px", fontSize: "13px", color: "var(--breeze-text-2)" }}>expand mode:</span>
        <Button size="sm" variant={expandMode === "toggle" ? "primary" : "default"} onClick={() => setExpandMode("toggle")}>
          toggle
        </Button>
        <Button size="sm" variant={expandMode === "context" ? "primary" : "default"} onClick={() => setExpandMode("context")}>
          context
        </Button>
        <span style={{ marginInlineStart: "8px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
          Selected: <code>{selected ?? "—"}</code>
        </span>
      </div>

      <div style={{ display: "flex", gap: "24px", alignItems: "flex-start" }}>
        <Navigation
          items={ITEMS}
          selectedKey={selected}
          onSelect={(key) => setSelected(key)}
          openKeys={openKeys}
          onOpenChange={setOpenKeys}
          collapsed={collapsed}
          expandMode={expandMode}
        />
        <div style={{ flex: 1, padding: "24px", background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", minHeight: "400px" }}>
          <h2 style={{ margin: "0 0 12px", fontSize: "16px", fontWeight: 600 }}>
            {selected ?? "No selection"}
          </h2>
          <p style={{ margin: 0, fontSize: "14px", color: "var(--breeze-text-2)" }}>
            {expandMode === "toggle"
              ? "Click groups to expand/collapse inline with a slide animation. Toggle collapse for the icon-only rail — hovering a group pops out its children."
              : "Right-click a group to open a context menu listing its children. Select a child to navigate. The group stays collapsed inline."}
          </p>
        </div>
      </div>
    </div>
  );
}
