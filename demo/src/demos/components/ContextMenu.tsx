import { ContextMenu } from "@breeze-design/react";
import type { MenuItem } from "@breeze-design/react";
import { FolderOpenRegular, CopyRegular, DeleteRegular, SettingsRegular, ShareRegular } from "@fluentui/react-icons";

const items: MenuItem[] = [
  { key: "open", label: "Open", icon: <FolderOpenRegular />, onClick: () => alert("Open") },
  { key: "copy", label: "Copy", icon: <CopyRegular />, onClick: () => alert("Copy") },
  { key: "divider", type: "divider" },
  { key: "share", label: "Share", icon: <ShareRegular />, onClick: () => alert("Share") },
  { key: "settings", label: "Settings", icon: <SettingsRegular />, onClick: () => alert("Settings") },
  { key: "divider2", type: "divider" },
  { key: "delete", label: "Delete", icon: <DeleteRegular />, danger: true, onClick: () => alert("Delete") },
];

export default function ContextMenuDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>ContextMenu</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Right-click to open menu.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <ContextMenu items={items}>
          <div style={{ padding: "60px", border: "2px dashed var(--breeze-stroke)", borderRadius: "8px", textAlign: "center", color: "var(--breeze-text-2)", fontSize: "14px" }}>
            Right-click here for context menu
          </div>
        </ContextMenu>
      </section>
    </div>
  );
}
