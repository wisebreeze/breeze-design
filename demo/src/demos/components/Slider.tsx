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
  const [level, setLevel] = useState(30);
  const [ratio, setRatio] = useState(0.35);
  const [sm, setSm] = useState(40);
  const [md, setMd] = useState(60);
  const [lg, setLg] = useState(80);
  const [seek, setSeek] = useState(12);
  const [price, setPrice] = useState<number[]>([20, 80]);
  const [stops, setStops] = useState<number[]>([20, 50, 80]);
  const [pinned, setPinned] = useState<number[]>([0, 40, 100]);
  const [brightness, setBrightness] = useState(70);
  const [contrast, setContrast] = useState(40);
  const [reversed, setReversed] = useState(30);
  const [vertical, setVertical] = useState(60);
  const [verticalRev, setVerticalRev] = useState(40);
  const [temp, setTemp] = useState(22);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Slider</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Draggable value slider — single or multi-thumb, horizontal or vertical, with marks and tooltips.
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
            Drag the thumb or click anywhere on the track. Focus the track and use arrows, Home/End, or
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
          <p style={sectionDesc}>`size` controls the track thickness and thumb diameter.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", width: "320px" }}>
            <Slider min={0} max={100} value={sm} onChange={setSm} size="sm" label="Small" showValue />
            <Slider min={0} max={100} value={md} onChange={setMd} size="md" label="Medium" showValue />
            <Slider min={0} max={100} value={lg} onChange={setLg} size="lg" label="Large" showValue />
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Thin rail</h3>
          <p style={sectionDesc}>
            `variant="thin"` swaps the capsule for a slim rail with a protruding thumb — the media seek bar look.
          </p>
          <div style={{ width: "320px" }}>
            <Slider
              min={0}
              max={30}
              step={1}
              value={seek}
              onChange={setSeek}
              variant="thin"
              label="Playback"
              showValue
              formatValue={formatClock}
              tooltip
            />
            <div style={hint}>Value: {seek}s</div>
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Range</h3>
          <p style={sectionDesc}>
            `range` with an array value renders one thumb per entry. Thumbs cannot cross each other, and the fill
            covers the span between the outermost two.
          </p>
          <div style={{ width: "320px" }}>
            <Slider range value={price} onChange={setPrice} min={0} max={100} label="Price" showValue formatValue={(v) => `$${v}`} tooltip />
            <div style={hint}>Value: {price.join(" – ")}</div>
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Multi-thumb, click to add</h3>
          <p style={sectionDesc}>
            `addable` inserts a thumb where you click and release on empty track (or press and drag). Capped by
            `maxThumbs`.
          </p>
          <div style={{ width: "320px" }}>
            <Slider range addable maxThumbs={4} step={5} value={stops} onChange={setStops} min={0} max={100} label="Stops" showValue tooltip />
            <div style={hint}>Values: {stops.join(", ")}</div>
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Disabled thumbs</h3>
          <p style={sectionDesc}>
            `disabledThumbs` freezes individual thumbs by their index in sorted order. The middle thumb here is
            pinned at 40.
          </p>
          <div style={{ width: "320px" }}>
            <Slider range value={pinned} onChange={setPinned} min={0} max={100} step={5} label="Pinned" showValue disabledThumbs={[1]} tooltip />
            <div style={hint}>Values: {pinned.join(", ")}</div>
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Marks</h3>
          <p style={sectionDesc}>
            `marks` replaces the automatic dots with named ticks and renders a text label under each one.
          </p>
          <div style={{ width: "380px" }}>
            <Slider
              min={0}
              max={100}
              value={level}
              onChange={setLevel}
              label="Temperature"
              showValue
              formatValue={(v) => `${v}°C`}
              marks={{ 0: "0°", 25: "25°", 50: "50°", 75: "75°", 100: "100°" }}
            />
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Reversed</h3>
          <p style={sectionDesc}>
            `reverse` flips the visual direction. The value still increases from `min` to `max`; only the axis is
            mirrored.
          </p>
          <div style={{ width: "320px" }}>
            <Slider min={0} max={100} value={reversed} onChange={setReversed} reverse label="Right to left" showValue />
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Vertical</h3>
          <p style={sectionDesc}>
            `orientation="vertical"` with a pixel or CSS `length`. Marks move to the right side of the rail.
          </p>
          <div style={{ display: "flex", gap: "48px", alignItems: "flex-start", paddingTop: "4px" }}>
            <Slider
              orientation="vertical"
              length={200}
              min={0}
              max={100}
              value={vertical}
              onChange={setVertical}
              label="Height"
              showValue
              tooltip
              marks={{ 0: "0", 50: "50", 100: "100" }}
            />
            <Slider
              orientation="vertical"
              length={200}
              min={0}
              max={100}
              value={verticalRev}
              onChange={setVerticalRev}
              label="Reversed"
              showValue
              reverse
              tooltip
            />
            <Slider
              orientation="vertical"
              length={200}
              variant="thin"
              size="lg"
              min={0}
              max={100}
              value={temp}
              onChange={setTemp}
              label="Thin"
              showValue
              tooltip
            />
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Disabled</h3>
          <p style={sectionDesc}>
            Disabled sliders dim out, ignore pointer input, and drop out of the tab order.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", width: "320px" }}>
            <Slider min={0} max={100} value={42} onChange={() => {}} label="Default" showValue disabled />
            <Slider range min={0} max={100} value={[25, 75]} onChange={() => {}} label="Range" showValue disabled />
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
            <Slider min={0} max={30} value={seek} onChange={setSeek} label="Saturation" showValue variant="thin" />
          </div>
        </div>
      </section>
    </div>
  );
}
