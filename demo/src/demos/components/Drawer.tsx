import { useState } from "react";
import { Drawer, Button, Tag, type DrawerPlacement } from "@breeze-design/react";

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

const btnRow: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "12px",
};

export default function DrawerDemo() {
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<DrawerPlacement>("right");
  const [loading, setLoading] = useState(false);
  const [nested, setNested] = useState(false);

  const openAt = (p: DrawerPlacement) => {
    setPlacement(p);
    setOpen(true);
  };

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
        Drawer
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Slide-in panels anchored to any of the four edges. Backdrop click to
        close, skeleton loading, custom header actions, and multi-layer nesting.
      </p>

      <Section title="Placements" hint="The panel slides in from the chosen edge.">
        <div style={btnRow}>
          <Button onClick={() => openAt("left")}>Left</Button>
          <Button onClick={() => openAt("right")}>Right</Button>
          <Button onClick={() => openAt("top")}>Top</Button>
          <Button onClick={() => openAt("bottom")}>Bottom</Button>
        </div>
      </Section>

      <Section title="Loading state" hint="The body shows a skeleton while data is in flight.">
        <div style={btnRow}>
          <Button
            onClick={() => {
              setLoading(true);
              setOpen(true);
              window.setTimeout(() => setLoading(false), 1500);
            }}
          >
            Open with loading
          </Button>
        </div>
      </Section>

      <Section title="Custom header actions" hint="Two slots flank the title; the close button is independent.">
        <Button
          onClick={() => {
            setLoading(false);
            setOpen(true);
            setPlacement("right");
          }}
        >
          Open with actions
        </Button>
      </Section>

      <Section title="Multi-layer" hint="A drawer opened from inside another drawer stacks above it.">
        <Button
          onClick={() => {
            setLoading(false);
            setOpen(true);
            setPlacement("right");
          }}
        >
          Open drawer
        </Button>
      </Section>

      <Drawer
        open={open}
        onOpenChange={setOpen}
        title="Drawer panel"
        placement={placement}
        loading={loading}
        size={placement === "top" || placement === "bottom" ? "40%" : 420}
        headerLeft={<Tag variant="brand">Draft</Tag>}
        headerRight={
          <Button size="sm" variant="default" onClick={() => setNested(true)}>
            Open nested
          </Button>
        }
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
            <Button size="sm" variant="default" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" onClick={() => setOpen(false)}>
              Save
            </Button>
          </div>
        }
      >
        <p style={{ margin: "0 0 12px", color: "var(--breeze-text-2)", fontSize: "14px", lineHeight: 1.6 }}>
          This panel slides in from the <strong>{placement}</strong> edge. Click the
          backdrop to close, or press Escape. The header has a tag on the left and a
          button on the right — both fully customisable.
        </p>
        <p style={{ margin: "0", color: "var(--breeze-text-2)", fontSize: "14px", lineHeight: 1.6 }}>
          Try opening the nested drawer to see multi-layer stacking: it renders above
          this one with its own backdrop.
        </p>
      </Drawer>

      <Drawer
        open={nested}
        onOpenChange={setNested}
        title="Nested drawer"
        placement="right"
        size={360}
      >
        <p style={{ margin: "0", color: "var(--breeze-text-2)", fontSize: "14px", lineHeight: 1.6 }}>
          This drawer was opened from inside the first one. It stacks above with its
          own backdrop and a higher z-index. Close it to return to the parent drawer.
        </p>
      </Drawer>
    </div>
  );
}
