import { useState } from "react";
import {
  NotificationProvider,
  useNotification,
  Button,
  type NotificationPlacement,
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
};

function BasicDemos() {
  const notify = useNotification();
  return (
    <Section title="Status variants" hint="Each variant carries its own icon and accent color.">
      <div style={btnRow}>
        <Button onClick={() => notify.show({ title: "Default", description: "A neutral notification with a description line." })}>
          Default
        </Button>
        <Button onClick={() => notify.info({ title: "Heads up", description: "Version 2.4 is now available for download." })}>
          Info
        </Button>
        <Button onClick={() => notify.success({ title: "Saved", description: "Your profile changes have been applied." })}>
          Success
        </Button>
        <Button onClick={() => notify.warning({ title: "Storage almost full", description: "You have used 92% of your 50 GB quota." })}>
          Warning
        </Button>
        <Button onClick={() => notify.error({ title: "Upload failed", description: "The connection was interrupted. Please retry.", duration: 0 })}>
          Error (sticky)
        </Button>
      </div>
    </Section>
  );
}

function RichContentDemo() {
  const notify = useNotification();
  return (
    <Section title="Rich content" hint="Pass arbitrary nodes as content — file lists, code blocks, custom layouts.">
      <div style={btnRow}>
        <Button
          onClick={() =>
            notify.show({
              type: "info",
              title: "Download complete",
              description: "3 files were added to your library.",
              meta: "just now",
              content: (
                <ul style={{ margin: 0, paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "4px" }}>
                  <li>Breeze-Setup-2.4.0.exe — 84.2 MB</li>
                  <li>changelog.md — 12 KB</li>
                  <li>signature.sig — 1 KB</li>
                </ul>
              ),
              actions: [
                { label: "Open folder", onClick: () => {} },
                { label: "View changelog", onClick: () => {}, type: "primary" },
              ],
              duration: 0,
            })
          }
        >
          Download result (file list)
        </Button>
        <Button
          onClick={() =>
            notify.error({
              title: "Build failed",
              description: "tsc reported 2 errors in src/Statistic.tsx.",
              meta: "12:04",
              content: (
                <pre
                  style={{
                    margin: 0,
                    padding: "10px 12px",
                    background: "var(--breeze-bg)",
                    border: "1px solid var(--breeze-stroke)",
                    borderRadius: "8px",
                    fontFamily: "var(--breeze-font-mono)",
                    fontSize: "12px",
                    color: "var(--breeze-danger)",
                    overflow: "auto",
                    whiteSpace: "pre-wrap",
                  }}
                >
{`src/Statistic.tsx(42,3): error TS2322:
  Type 'string' is not assignable to type 'number'.
src/Statistic.tsx(88,5): error TS2304:
  Cannot find name 'useCountUp'.`}
                </pre>
              ),
              actions: [
                { label: "Copy log", onClick: () => {} },
                { label: "Open file", onClick: () => {}, type: "primary" },
              ],
              duration: 0,
            })
          }
        >
          Error with code block
        </Button>
        <Button
          onClick={() =>
            notify.success({
              title: "Backup finished",
              description: "Your world was saved to the cloud.",
              meta: "2m ago",
              content: (
                <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>World size</span>
                    <span style={{ color: "var(--breeze-text)" }}>1.84 GB</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Duration</span>
                    <span style={{ color: "var(--breeze-text)" }}>42s</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Snapshot</span>
                    <span style={{ color: "var(--breeze-text)" }}>2026-12-03 12:02</span>
                  </div>
                </div>
              ),
              actions: [{ label: "View snapshots", onClick: () => {}, type: "primary" }],
            })
          }
        >
          Summary with key/value list
        </Button>
      </div>
    </Section>
  );
}

function ActionsDemo() {
  const notify = useNotification();
  return (
    <Section title="Multiple actions" hint="The footer holds several buttons; the primary one uses the brand color.">
      <div style={btnRow}>
        <Button
          onClick={() =>
            notify.warning({
              title: "Unsaved changes",
              description: "You have unsaved edits. Leave without saving?",
              actions: [
                { label: "Cancel", onClick: () => {} },
                { label: "Discard", onClick: () => {} },
                { label: "Save & leave", onClick: () => {}, type: "primary" },
              ],
              duration: 0,
            })
          }
        >
          3-action confirmation
        </Button>
        <Button
          onClick={() =>
            notify.info({
              title: "New friend request",
              description: "Alex wants to join your server.",
              meta: "5m ago",
              actions: [
                { label: "Decline", onClick: () => {} },
                { label: "Accept", onClick: () => {}, type: "primary" },
              ],
              duration: 0,
            })
          }
        >
          Social request
        </Button>
      </div>
    </Section>
  );
}

function PlacementDemoInner({
  placement,
  setPlacement,
  placements,
}: {
  placement: NotificationPlacement;
  setPlacement: (p: NotificationPlacement) => void;
  placements: NotificationPlacement[];
}) {
  const notify = useNotification();
  return (
    <Section title="Placement" hint="Notifications stack from any of the six corners/edges.">
      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center", marginBottom: "16px" }}>
        {placements.map((p) => (
          <Button
            key={p}
            variant={placement === p ? "primary" : "default"}
            onClick={() => setPlacement(p)}
          >
            {p}
          </Button>
        ))}
      </div>
      <Button
        onClick={() =>
          notify.show({
            title: `Stacked at ${placement}`,
            description: "Each new notification enters from the chosen edge.",
            meta: "now",
          })
        }
      >
        Fire at {placement}
      </Button>
    </Section>
  );
}

function PlacementDemo() {
  const [placement, setPlacement] = useState<NotificationPlacement>("bottom-right");
  const placements: NotificationPlacement[] = [
    "top-left",
    "top",
    "top-right",
    "bottom-left",
    "bottom",
    "bottom-right",
  ];
  return (
    <NotificationProvider placement={placement} maxCount={5} duration={4000} gap={12} offset={24}>
      <PlacementDemoInner placement={placement} setPlacement={setPlacement} placements={placements} />
    </NotificationProvider>
  );
}

function ControlDemo() {
  const notify = useNotification();
  const [lastId, setLastId] = useState<string | null>(null);
  return (
    <Section title="Imperative control" hint="show() returns an id; dismiss(id) or clear() remove them.">
      <div style={btnRow}>
        <Button
          onClick={() => {
            const id = notify.show({
              title: "Dismissible by id",
              description: "Use the button on the right to dismiss this one.",
              duration: 0,
            });
            setLastId(id);
          }}
        >
          Show (sticky)
        </Button>
        <Button
          variant="primary"
          disabled={!lastId}
          onClick={() => {
            if (lastId) {
              notify.dismiss(lastId);
              setLastId(null);
            }
          }}
        >
          Dismiss last
        </Button>
        <Button onClick={() => notify.clear()}>Clear all</Button>
      </div>
    </Section>
  );
}

export default function NotificationDemo() {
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
        Notification
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Global, stackable notification cards. Wider than toast, with a header,
        description, rich content slot, and a multi-action footer.
      </p>

      {/* The app-level NotificationProvider (top-right) serves these sections. */}
      <BasicDemos />
      <RichContentDemo />
      <ActionsDemo />
      <ControlDemo />

      {/* Placement section owns its own provider to switch the stack corner. */}
      <PlacementDemo />
    </div>
  );
}
