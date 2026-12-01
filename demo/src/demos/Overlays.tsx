/**
 * Overlays demo — Dropdown, ContextMenu, Tooltip.
 */
import { Dropdown, ContextMenu, Tooltip } from "@breeze-design/react";
import type { MenuItem } from "@breeze-design/react";
import {
  FolderOpenRegular,
  CopyRegular,
  DeleteRegular,
  SettingsRegular,
  ShareRegular,
} from "@fluentui/react-icons";

const menuItems: MenuItem[] = [
  { key: "open", label: "Open", icon: <FolderOpenRegular />, onClick: () => alert("Open") },
  { key: "copy", label: "Copy", icon: <CopyRegular />, onClick: () => alert("Copy") },
  { key: "divider", type: "divider" },
  { key: "share", label: "Share", icon: <ShareRegular />, onClick: () => alert("Share") },
  { key: "settings", label: "Settings", icon: <SettingsRegular />, onClick: () => alert("Settings") },
  { key: "divider2", type: "divider" },
  { key: "delete", label: "Delete", icon: <DeleteRegular />, danger: true, onClick: () => alert("Delete") },
];

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
      <span style={{ width: "120px", fontSize: "13px", color: "var(--breeze-text-2)" }}>{label}</span>
      {children}
    </div>
  );
}

export default function Overlays() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>
          Overlays
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Dropdown, ContextMenu, Tooltip.
        </p>
      </header>

      <section style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
      }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Dropdown</h2>
        <Row label="click trigger">
          <div style={{ width: "200px" }}>
            <Dropdown items={menuItems}>Actions</Dropdown>
          </div>
        </Row>
        <Row label="icon only">
          <Dropdown items={menuItems} iconOnly icon={<SettingsRegular />} />
        </Row>
      </section>

      <section style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
        marginTop: "24px",
      }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>ContextMenu</h2>
        <ContextMenu items={menuItems}>
          <div style={{
            padding: "40px",
            border: "2px dashed var(--breeze-stroke)",
            borderRadius: "8px",
            textAlign: "center",
            color: "var(--breeze-text-2)",
            fontSize: "14px",
          }}>
            Right-click here for context menu
          </div>
        </ContextMenu>
      </section>

      <section style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
        marginTop: "24px",
      }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Tooltip</h2>
        <Row label="top">
          <Tooltip content="This is a tooltip" placement="top">
            <span style={{ cursor: "help", textDecoration: "underline", color: "var(--breeze-text)" }}>Hover me</span>
          </Tooltip>
        </Row>
        <Row label="bottom">
          <Tooltip content="Tooltip below" placement="bottom">
            <span style={{ cursor: "help", textDecoration: "underline", color: "var(--breeze-text)" }}>Hover me</span>
          </Tooltip>
        </Row>
        <Row label="left">
          <Tooltip content="Tooltip on left" placement="left">
            <span style={{ cursor: "help", textDecoration: "underline", color: "var(--breeze-text)" }}>Hover me</span>
          </Tooltip>
        </Row>
        <Row label="right">
          <Tooltip content="Tooltip on right" placement="right">
            <span style={{ cursor: "help", textDecoration: "underline", color: "var(--breeze-text)" }}>Hover me</span>
          </Tooltip>
        </Row>
      </section>
    </div>
  );
}
