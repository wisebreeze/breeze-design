import { Button, Popover, Link, Input } from "@breeze-design/react";
import { useState } from "react";

function Section({ title, hint, children }: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
      <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 600, color: "var(--breeze-text)" }}>{title}</h2>
      {hint && <p style={{ margin: "0 0 20px", fontSize: "13px", color: "var(--breeze-text-2)" }}>{hint}</p>}
      {children}
    </section>
  );
}

function ActionsPopover() {
  const [open, setOpen] = useState(false);
  return (
    <Popover
      title="Rename instance"
      open={open}
      onOpenChange={setOpen}
      content={
        <div style={{ display: "grid", gap: "10px" }}>
          <Input size="small" placeholder="New name" />
          <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
            <Button size="sm" variant="text" onClick={() => setOpen(false)}>Cancel</Button>
            <Button size="sm" variant="primary" onClick={() => setOpen(false)}>Save</Button>
          </div>
        </div>
      }
    >
      <Button size="sm">Rename</Button>
    </Popover>
  );
}

export default function PopoverDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Popover</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Click-triggered floating card for interactive content.</p>
      </header>

      <Section title="Basic" hint="Click the button to toggle. Outside click or Escape closes it.">
        <Popover title="What is this?" content={<p style={{ margin: 0 }}>A popover can hold any content, and you can keep interacting with it.</p>}>
          <Button size="sm">Show popover</Button>
        </Popover>
      </Section>

      <Section title="Interactive content" hint="Form plus actions inside the bubble — buttons and inputs stay clickable.">
        <div style={{ display: "flex", gap: "12px" }}>
          <ActionsPopover />
          <Popover
            content={
              <div style={{ display: "grid", gap: "6px" }}>
                <Link href="#docs" onClick={(e) => e.preventDefault()}>Open documentation</Link>
                <Link href="#changelog" onClick={(e) => e.preventDefault()}>View changelog</Link>
              </div>
            }
          >
            <Button size="sm" variant="dashed">Links</Button>
          </Popover>
        </div>
      </Section>

      <Section title="Placements" hint="12 sides; the bubble is clamped into the viewport.">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
          {(["top", "bottom", "left", "right", "top-left", "top-right", "bottom-left", "bottom-right", "left-top", "left-bottom", "right-top", "right-bottom"] as const).map((p) => (
            <Popover key={p} placement={p} content={<span>{p}</span>}>
              <Button size="sm" variant="default">{p}</Button>
            </Popover>
          ))}
        </div>
      </Section>

      <Section title="Arrow" hint="The triangle follows the trigger and can be turned off with arrow={false}.">
        <div style={{ display: "flex", gap: "12px" }}>
          <Popover placement="top" title="With arrow" content={<span>The arrow points at the trigger.</span>}>
            <Button size="sm">With arrow</Button>
          </Popover>
          <Popover placement="top" arrow={false} title="No arrow" content={<span>No triangle on this bubble.</span>}>
            <Button size="sm">No arrow</Button>
          </Popover>
        </div>
      </Section>

      <Section title="Trigger actions" hint="Hover and right-click open the same bubble.">
        <div style={{ display: "flex", gap: "12px" }}>
          <Popover action="hover" content={<span>Opened on hover</span>}>
            <Button size="sm" variant="text">Hover me</Button>
          </Popover>
          <Popover action="contextMenu" content={<span>Opened on right click</span>}>
            <Button size="sm" variant="text">Right-click me</Button>
          </Popover>
        </div>
      </Section>

      <Section title="Title and width" hint="Custom min/max width with a heading.">
        <Popover title="Note" minWidth={240} maxWidth={280} content={<span>Bubble width is bounded by minWidth / maxWidth.</span>}>
          <Button size="sm">Sized popover</Button>
        </Popover>
      </Section>
    </div>
  );
}
