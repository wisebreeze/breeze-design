import { useState } from "react";
import { ColorPicker, createColorValue, type BreezeColorValue, type BreezeSolidValue } from "@breeze-design/react";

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

export default function ColorPickerDemo() {
  const [solid, setSolid] = useState<BreezeColorValue>({ type: "solid", color: { h: 210, s: 0.7, v: 0.9, a: 1 } });
  const [noAlpha, setNoAlpha] = useState<BreezeColorValue>({ type: "solid", color: { h: 145, s: 0.6, v: 0.8, a: 1 } });
  const [gradient, setGradient] = useState<BreezeColorValue>({
    type: "gradient",
    angle: 90,
    stops: [
      { color: { h: 220, s: 0.8, v: 1, a: 1 }, position: 0 },
      { color: { h: 280, s: 0.8, v: 1, a: 1 }, position: 100 },
    ],
  });

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>ColorPicker</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Solid or gradient, with alpha, HEX/HSB/RGB input, presets, and disabled colors.
        </p>
      </header>

      <Section title="Solid with alpha" hint="Full picker: SV plane, hue, alpha, format switch, presets.">
        <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap" }}>
          <ColorPicker value={solid} onChange={setSolid} allowClear showAlpha />
          <div style={{ display: "grid", gap: "4px", fontSize: "12px", color: "var(--breeze-text-2)" }}>
            <span>CSS: <code>{createColorValue(solid).toCss()}</code></span>
            {solid.type === "solid" && (
              <>
                <span>HEX: <code>{(createColorValue(solid) as BreezeSolidValue).toHex()}</code></span>
                <span>RGB: <code>{(createColorValue(solid) as BreezeSolidValue).toRgbString()}</code></span>
              </>
            )}
          </div>
        </div>
      </Section>

      <Section title="No alpha" hint="showAlpha=false hides the opacity bar.">
        <ColorPicker value={noAlpha} onChange={setNoAlpha} showAlpha={false} />
      </Section>

      <Section title="Gradient" hint="Toggle Solid/Gradient. Click the bar to add stops; drag handles to move.">
        <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap" }}>
          <ColorPicker value={gradient} onChange={setGradient} showGradient />
          <div style={{ display: "grid", gap: "4px", fontSize: "12px", color: "var(--breeze-text-2)" }}>
            <span>CSS: <code>{createColorValue(gradient).toCss()}</code></span>
            <div style={{
              width: "120px",
              height: "24px",
              borderRadius: "4px",
              border: "1px solid var(--breeze-stroke)",
              background: createColorValue(gradient).toCss(),
            }} />
          </div>
        </div>
      </Section>

      <Section title="Disabled" hint="The entire picker is disabled — no interaction, no panel.">
        <ColorPicker value={solid} onChange={setSolid} disabled />
      </Section>

      <Section title="Sizes & appearances">
        <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" }}>
          <ColorPicker value={solid} onChange={setSolid} size="small" style={{ width: "140px" }} />
          <ColorPicker value={solid} onChange={setSolid} size="medium" style={{ width: "180px" }} />
          <ColorPicker value={solid} onChange={setSolid} size="large" style={{ width: "220px" }} />
          <ColorPicker value={solid} onChange={setSolid} appearance="outline" style={{ width: "180px" }} />
          <ColorPicker value={solid} onChange={setSolid} appearance="underline" style={{ width: "180px" }} />
        </div>
      </Section>
    </div>
  );
}
