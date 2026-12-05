import { useState } from "react";
import { Dropdown } from "@breeze-design/react";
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

const sectionTitle: React.CSSProperties = {
  margin: "0 0 8px",
  fontSize: "15px",
  fontWeight: 600,
  color: "var(--breeze-text)",
};
const sectionDesc: React.CSSProperties = {
  margin: "0 0 12px",
  fontSize: "13px",
  color: "var(--breeze-text-2)",
};
const readout: React.CSSProperties = {
  marginTop: "12px",
  fontSize: "12px",
  color: "var(--breeze-text-3)",
  fontVariantNumeric: "tabular-nums",
};

export default function DropdownDemo() {
  const [format, setFormat] = useState({ bold: true, italic: false, underline: false });
  const [align, setAlign] = useState("left");

  const checkItems: MenuItem[] = [
    {
      key: "bold",
      type: "checkbox",
      label: "Bold",
      shortcut: "Ctrl+B",
      checked: format.bold,
      onCheckedChange: (v) => setFormat((f) => ({ ...f, bold: v })),
    },
    {
      key: "italic",
      type: "checkbox",
      label: "Italic",
      shortcut: "Ctrl+I",
      checked: format.italic,
      onCheckedChange: (v) => setFormat((f) => ({ ...f, italic: v })),
    },
    {
      key: "underline",
      type: "checkbox",
      label: "Underline",
      shortcut: "Ctrl+U",
      checked: format.underline,
      onCheckedChange: (v) => setFormat((f) => ({ ...f, underline: v })),
    },
    { key: "divider", type: "divider" },
    {
      key: "reset",
      label: "Reset formatting",
      onClick: () => setFormat({ bold: false, italic: false, underline: false }),
    },
  ];

  const radioItems: MenuItem[] = [
    {
      key: "left",
      type: "radio",
      label: "Align left",
      checked: align === "left",
      onCheckedChange: () => setAlign("left"),
    },
    {
      key: "center",
      type: "radio",
      label: "Align center",
      checked: align === "center",
      onCheckedChange: () => setAlign("center"),
    },
    {
      key: "right",
      type: "radio",
      label: "Align right",
      checked: align === "right",
      onCheckedChange: () => setAlign("right"),
    },
    {
      key: "justify",
      type: "radio",
      label: "Justified",
      disabled: true,
      onCheckedChange: () => setAlign("justify"),
    },
  ];

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Dropdown</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Button-triggered menu with actions, checkboxes and radio options.
        </p>
      </header>
      <section
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "32px",
          background: "var(--breeze-surface)",
          border: "1px solid var(--breeze-stroke)",
          borderRadius: "12px",
          padding: "24px",
        }}
      >
        <div>
          <h3 style={sectionTitle}>Actions</h3>
          <p style={sectionDesc}>Plain actions, dividers, icons and the danger variant.</p>
          <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
            <div style={{ width: "200px" }}><Dropdown items={items}>Actions</Dropdown></div>
            <Dropdown items={items} iconOnly icon={<SettingsRegular />} />
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Checkbox items</h3>
          <p style={sectionDesc}>
            `type: "checkbox"` rows keep the menu open so several options can be toggled in one visit. Use
            `checked` + `onCheckedChange` for controlled state, or `defaultChecked` for local state.
          </p>
          <div style={{ width: "200px" }}>
            <Dropdown items={checkItems}>Format</Dropdown>
          </div>
          <div style={readout}>
            {Object.entries(format)
              .filter(([, on]) => on)
              .map(([name]) => name)
              .join(", ") || "none selected"}
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Radio items</h3>
          <p style={sectionDesc}>
            `type: "radio"` renders round indicators. The last option is disabled to show the frozen state.
          </p>
          <div style={{ width: "200px" }}>
            <Dropdown items={radioItems}>Alignment</Dropdown>
          </div>
          <div style={readout}>Current: {align}</div>
        </div>

        <div>
          <h3 style={sectionTitle}>Uncontrolled toggles</h3>
          <p style={sectionDesc}>
            Without `checked`, each row remembers its own state from `defaultChecked` — no parent state needed.
          </p>
          <div style={{ width: "200px" }}>
            <Dropdown
              items={[
                { key: "a", type: "checkbox", label: "Autosave", defaultChecked: true },
                { key: "b", type: "checkbox", label: "Spell check" },
                { key: "c", type: "radio", label: "Light theme", defaultChecked: true },
                { key: "d", type: "radio", label: "Dark theme" },
              ]}
            >
              Preferences
            </Dropdown>
          </div>
        </div>
      </section>
    </div>
  );
}
