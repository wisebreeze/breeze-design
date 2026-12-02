import { useState } from "react";
import { Watermark, Card, Input, Slider, Segmented } from "@breeze-design/react";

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

const boxStyle: React.CSSProperties = {
  height: "260px",
  borderRadius: "8px",
  background: "var(--breeze-surface-2)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  color: "var(--breeze-text-2)",
  fontSize: "14px",
};

export default function WatermarkDemo() {
  const [text, setText] = useState("Breeze Design");
  const [rotate, setRotate] = useState(-22);
  const [gapX, setGapX] = useState(100);
  const [gapY, setGapY] = useState(100);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [zIndex, setZIndex] = useState(0);
  const [inherit, setInherit] = useState(false);
  const [fontSize, setFontSize] = useState(16);
  const [color, setColor] = useState("rgba(0,0,0,0.12)");

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Watermark</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Tiled, rotatable overlay for text or image. Adjust spacing, offset, z-index live.
        </p>
      </header>

      <Section title="Playground" hint="All knobs wired live.">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: "20px", alignItems: "start" }}>
          <Watermark
            content={text}
            rotate={rotate}
            gap={[gapX, gapY]}
            offset={[offsetX, offsetY]}
            zIndex={zIndex}
            inherit={inherit}
            fontSize={fontSize}
            fontColor={color}
          >
            <div style={boxStyle}>Content behind the watermark</div>
          </Watermark>

          <div style={{ display: "grid", gap: "14px" }}>
            <label style={{ display: "grid", gap: "4px", fontSize: "12px", color: "var(--breeze-text-2)" }}>
              Text
              <Input size="small" value={text} onChange={(e) => setText(e.target.value)} />
            </label>
            <label style={{ display: "grid", gap: "4px", fontSize: "12px", color: "var(--breeze-text-2)" }}>
              Color
              <Input size="small" value={color} onChange={(e) => setColor(e.target.value)} />
            </label>
            <label style={{ display: "grid", gap: "4px", fontSize: "12px", color: "var(--breeze-text-2)" }}>
              Font size: {fontSize}px
              <Slider min={8} max={32} value={fontSize} onChange={(v) => setFontSize(v as number)} />
            </label>
            <label style={{ display: "grid", gap: "4px", fontSize: "12px", color: "var(--breeze-text-2)" }}>
              Rotate: {rotate}°
              <Slider min={-90} max={90} value={rotate} onChange={(v) => setRotate(v as number)} />
            </label>
            <label style={{ display: "grid", gap: "4px", fontSize: "12px", color: "var(--breeze-text-2)" }}>
              Gap X: {gapX}px
              <Slider min={0} max={240} value={gapX} onChange={(v) => setGapX(v as number)} />
            </label>
            <label style={{ display: "grid", gap: "4px", fontSize: "12px", color: "var(--breeze-text-2)" }}>
              Gap Y: {gapY}px
              <Slider min={0} max={240} value={gapY} onChange={(v) => setGapY(v as number)} />
            </label>
            <label style={{ display: "grid", gap: "4px", fontSize: "12px", color: "var(--breeze-text-2)" }}>
              Offset X: {offsetX}px
              <Slider min={-120} max={120} value={offsetX} onChange={(v) => setOffsetX(v as number)} />
            </label>
            <label style={{ display: "grid", gap: "4px", fontSize: "12px", color: "var(--breeze-text-2)" }}>
              Offset Y: {offsetY}px
              <Slider min={-120} max={120} value={offsetY} onChange={(v) => setOffsetY(v as number)} />
            </label>
            <label style={{ display: "grid", gap: "4px", fontSize: "12px", color: "var(--breeze-text-2)" }}>
              z-index: {zIndex}
              <Slider min={-2} max={10} value={zIndex} onChange={(v) => setZIndex(v as number)} />
            </label>
            <label style={{ display: "grid", gap: "4px", fontSize: "12px", color: "var(--breeze-text-2)" }}>
              Layer
              <Segmented
                value={inherit ? "top" : "below"}
                onChange={(v) => setInherit(v === "top")}
                options={[
                  { label: "Below content", value: "below" },
                  { label: "Above content", value: "top" },
                ]}
              />
            </label>
          </div>
        </div>
      </Section>

      <Section title="Image watermark" hint="image prop with width/height/opacity.">
        <Watermark
          image="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'%3E%3Ccircle cx='40' cy='40' r='32' fill='none' stroke='%230a6cff' stroke-width='3' opacity='0.35'/%3E%3Cpath d='M24 44l12 12 20-28' fill='none' stroke='%230a6cff' stroke-width='4' stroke-linecap='round' stroke-linejoin='round' opacity='0.35'/%3E%3C/svg%3E"
          imageWidth={80}
          imageHeight={80}
          imageOpacity={0.5}
          rotate={0}
          gap={[40, 40]}
        >
          <div style={boxStyle}>Image tile</div>
        </Watermark>
      </Section>

      <Section title="Card with watermark" hint="Wraps any content; overlay is clipped to the wrapper.">
        <Watermark content="CONFIDENTIAL" rotate={-30} gap={[120, 80]} fontColor="rgba(208,40,40,0.18)" fontSize={20}>
          <Card bordered style={{ padding: "24px" }}>
            <h3 style={{ margin: "0 0 8px", fontSize: "16px", fontWeight: 600, color: "var(--breeze-text)" }}>Q4 Financial Summary</h3>
            <p style={{ margin: 0, fontSize: "14px", color: "var(--breeze-text-2)", lineHeight: 1.6 }}>
              Revenue grew 18% YoY, driven by enterprise renewals and the new
              launcher tier. Operating margin held at 24%. Full breakdown in
              the attached sheet.
            </p>
          </Card>
        </Watermark>
      </Section>
    </div>
  );
}
