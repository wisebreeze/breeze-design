import { Carousel, Segmented } from "@breeze-design/react";
import { useState } from "react";

const palette = ["#0a6cff", "#2ea043", "#d29922", "#a374f0", "#e62d42"];

const slides = ["Alpha", "Beta", "Gamma", "Delta"].map((label, i) => (
  <div
    key={label}
    style={{
      width: "100%",
      height: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: `linear-gradient(135deg, ${palette[i % palette.length]}, ${palette[(i + 1) % palette.length]})`,
      color: "#fff",
      fontSize: "28px",
      fontWeight: 700,
    }}
  >
    {label}
  </div>
));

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

export default function CarouselDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Carousel</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Slides with autoplay, arrows, dots, fade, and progress.</p>
      </header>

      <Section title="Basic — bottom placement, autoplay" hint="Hover to pause. Arrows and dots sit at the bottom.">
        <Carousel>{slides}</Carousel>
      </Section>

      <Section title="Placement — top / left / right" hint="Dots and arrows move to the matching edge; vertical placements slide vertically.">
        <div style={{ display: "grid", gap: "16px", gridTemplateColumns: "1fr 1fr" }}>
          <Carousel placement="top" height={180}>{slides}</Carousel>
          <Carousel placement="left" height={180}>{slides}</Carousel>
          <Carousel placement="right" height={180}>{slides}</Carousel>
          <Carousel placement="bottom" height={180}>{slides}</Carousel>
        </div>
      </Section>

      <Section title="Fade effect" hint="Slides cross-fade with a subtle zoom; placement only moves dots/arrows.">
        <Carousel effect="fade" placement="bottom" fadeDuration={500} height={220}>{slides}</Carousel>
      </Section>

      <Section title="Progress bar" hint="The bar drains over the autoplay interval and pauses on hover, synced with the slide.">
        <Carousel progress autoplayInterval={2500} height={220}>{slides}</Carousel>
      </Section>

      <Section title="Speed via Segmented" hint="Pick an interval for the same progress carousel (controlled rotation speed).">
        <SpeedDemo />
      </Section>

      <Section title="No arrows" hint="arrows={false} hides the prev/next buttons; dots, autoplay and swipe still work.">
        <Carousel arrows={false} height={180}>{slides}</Carousel>
      </Section>

      <Section title="Minimal — no arrows or dots, manual only" hint="autoplayInterval={0} disables autoplay; keyboard arrows and swipe still work.">
        <Carousel autoplayInterval={0} arrows={false} dots={false} height={180}>{slides}</Carousel>
      </Section>
    </div>
  );
}

function SpeedDemo() {
  const [speed, setSpeed] = useState("3000");
  return (
    <>
      <div style={{ marginBottom: "16px" }}>
        <Segmented
          options={[
            { value: "1500", label: "1.5s" },
            { value: "3000", label: "3s" },
            { value: "5000", label: "5s" },
          ]}
          value={speed}
          onChange={setSpeed}
        />
      </div>
      <Carousel key={speed} progress autoplayInterval={Number(speed)} height={200}>{slides}</Carousel>
    </>
  );
}
