import { Button, Dialog, Input, Link } from "@breeze-design/react";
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

export default function DialogDemo() {
  const [basic, setBasic] = useState(false);
  const [form, setForm] = useState(false);
  const [customBg, setCustomBg] = useState(false);
  const [top, setTop] = useState(false);
  const [noClose, setNoClose] = useState(false);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Dialog</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Modal dialog. While open, the page underneath cannot be scrolled or clicked.
        </p>
      </header>

      <Section title="Long page check" hint="Scroll a bit first, then open a dialog — the page must not scroll behind it and clicks must not reach these buttons.">
        {Array.from({ length: 6 }, (_, i) => (
          <p key={i} style={{ margin: "0 0 12px", color: "var(--breeze-text-2)" }}>
            Filler line {i + 1}. Try scrolling and clicking while a dialog is open.
            <Button size="sm" style={{ marginLeft: "8px" }} onClick={() => alert(`Filler ${i + 1} clicked`)}>Filler button</Button>
          </p>
        ))}
      </Section>

      <Section title="Basic" hint="Title, body content, close button and a footer with actions.">
        <Button size="sm" onClick={() => setBasic(true)}>Open basic</Button>
        <Dialog
          open={basic}
          onOpenChange={setBasic}
          title="Basic dialog"
          footer={
            <>
              <Button size="sm" variant="text" onClick={() => setBasic(false)}>Cancel</Button>
              <Button size="sm" variant="primary" onClick={() => setBasic(false)}>Confirm</Button>
            </>
          }
        >
          <p style={{ margin: 0 }}>Dialogs can hold any content, and the footer keeps the actions clear of it.</p>
        </Dialog>
      </Section>

      <Section title="Form + links" hint="Interactive content inside; body scrolls when it overflows.">
        <Button size="sm" onClick={() => setForm(true)}>Open form</Button>
        <Dialog
          open={form}
          onOpenChange={setForm}
          title="Edit profile"
          width="sm"
          footer={
            <>
              <Button size="sm" variant="text" onClick={() => setForm(false)}>Cancel</Button>
              <Button size="sm" variant="primary" onClick={() => setForm(false)}>Save</Button>
            </>
          }
        >
          <div style={{ display: "grid", gap: "12px" }}>
            <Input size="medium" placeholder="Display name" />
            <Input size="medium" placeholder="Email" />
            <Link href="#" onClick={(e) => e.preventDefault()}>Privacy policy</Link>
          </div>
        </Dialog>
      </Section>

      <Section title="Custom backdrop" hint="backdrop renders inside the backdrop layer; backdropStyle overrides its look.">
        <Button size="sm" onClick={() => setCustomBg(true)}>Custom backdrop</Button>
        <Dialog
          open={customBg}
          onOpenChange={setCustomBg}
          title="Custom backdrop"
          backdropStyle={{ background: "linear-gradient(160deg, rgba(10,108,255,0.55), rgba(163,116,240,0.55))", backdropFilter: "blur(4px)" }}
          backdrop={<div style={{ position: "absolute", inset: 0 }} aria-hidden="true" />}
          footer={<Button size="sm" variant="primary" onClick={() => setCustomBg(false)}>Got it</Button>}
        >
          <p style={{ margin: 0 }}>The backdrop layer accepts arbitrary content, e.g. artwork or a tinted blur.</p>
        </Dialog>
      </Section>

      <Section title="Top aligned / no close button / no backdrop close" hint="centered={false}; closable={false}; closeOnBackdrop={false}.">
        <div style={{ display: "flex", gap: "8px" }}>
          <Button size="sm" onClick={() => setTop(true)}>Top aligned</Button>
          <Button size="sm" onClick={() => setNoClose(true)}>Require button</Button>
        </div>
        <Dialog open={top} onOpenChange={setTop} title="Top aligned" centered={false} width="md">
          <p style={{ margin: 0 }}>Panel sits near the top of the viewport.</p>
        </Dialog>
        <Dialog
          open={noClose}
          onOpenChange={() => undefined}
          title="Confirm only"
          closable={false}
          closeOnBackdrop={false}
          closeOnEscape={false}
          width="sm"
          footer={
            <>
              <Button size="sm" onClick={() => setNoClose(false)}>Not now</Button>
              <Button size="sm" variant="primary" onClick={() => setNoClose(false)}>Accept</Button>
            </>
          }
        >
          <p style={{ margin: 0 }}>Only the footer buttons can dismiss this dialog.</p>
        </Dialog>
      </Section>
    </div>
  );
}
