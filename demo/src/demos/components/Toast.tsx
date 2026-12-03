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

/** Inner app that consumes the toast API. */
function ToastDemoInner() {
  const toast = useToast();
  const [placement, setPlacement] = useState<ToastPlacement>("top-right");

  return (
    <div>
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
        hint="Title + description, custom duration, action button, and manual dismiss."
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
                description: "You have 3 unsaved fields. Leave anyway?",
                duration: 0,
                action: {
                  label: "Discard",
                  onClick: () => toast.success("Changes discarded"),
                },
              })
            }
          >
            Sticky + action
          </Button>
          <Button
            onClick={() =>
              toast.error({
                title: "Network error",
                description: "Check your connection and try again.",
                closable: true,
              })
            }
          >
            Closable error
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
        title="Placement"
        hint="Change the stack position. The provider controls this globally; new toasts appear in the selected corner."
      >
        <div style={{ ...btnRow, marginBottom: "16px" }}>
          <Segmented
            value={placement}
            onChange={(v) => setPlacement(v as ToastPlacement)}
            options={[
              { label: "↖", value: "top-left" },
              { label: "↑", value: "top" },
              { label: "↗", value: "top-right" },
              { label: "↙", value: "bottom-left" },
              { label: "↓", value: "bottom" },
              { label: "↘", value: "bottom-right" },
            ]}
          />
          <span style={{ fontSize: "13px", color: "var(--breeze-text-3)" }}>
            Current: {placement}
          </span>
        </div>
        <p style={{ fontSize: "13px", color: "var(--breeze-text-3)", margin: "0 0 12px" }}>
          Note: placement is set on the provider. To preview a different
          corner, select it above and fire a toast — the demo re-mounts the
          provider with the new placement.
        </p>
        <div style={btnRow}>
          <Button onClick={() => toast.info(`Toast at ${placement}`)}>
            Fire at {placement}
          </Button>
        </div>
      </Section>
    </div>
  );
}

export default function ToastDemo() {
  const [placement, setPlacement] = useState<ToastPlacement>("top-right");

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
        Global, stackable toast notifications with status variants,
        auto-dismiss, pause-on-hover, and six placements.
      </p>

      <div style={{ ...btnRow, marginBottom: "24px" }}>
        <span style={{ fontSize: "13px", color: "var(--breeze-text-3)" }}>
          Provider placement:
        </span>
        <Segmented
          value={placement}
          onChange={(v) => setPlacement(v as ToastPlacement)}
          options={[
            { label: "↖", value: "top-left" },
            { label: "↑", value: "top" },
            { label: "↗", value: "top-right" },
            { label: "↙", value: "bottom-left" },
            { label: "↓", value: "bottom" },
            { label: "↘", value: "bottom-right" },
          ]}
        />
      </div>

      {/* key forces remount when placement changes so the provider picks
          up the new value cleanly. */}
      <ToastProvider
        key={placement}
        placement={placement}
        maxCount={5}
        duration={4000}
        showProgress
        gap={12}
        offset={24}
      >
        <ToastDemoInner />
      </ToastProvider>
    </div>
  );
}
