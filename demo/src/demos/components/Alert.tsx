import { useState } from "react";
import { Alert, Button } from "@breeze-design/react";
import type { AlertType } from "@breeze-design/react";

const TYPES: AlertType[] = ["info", "default", "success", "warning", "error"];

const LABELS: Record<AlertType, string> = {
  info: "Information",
  default: "Plain notice",
  success: "Success",
  warning: "Warning",
  error: "Error",
};

export default function AlertDemo() {
  const [resetKey, setResetKey] = useState(0);
  const [closedCount, setClosedCount] = useState(0);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Alert</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Inline notices with five semantic types, optional title, action slot, and a close button.
        </p>
      </header>

      <section
        style={{
          background: "var(--breeze-surface)",
          border: "1px solid var(--breeze-stroke)",
          borderRadius: "12px",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "32px",
        }}
      >
        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>
            Types
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {TYPES.map((type) => (
              <Alert key={type} type={type} title={LABELS[type]}>
                This is a {LABELS[type].toLowerCase()} message shown on a single line.
              </Alert>
            ))}
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>
            Title + description
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <Alert
              type="success"
              title="Deployment finished"
              description="Build 2026.12.02 was published to production in 42 seconds. No errors were reported during the release."
            />
            <Alert
              type="error"
              title="Payment failed"
              description="The card was declined by the issuer. Ask the customer to use another payment method, then retry the charge."
            />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>
            Closable
          </h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
            Closed {closedCount} time{closedCount === 1 ? "" : "s"}. Reset remounts the alerts.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <Alert
              key={`i-${resetKey}`}
              type="info"
              closable
              onClose={() => setClosedCount((c) => c + 1)}
              title="New version available"
              description="A newer build of the design system was published. Reload to pick up the latest tokens."
            />
            <Alert
              key={`w-${resetKey}`}
              type="warning"
              closable
              onClose={() => setClosedCount((c) => c + 1)}
            >
              Your session expires in 5 minutes.
            </Alert>
            <Alert
              key={`d-${resetKey}`}
              type="default"
              closable
              onClose={() => setClosedCount((c) => c + 1)}
            >
              Draft saved locally — not yet synced to the server.
            </Alert>
          </div>
          <div style={{ marginTop: "12px" }}>
            <Button variant="default" size="sm" onClick={() => setResetKey((k) => k + 1)}>
              Reset alerts
            </Button>
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>
            Action slot
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <Alert
              type="info"
              title="Invite pending"
              description="ada@example.com hasn't accepted the invitation yet."
              action={
                <>
                  <Button variant="default" size="sm">Resend</Button>
                  <Button variant="primary" size="sm">Copy link</Button>
                </>
              }
            />
            <Alert
              type="warning"
              closable
              description="Storage is 92% full. Archive old files to keep sync running."
              action={<Button variant="text" size="sm">Manage</Button>}
            />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>
            Icons
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <Alert type="info" showIcon={false} title="No icon">
              The notice reads fine without a glyph — useful in dense lists.
            </Alert>
            <Alert type="success" icon={<span style={{ fontSize: "14px" }}>🎉</span>} title="Custom icon">
              Any node can replace the built-in status icon.
            </Alert>
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>
            Long content
          </h3>
          <Alert
            type="error"
            title="Unable to connect to the sync service"
            description="The client retried 12 times over the last 4 minutes and every attempt timed out. Check your proxy settings, confirm that outbound traffic to sync.example.com:443 is allowed, then restart the client. Nothing has been lost — pending changes stay queued locally until a connection is re-established."
          />
        </div>
      </section>
    </div>
  );
}
