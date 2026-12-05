import { useState } from "react";
import {
  SnackbarProvider,
  useSnackbar,
  Button,
  Segmented,
  type SnackbarPlacement,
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
  { label: "↙", value: "bottom-left" },
  { label: "↓", value: "bottom" },
  { label: "↘", value: "bottom-right" },
];

/** Status / rich content / stacking — all share one fixed-placement provider. */
function FixedPlacementDemos() {
  const snackbar = useSnackbar();
  return (
    <>
      <Section
        title="Status variants"
        hint="Six built-in types: default, info, success, warning, error, loading. Each carries a matching icon and accent color on the left border."
      >
        <div style={btnRow}>
          <Button onClick={() => snackbar.show("A neutral message")}>
            Default
          </Button>
          <Button onClick={() => snackbar.info("Here is some information")}>
            Info
          </Button>
          <Button onClick={() => snackbar.success("Changes saved successfully")}>
            Success
          </Button>
          <Button onClick={() => snackbar.warning("This action cannot be undone")}>
            Warning
          </Button>
          <Button onClick={() => snackbar.error("Failed to upload the file")}>
            Error
          </Button>
          <Button
            onClick={() => {
              const id = snackbar.loading("Importing data…");
              setTimeout(() => {
                snackbar.dismiss(id);
                snackbar.success("Import complete");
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
              snackbar.show({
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
              snackbar.warning({
                title: "Unsaved changes",
                description: "You have 3 unsaved fields. Leave anyway?",
                duration: 0,
                action: {
                  label: "Discard",
                  onClick: () => snackbar.success("Changes discarded"),
                },
              })
            }
          >
            Sticky + action
          </Button>
          <Button
            onClick={() =>
              snackbar.error({
                title: "Network error",
                description: "Check your connection and try again.",
                closable: true,
              })
            }
          >
            Closable error
          </Button>
          <Button onClick={() => snackbar.clear()}>Clear all</Button>
        </div>
      </Section>

      <Section
        title="Stacking"
        hint="Fire multiple snackbars rapidly — they stack with a gap. The stack is capped at maxCount (5 here); the oldest is dismissed when exceeded."
      >
        <div style={btnRow}>
          <Button
            onClick={() => {
              for (let i = 0; i < 7; i++) {
                setTimeout(() => {
                  snackbar.info(`Message ${i + 1} of 7`);
                }, i * 150);
              }
            }}
          >
            Fire 7 (maxCount = 5)
          </Button>
          <Button
            onClick={() => {
              snackbar.success("Task A done");
              setTimeout(() => snackbar.success("Task B done"), 300);
              setTimeout(() => snackbar.success("Task C done"), 600);
            }}
          >
            Stagger 3
          </Button>
        </div>
      </Section>
    </>
  );
}

/** Placement demo — owns its own provider so switching placement only
 *  affects this section's snackbars, not the rest of the page. */
function PlacementDemo() {
  const [placement, setPlacement] = useState<SnackbarPlacement>("top-right");
  return (
    <Section
      title="Placement"
      hint="Pick a corner/edge, then fire a snackbar. Each placement re-mounts a local provider so the snackbar appears exactly where selected."
    >
      <div style={{ ...btnRow, marginBottom: "16px" }}>
        <Segmented
          value={placement}
          onChange={(v) => setPlacement(v as SnackbarPlacement)}
          options={PLACEMENT_OPTIONS}
        />
        <span style={{ fontSize: "13px", color: "var(--breeze-text-3)" }}>
          Current: {placement}
        </span>
      </div>
      {/* key forces remount when placement changes so the provider picks
          up the new value cleanly. */}
      <SnackbarProvider
        key={placement}
        placement={placement}
        maxCount={5}
        duration={4000}
        showProgress
        gap={12}
        offset={24}
      >
        <PlacementDemoInner placement={placement} />
      </SnackbarProvider>
    </Section>
  );
}

function PlacementDemoInner({ placement }: { placement: SnackbarPlacement }) {
  const snackbar = useSnackbar();
  return (
    <div style={btnRow}>
      <Button onClick={() => snackbar.info(`Snackbar at ${placement}`)}>
        Fire at {placement}
      </Button>
    </div>
  );
}

export default function SnackbarDemo() {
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
        Snackbar
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Global, stackable snackbar notifications with status variants,
        auto-dismiss, pause-on-hover, and six placements.
      </p>

      {/* The app-level SnackbarProvider (top-right) serves these sections. */}
      <FixedPlacementDemos />

      {/* Placement section owns its own provider to switch the stack corner. */}
      <PlacementDemo />
    </div>
  );
}
