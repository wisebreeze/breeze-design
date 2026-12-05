import { useState } from "react";
import { Button, LoadingOverlay, Switch } from "@breeze-design/react";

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

function MockPanel() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: "14px", fontWeight: 600, color: "var(--breeze-text)" }}>Q4 revenue</span>
        <span style={{ fontSize: "12px", color: "var(--breeze-text-3)" }}>Updated 2 min ago</span>
      </div>
      <span style={{ fontSize: "26px", fontWeight: 700, color: "var(--breeze-text)", fontVariantNumeric: "tabular-nums" }}>
        ¥ 4,820,000
      </span>
      <div style={{ height: "8px", borderRadius: "999px", background: "var(--breeze-surface-2)" }}>
        <div style={{ width: "64%", height: "100%", borderRadius: "999px", background: "var(--breeze-brand)" }} />
      </div>
      <div style={{ fontSize: "12px", color: "var(--breeze-text-3)" }}>64% of the quarterly target</div>
    </div>
  );
}

export default function LoadingOverlayDemo() {
  const [basic, setBasic] = useState(true);
  const [blur, setBlur] = useState(false);
  const [delayed, setDelayed] = useState(false);
  const [labelled, setLabelled] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [standalone, setStandalone] = useState(true);

  const bolt = (setter: (v: boolean) => void, ms = 1600) => {
    setter(true);
    window.setTimeout(() => setter(false), ms);
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>LoadingOverlay</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Dimmed veil with a spinner, used to block a region while data is in flight.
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
          <h3 style={sectionTitle}>Basic</h3>
          <p style={sectionDesc}>
            Pass the block as children — the wrapper becomes the positioning context. Toggle it to see the fade in
            and out.
          </p>
          <div style={{ width: "360px" }}>
            <LoadingOverlay loading={basic}>
              <div
                style={{
                  padding: "20px",
                  borderRadius: "10px",
                  border: "1px solid var(--breeze-stroke)",
                  background: "var(--breeze-surface-2)",
                }}
              >
                <MockPanel />
              </div>
            </LoadingOverlay>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "12px" }}>
            <Switch checked={basic} onChange={setBasic} size="sm" aria-label="Toggle loading" />
            <span style={{ fontSize: "12px", color: "var(--breeze-text-3)" }}>
              {basic ? "loading" : "idle"}
            </span>
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Blur</h3>
          <p style={sectionDesc}>
            `blur` adds a backdrop blur under the dim layer, so the blocked content loses legibility without
            disappearing.
          </p>
          <div style={{ width: "360px" }}>
            <LoadingOverlay loading={blur} blur>
              <div
                style={{
                  padding: "20px",
                  borderRadius: "10px",
                  border: "1px solid var(--breeze-stroke)",
                  background: "var(--breeze-surface-2)",
                }}
              >
                <MockPanel />
              </div>
            </LoadingOverlay>
          </div>
          <div style={{ display: "flex", gap: "10px", marginTop: "12px" }}>
            <Button size="sm" onClick={() => bolt(setBlur, 1600)}>
              Simulate refresh
            </Button>
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Label</h3>
          <p style={sectionDesc}>`label` renders below the spinner and is announced by screen readers.</p>
          <div style={{ width: "360px" }}>
            <LoadingOverlay loading={labelled} label="Syncing invoices…">
              <div
                style={{
                  padding: "20px",
                  borderRadius: "10px",
                  border: "1px solid var(--breeze-stroke)",
                  background: "var(--breeze-surface-2)",
                }}
              >
                <MockPanel />
              </div>
            </LoadingOverlay>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "12px" }}>
            <Switch checked={labelled} onChange={setLabelled} size="sm" aria-label="Toggle label" />
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Delayed</h3>
          <p style={sectionDesc}>
            `delay` postpones the veil so a 200ms request never flashes a spinner. This one waits 600ms.
          </p>
          <div style={{ width: "360px" }}>
            <LoadingOverlay loading={delayed} delay={600} label="Loading…">
              <div
                style={{
                  padding: "20px",
                  borderRadius: "10px",
                  border: "1px solid var(--breeze-stroke)",
                  background: "var(--breeze-surface-2)",
                }}
              >
                <MockPanel />
              </div>
            </LoadingOverlay>
          </div>
          <div style={{ display: "flex", gap: "10px", marginTop: "12px" }}>
            <Button size="sm" onClick={() => bolt(setDelayed, 400)}>
              Fast request (400ms)
            </Button>
            <Button size="sm" onClick={() => bolt(setDelayed, 2200)}>
              Slow request (2.2s)
            </Button>
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Fullscreen</h3>
          <p style={sectionDesc}>
            `fullscreen` switches the veil to a fixed, viewport-wide layer — for page-level boots and route
            changes.
          </p>
          <Button onClick={() => bolt(setFullscreen, 2000)}>Enter fullscreen loading</Button>
          <LoadingOverlay loading={fullscreen} fullscreen label="Starting up…" />
        </div>

        <div>
          <h3 style={sectionTitle}>Standalone on a positioned parent</h3>
          <p style={sectionDesc}>
            Without children the overlay fills the nearest positioned ancestor, so you can drop it next to any
            block.
          </p>
          <div
            style={{
              position: "relative",
              width: "360px",
              padding: "20px",
              borderRadius: "10px",
              border: "1px solid var(--breeze-stroke)",
              background: "var(--breeze-surface-2)",
            }}
          >
            <MockPanel />
            <LoadingOverlay loading={standalone} size="small" blur />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "12px" }}>
            <Switch checked={standalone} onChange={setStandalone} size="sm" aria-label="Toggle standalone overlay" />
          </div>
        </div>
      </section>
    </div>
  );
}
