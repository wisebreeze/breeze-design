import { useMemo, useState } from "react";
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

/**
 * A small built-in sample texture — drawn procedurally so the demo needs no
 * external image assets or network requests.
 */
function makeSampleSkin(): string {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  const fill = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  const skin = "#c68c63";
  const skinSide = "#a97250";
  const hair = "#3b2820";
  const shirt = "#16a0a8";
  const sleeve = "#12848c";
  const pants = "#4b3f8f";
  const boot = "#36353c";

  // Head
  fill(8, 0, 8, 8, hair);
  fill(16, 0, 8, 8, hair);
  fill(0, 8, 8, 8, skinSide);
  fill(8, 8, 8, 8, skin);
  fill(16, 8, 8, 8, skinSide);
  fill(24, 8, 8, 8, hair);
  fill(8, 8, 8, 2, hair); // fringe
  fill(10, 11, 2, 1, hair);
  fill(13, 11, 2, 1, hair);
  fill(10, 12, 2, 1, "#3f6ea8");
  fill(13, 12, 2, 1, "#3f6ea8");
  fill(11, 15, 3, 1, "#8a5a4a");

  // Body
  fill(20, 16, 8, 4, shirt);
  fill(28, 16, 8, 4, pants);
  fill(16, 20, 4, 8, sleeve);
  fill(20, 20, 8, 8, shirt);
  fill(28, 20, 4, 8, sleeve);
  fill(32, 20, 8, 8, shirt);

  // Arms
  fill(44, 16, 4, 4, sleeve);
  fill(48, 16, 4, 4, sleeve);
  fill(40, 20, 4, 8, skinSide);
  fill(44, 20, 4, 8, skin);
  fill(44, 24, 4, 4, sleeve);
  fill(48, 20, 4, 8, skinSide);
  fill(52, 20, 4, 8, shirt);
  fill(36, 16, 4, 4, sleeve);
  fill(40, 16, 4, 4, sleeve);
  fill(32, 20, 4, 8, skinSide);
  fill(36, 20, 4, 8, skin);
  fill(36, 24, 4, 4, sleeve);
  fill(40, 20, 4, 8, skinSide);
  fill(44, 20, 4, 8, shirt);

  // Legs
  fill(4, 16, 4, 4, pants);
  fill(8, 16, 4, 4, boot);
  fill(0, 20, 4, 8, pants);
  fill(4, 20, 4, 8, pants);
  fill(8, 20, 4, 8, pants);
  fill(12, 20, 4, 8, pants);
  fill(20, 16, 4, 4, pants);
  fill(24, 16, 4, 4, boot);
  fill(16, 20, 4, 8, pants);
  fill(20, 20, 4, 8, pants);
  fill(24, 20, 4, 8, pants);
  fill(28, 20, 4, 8, pants);

  // Second layer: a cap, an open jacket and cuffs. Transparent pixels
  // elsewhere leave the base layer visible.
  fill(40, 0, 8, 8, "#2d4f88");
  fill(32, 8, 8, 3, "#2d4f88");
  fill(40, 8, 8, 3, "#2d4f88");
  fill(48, 8, 8, 3, "#2d4f88");
  fill(56, 8, 8, 3, "#2d4f88");
  const jacket = "#1f7a55";
  fill(20, 36, 8, 2, jacket);
  fill(20, 42, 8, 2, jacket);
  fill(20, 38, 2, 4, jacket);
  fill(26, 38, 2, 4, jacket);
  fill(32, 36, 8, 8, jacket);
  fill(44, 40, 4, 4, jacket);
  fill(36, 40, 4, 4, jacket);
  fill(4, 40, 4, 4, boot);
  fill(20, 40, 4, 4, boot);

  return canvas.toDataURL();
}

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

type Character = "steve" | "alex" | "sample";

const CHARACTERS: { label: string; value: Character }[] = [
  { label: "Steve", value: "steve" },
  { label: "Alex", value: "alex" },
  { label: "Sample", value: "sample" },
];

export default function SkinViewerDemo() {
  const [pose, setPose] = useState<SkinPose>("idle");
  const [character, setCharacter] = useState<Character>("steve");
  const [model, setModel] = useState<SkinModel>("classic");
  const [overlay, setOverlay] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [scale, setScale] = useState(8);
  const sampleSkin = useMemo(() => makeSampleSkin(), []);

  const skinSrc =
    character === "steve"
      ? STEVE_SKIN
      : character === "alex"
        ? ALEX_SKIN
        : sampleSkin;

  const selectCharacter = (value: Character) => {
    setCharacter(value);
    // The classic templates come with their matching body model.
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
            you leave it. Steve and Alex are the original 64×64 templates, so their second-layer region is empty;
            pick Sample to see that layer in action.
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

        <div>
          <h3 style={sectionTitle}>Without the second layer</h3>
          <p style={sectionDesc}>
            `showOverlay={false}` hides hats, jacket shells and cuffs, leaving only the base texture. This section
            uses the generated sample skin, since the classic templates have no second layer.
          </p>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <SkinViewer src={sampleSkin} model="classic" showOverlay={false} pose="idle" scale={5} width={180} height={230} interactive={false} />
            <SkinViewer src={sampleSkin} model="slim" showOverlay={false} pose="wave" scale={5} width={180} height={230} interactive={false} />
          </div>
        </div>
      </section>
    </div>
  );
}
