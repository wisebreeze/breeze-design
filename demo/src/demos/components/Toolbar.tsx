import { useState } from "react";
import {
  Toolbar,
  Segmented,
  type ToolbarDisplayMode,
  AddRegular,
  SearchRegular,
  ArrowUndoRegular,
  ArrowRedoRegular,
  CutRegular,
  ClipboardRegular,
  SelectAllOnRegular,
  ArrowResetRegular,
  StarFilled,
  PersonRegular,
} from "@breeze-design/react";

function Section({ title, hint, children }: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
        marginBottom: "24px",
      }}
    >
      <h2
        style={{
          margin: "0 0 4px",
          fontSize: "18px",
          fontWeight: 600,
          color: "var(--breeze-text)",
        }}
      >
        {title}
      </h2>
      {hint && (
        <p
          style={{
            margin: "0 0 20px",
            fontSize: "13px",
            color: "var(--breeze-text-2)",
          }}
        >
          {hint}
        </p>
      )}
      {children}
    </section>
  );
}

const MODE_OPTIONS: { label: string; value: ToolbarDisplayMode }[] = [
  { label: "Icon", value: "icon" },
  { label: "Text", value: "text" },
  { label: "Both", value: "both" },
];

const ITEMS = [
  { key: "new", label: "New File", icon: <AddRegular fontSize={16} /> },
  { key: "open", label: "Open", icon: <SearchRegular fontSize={16} /> },
  { key: "save", label: "Save", icon: <ClipboardRegular fontSize={16} /> },
  { key: "undo", label: "Undo", icon: <ArrowUndoRegular fontSize={16} /> },
  { key: "redo", label: "Redo", icon: <ArrowRedoRegular fontSize={16} /> },
  { key: "cut", label: "Cut", icon: <CutRegular fontSize={16} /> },
  { key: "all", label: "Select All", icon: <SelectAllOnRegular fontSize={16} /> },
  { key: "reset", label: "Reset", icon: <ArrowResetRegular fontSize={16} /> },
  { key: "star", label: "Star", icon: <StarFilled fontSize={16} /> },
  { key: "me", label: "Profile", icon: <PersonRegular fontSize={16} /> },
];

function ModeDemo() {
  const [mode, setMode] = useState<ToolbarDisplayMode>("both");
  const [width, setWidth] = useState(640);
  const [last, setLast] = useState<string>("—");

  return (
    <Section
      title="Display modes & overflow"
      hint="Switch between icon-only, text-only, and icon+text. Drag the slider to shrink the toolbar — items that no longer fit collapse into a trailing ··· button; click it to see the hidden actions in a menu."
    >
      <div style={{ display: "flex", gap: "12px", alignItems: "center", marginBottom: "16px", flexWrap: "wrap" }}>
        <Segmented
          value={mode}
          onChange={(v) => setMode(v as ToolbarDisplayMode)}
          options={MODE_OPTIONS}
        />
        <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
          Width
          <input
            type="range"
            min={180}
            max={900}
            value={width}
            onChange={(e) => setWidth(Number(e.target.value))}
          />
          <span style={{ fontVariantNumeric: "tabular-nums", minWidth: "48px" }}>{width}px</span>
        </label>
        <span style={{ fontSize: "13px", color: "var(--breeze-text-3)" }}>
          Last clicked: <strong style={{ color: "var(--breeze-text)" }}>{last}</strong>
        </span>
      </div>

      <div
        style={{
          border: "1px solid var(--breeze-stroke)",
          borderRadius: "8px",
          background: "var(--breeze-surface-2)",
          padding: "8px",
          overflow: "hidden",
        }}
      >
        <Toolbar
          displayMode={mode}
          items={ITEMS.map((it) => ({
            ...it,
            onClick: () => setLast(it.label),
          }))}
          style={{ width: `${width}px`, maxWidth: "100%" }}
        />
      </div>
    </Section>
  );
}

function SizeDemo() {
  const [last, setLast] = useState<string>("—");
  return (
    <Section
      title="Sizes"
      hint="sm and md presets. Both use icon+text here; the overflow behaviour is identical."
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div
          style={{
            border: "1px solid var(--breeze-stroke)",
            borderRadius: "8px",
            background: "var(--breeze-surface-2)",
            padding: "8px",
          }}
        >
          <Toolbar
            size="sm"
            items={ITEMS.slice(0, 6).map((it) => ({ ...it, onClick: () => setLast(`${it.label} (sm)`) }))}
          />
        </div>
        <div
          style={{
            border: "1px solid var(--breeze-stroke)",
            borderRadius: "8px",
            background: "var(--breeze-surface-2)",
            padding: "8px",
          }}
        >
          <Toolbar
            size="md"
            items={ITEMS.slice(0, 6).map((it) => ({ ...it, onClick: () => setLast(`${it.label} (md)`) }))}
          />
        </div>
        <span style={{ fontSize: "13px", color: "var(--breeze-text-3)" }}>
          Last clicked: <strong style={{ color: "var(--breeze-text)" }}>{last}</strong>
        </span>
      </div>
    </Section>
  );
}

export default function ToolbarDemo() {
  return (
    <div style={{ padding: "32px 24px", maxWidth: "900px", margin: "0 auto" }}>
      <h1
        style={{
          margin: "0 0 8px",
          fontSize: "28px",
          fontWeight: 700,
          color: "var(--breeze-text)",
        }}
      >
        Toolbar
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Horizontal action bar with icon / text / icon+text modes. When the row
        is too narrow, overflow items collapse into a ··· button whose menu
        lists the hidden actions — the same pattern VS Code uses.
      </p>

      <ModeDemo />
      <SizeDemo />
    </div>
  );
}
