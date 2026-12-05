import { useState } from "react";
import { Slider } from "@breeze-design/react";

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
const hint: React.CSSProperties = {
  marginTop: "8px",
  fontSize: "12px",
  color: "var(--breeze-text-3)",
  fontVariantNumeric: "tabular-nums",
};

function formatClock(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function SliderDemo() {
  const [volume, setVolume] = useState(50);
  const [brightness, setBrightness] = useState(70);
  const [contrast, setContrast] = useState(40);
  const [level, setLevel] = useState(30);
  const [seek, setSeek] = useState(12);
  const [ratio, setRatio] = useState(0.35);
  const [sm, setSm] = useState(40);
  const [md, setMd] = useState(60);
  const [lg, setLg] = useState(80);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Slider</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Draggable value slider with brand-filled track. Mouse, touch and keyboard.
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
            Drag the thumb or click anywhere on the track. Focus the track and use Arrow keys, Home/End, or
            PageUp/PageDown for ±10 steps.
          </p>
          <div style={{ width: "320px" }}>
            <Slider min={0} max={100} value={volume} onChange={setVolume} label="Volume" showValue formatValue={(v) => `${v}%`} />
            <div style={hint}>Value: {volume}</div>
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Step marks</h3>
          <p style={sectionDesc}>
            Tick dots appear automatically when `step` divides the range into 2–20 intervals.
          </p>
          <div style={{ width: "320px" }}>
            <Slider min={0} max={100} step={10} value={level} onChange={setLevel} label="Level" showValue />
            <div style={hint}>Value: {level}</div>
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Decimal values</h3>
          <p style={sectionDesc}>
            Floating-point steps are snapped without drift — 0.05 here, formatted as a percentage.
          </p>
          <div style={{ width: "320px" }}>
            <Slider
              min={0}
              max={1}
              step={0.05}
              value={ratio}
              onChange={setRatio}
              label="Zoom"
              showValue
              formatValue={(v) => `${Math.round(v * 100)}%`}
            />
            <div style={hint}>Value: {ratio}</div>
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Sizes</h3>
          <p style={sectionDesc}>
            `size` controls the track thickness and thumb diameter of the default variant.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", width: "320px" }}>
            <Slider min={0} max={100} value={sm} onChange={setSm} size="sm" label="Small" showValue />
            <Slider min={0} max={100} value={md} onChange={setMd} size="md" label="Medium" showValue />
            <Slider min={0} max={100} value={lg} onChange={setLg} size="lg" label="Large" showValue />
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Thin rail</h3>
          <p style={sectionDesc}>
            `variant="thin"` swaps the chunky capsule for a slim rail with a protruding thumb — the media seek bar
            look. Works well with a time formatter.
          </p>
          <div style={{ width: "320px" }}>
            <Slider
              min={0}
              max={30}
              step={1}
              value={seek}
              onChange={setSeek}
              variant="thin"
              size="md"
              label="Playback"
              showValue
              formatValue={formatClock}
            />
            <div style={hint}>Value: {seek}s</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", width: "320px", marginTop: "20px" }}>
            <Slider min={0} max={30} value={seek} onChange={setSeek} variant="thin" size="sm" label="Thin small" showValue formatValue={formatClock} />
            <Slider min={0} max={30} value={seek} onChange={setSeek} variant="thin" size="lg" label="Thin large" showValue formatValue={formatClock} />
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Disabled</h3>
          <p style={sectionDesc}>
            Disabled sliders dim out, ignore pointer input, and drop out of the tab order.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", width: "320px" }}>
            <Slider min={0} max={100} value={42} onChange={() => {}} label="Default" showValue disabled />
            <Slider min={0} max={100} value={42} onChange={() => {}} variant="thin" size="md" label="Thin" showValue disabled />
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Settings panel</h3>
          <p style={sectionDesc}>
            Multiple sliders stacked with labels and live values — the typical display-settings layout.
          </p>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "14px",
              width: "320px",
              padding: "16px",
              borderRadius: "10px",
              background: "var(--breeze-surface-2)",
            }}
          >
            <Slider min={0} max={100} value={brightness} onChange={setBrightness} label="Brightness" showValue formatValue={(v) => `${v}%`} />
            <Slider min={0} max={100} value={contrast} onChange={setContrast} label="Contrast" showValue formatValue={(v) => `${v}%`} />
            <Slider min={0} max={30} value={seek} onChange={setSeek} label="Saturation" showValue formatValue={(v) => `${v}`} variant="thin" />
          </div>
        </div>
      </section>
    </div>
  );
}
