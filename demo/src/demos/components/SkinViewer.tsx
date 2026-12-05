import { useState } from "react";
import {
  SkinViewer,
  Segmented,
  Slider,
  Switch,
  type SkinModel,
  type SkinPose,
} from "@breeze-design/react";

const STEVE_SKIN = "https://assets.mojang.com/SkinTemplates/steve.png";
const ALEX_SKIN = "https://assets.mojang.com/SkinTemplates/alex.png";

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

const POSES: { label: string; value: SkinPose }[] = [
  { label: "None", value: "none" },
  { label: "Idle", value: "idle" },
  { label: "Walk", value: "walk" },
  { label: "Run", value: "run" },
  { label: "Wave", value: "wave" },
  { label: "Jump", value: "jump" },
  { label: "Sneak", value: "sneak" },
];

const MODELS: { label: string; value: SkinModel }[] = [
  { label: "Classic", value: "classic" },
  { label: "Slim", value: "slim" },
];

type Character = "steve" | "alex";

const CHARACTERS: { label: string; value: Character }[] = [
  { label: "Steve", value: "steve" },
  { label: "Alex", value: "alex" },
];

export default function SkinViewerDemo() {
  const [pose, setPose] = useState<SkinPose>("idle");
  const [character, setCharacter] = useState<Character>("steve");
  const [model, setModel] = useState<SkinModel>("classic");
  const [overlay, setOverlay] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [scale, setScale] = useState(8);

  const skinSrc = character === "alex" ? ALEX_SKIN : STEVE_SKIN;

  const selectCharacter = (value: Character) => {
    setCharacter(value);
    // Each classic template comes with its matching body model.
    setModel(value === "alex" ? "slim" : "classic");
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>SkinViewer</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Interactive character skin preview with body models, second-layer textures and pose playback.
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
          <h3 style={sectionTitle}>Preview</h3>
          <p style={sectionDesc}>
            Drag the model to orbit it and scroll to zoom. Auto-rotation is off by default — the view stays where
            you leave it. Steve and Alex are the original 64×64 templates; their second-layer region is empty, so
            the layer toggle only shows a difference on skins that actually have one.
          </p>
          <div style={{ display: "flex", gap: "24px", alignItems: "flex-start", flexWrap: "wrap" }}>
            <SkinViewer
              src={skinSrc}
              pose={pose}
              model={model}
              showOverlay={overlay}
              autoRotate={autoRotate}
              scale={scale}
              width={300}
              height={380}
            />
            <div style={{ display: "flex", flexDirection: "column", gap: "20px", minWidth: "260px" }}>
              <div>
                <div style={{ marginBottom: "8px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Character</div>
                <Segmented
                  value={character}
                  onChange={(v) => selectCharacter(v as Character)}
                  options={CHARACTERS}
                />
              </div>
              <div>
                <div style={{ marginBottom: "8px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Action</div>
                <Segmented value={pose} onChange={(v) => setPose(v as SkinPose)} options={POSES} />
              </div>
              <div>
                <div style={{ marginBottom: "8px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Body model</div>
                <Segmented value={model} onChange={(v) => setModel(v as SkinModel)} options={MODELS} />
              </div>
              <Switch checked={overlay} onChange={setOverlay} size="sm">
                Second layer
              </Switch>
              <Switch checked={autoRotate} onChange={setAutoRotate} size="sm">
                Auto rotate
              </Switch>
              <div style={{ maxWidth: "220px" }}>
                <Slider
                  min={3}
                  max={16}
                  step={0.5}
                  value={scale}
                  onChange={setScale}
                  label="Scale"
                  showValue
                  formatValue={(v) => `${v}×`}
                />
              </div>
            </div>
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Poses</h3>
          <p style={sectionDesc}>
            Each pose drives the arm and leg pivot angles. Stick to `idle` when the viewer is decorative.
          </p>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            {(["walk", "run", "wave", "jump", "sneak"] as SkinPose[]).map((p) => (
              <SkinViewer
                key={p}
                src={skinSrc}
                pose={p}
                model={model}
                showOverlay={overlay}
                scale={4.5}
                width={140}
                height={180}
                interactive={false}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
