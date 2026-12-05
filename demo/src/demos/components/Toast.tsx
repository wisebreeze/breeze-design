import { useState } from "react";
import {
  ToastProvider,
  useToast,
  Button,
  Segmented,
  type ToastPlacement,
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

const btnRow: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "12px",
  alignItems: "center",
};

const PLACEMENT_OPTIONS = [
  { label: "↖", value: "top-left" },
  { label: "↑", value: "top" },
  { label: "↗", value: "top-right" },
  { label: "◎", value: "center" },
  { label: "↙", value: "bottom-left" },
  { label: "↓", value: "bottom" },
  { label: "↘", value: "bottom-right" },
];

/** Status / rich content / stacking — all share one fixed-placement provider. */
function FixedPlacementDemos() {
  const toast = useToast();
  return (
    <>
      <Section
        title="Status variants"
        hint="Six built-in types: default, info, success, warning, error, loading. Each carries a matching icon and accent color on the left border."
      >
        <div style={btnRow}>
          <Button onClick={() => toast.show("A neutral message")}>
            Default
          </Button>
          <Button onClick={() => toast.info("Here is some information")}>
            Info
          </Button>
          <Button onClick={() => toast.success("Changes saved successfully")}>
            Success
          </Button>
          <Button onClick={() => toast.warning("This action cannot be undone")}>
            Warning
          </Button>
          <Button onClick={() => toast.error("Failed to upload the file")}>
            Error
          </Button>
          <Button
            onClick={() => {
              const id = toast.loading("Importing data…");
              setTimeout(() => {
                toast.dismiss(id);
                toast.success("Import complete");
              }, 2500);
            }}
          >
            Loading → Success
          </Button>
        </div>
      </Section>

      <Section
        title="Rich content"
        hint="Title + description and custom duration. No close button or action — toasts are display-only."
      >
        <div style={btnRow}>
          <Button
            onClick={() =>
              toast.show({
                title: "New version available",
                description: "Breeze Design v0.4.0 was just released.",
                duration: 8000,
              })
            }
          >
            Title + description (8s)
          </Button>
          <Button
            onClick={() =>
              toast.warning({
                title: "Unsaved changes",
                description: "You have 3 unsaved fields.",
                duration: 0,
              })
            }
          >
            Sticky warning
          </Button>
          <Button onClick={() => toast.clear()}>Clear all</Button>
        </div>
      </Section>

      <Section
        title="Stacking"
        hint="Fire multiple toasts rapidly — they stack with a gap. The stack is capped at maxCount (5 here); the oldest is dismissed when exceeded."
      >
        <div style={btnRow}>
          <Button
            onClick={() => {
              for (let i = 0; i < 7; i++) {
                setTimeout(() => {
                  toast.info(`Message ${i + 1} of 7`);
                }, i * 150);
              }
            }}
          >
            Fire 7 (maxCount = 5)
          </Button>
          <Button
            onClick={() => {
              toast.success("Task A done");
              setTimeout(() => toast.success("Task B done"), 300);
              setTimeout(() => toast.success("Task C done"), 600);
            }}
          >
            Stagger 3
          </Button>
        </div>
      </Section>

      <Section
        title="Click-through"
        hint="Toasts have pointer-events: none — clicks and hover pass through to the UI below. The button underneath stays fully interactive while a toast is visible over it."
      >
        <div style={{ position: "relative", display: "inline-block" }}>
          <Button
            onClick={() => toast.success("Button clicked — toast did not block it")}
          >
            Click me
          </Button>
          <div style={{ marginTop: "12px" }}>
            <Button onClick={() => toast.info("A toast is showing — try clicking the button above")}>
              Show toast over the button
            </Button>
          </div>
        </div>
      </Section>
    </>
  );
}

/** Placement demo — owns its own provider so switching placement only
 *  affects this section's toasts, not the rest of the page. */
function PlacementDemo() {
  const [placement, setPlacement] = useState<ToastPlacement>("top-right");
  return (
    <Section
      title="Placement"
      hint="Pick a corner/edge or the center, then fire a toast. Center stacks in the middle of the viewport and switches the card to a vertical layout — icon above, text centered below."
    >
      <div style={{ ...btnRow, marginBottom: "16px" }}>
        <Segmented
          value={placement}
          onChange={(v) => setPlacement(v as ToastPlacement)}
          options={PLACEMENT_OPTIONS}
        />
        <span style={{ fontSize: "13px", color: "var(--breeze-text-3)" }}>
          Current: {placement}
        </span>
      </div>
      <ToastProvider
        key={placement}
        placement={placement}
        maxCount={5}
        duration={4000}
        gap={12}
        offset={24}
      >
        <PlacementDemoInner placement={placement} />
      </ToastProvider>
    </Section>
  );
}

function PlacementDemoInner({ placement }: { placement: ToastPlacement }) {
  const toast = useToast();
  return (
    <div style={btnRow}>
      <Button onClick={() => toast.info(`Toast at ${placement}`)}>
        Fire at {placement}
      </Button>
    </div>
  );
}

/** Centered stack — icon above the message, accent edge on top. */
function CenterDemoInner() {
  const toast = useToast();
  return (
    <div style={btnRow}>
      <Button onClick={() => toast.show("A neutral message")}>Default</Button>
      <Button onClick={() => toast.info("Here is some information")}>Info</Button>
      <Button onClick={() => toast.success("Changes saved successfully")}>Success</Button>
      <Button
        onClick={() =>
          toast.show({
            title: "New version available",
            description: "Breeze Design v0.4.0 was just released.",
            duration: 8000,
          })
        }
      >
        Title + description
      </Button>
      <Button
        onClick={() => {
          const id = toast.loading("Importing data…");
          setTimeout(() => {
            toast.dismiss(id);
            toast.success("Import complete");
          }, 2200);
        }}
      >
        Loading → Success
      </Button>
    </div>
  );
}

function CenterDemo() {
  return (
    <Section
      title="Centered"
      hint='placement="center" pins the stack to the middle of the viewport. The card flips to a column layout — icon above, text centered below — and the accent edge moves from the left side to the top.'
    >
      <ToastProvider placement="center" maxCount={3} duration={2600} gap={10}>
        <CenterDemoInner />
      </ToastProvider>
    </Section>
  );
}

export default function ToastDemo() {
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
        Toast
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Lightweight, non-interactive toast notifications. No close button,
        no action button, no pause-on-hover — pointer events pass through
        to the UI below. Pure informational hints.
      </p>

      <ToastProvider placement="top" maxCount={5} duration={4000} gap={12} offset={24}>
        <FixedPlacementDemos />
      </ToastProvider>

      <PlacementDemo />

      <CenterDemo />
    </div>
  );
}
