import { GlowEdge, Text, Segmented } from "@breeze-design/react";
import { useState } from "react";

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

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        background: "var(--breeze-elevated)",
        borderRadius: "12px",
        padding: "32px 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "120px",
      }}
    >
      <Text variant="heading">{children}</Text>
    </div>
  );
}

export default function GlowEdgeDemo() {
  const [speed, setSpeed] = useState("normal");

  const speedMultiplier = speed === "slow" ? 2 : speed === "fast" ? 0.5 : 1;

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
        GlowEdge
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Animated gradient light beams along element edges. Each beam has
        its own color, width, thickness, duration, delay, and direction.
      </p>

      <Section
        title="Single beam"
        hint="One beam traveling along the top edge."
      >
        <GlowEdge
          radius={12}
          beams={[
            { edge: "top", from: "#6366f1", to: "#ec4899", width: 80, duration: 3000 * speedMultiplier },
          ]}
        >
          <Card>Single top beam</Card>
        </GlowEdge>
      </Section>

      <Section
        title="Four edges"
        hint="One beam per edge, each with a different color and duration."
      >
        <GlowEdge
          radius={12}
          beams={[
            { edge: "top",    from: "#6366f1", to: "#ec4899", width: 80, duration: 3000 * speedMultiplier },
            { edge: "right",  from: "#ec4899", to: "#f59e0b", width: 60, duration: 4000 * speedMultiplier, delay: 500 },
            { edge: "bottom", from: "#f59e0b", to: "#10b981", width: 80, duration: 3500 * speedMultiplier, delay: 1000 },
            { edge: "left",   from: "#10b981", to: "#6366f1", width: 60, duration: 4500 * speedMultiplier, delay: 1500 },
          ]}
        >
          <Card>Four-edge glow</Card>
        </GlowEdge>
      </Section>

      <Section
        title="Multiple beams per edge"
        hint="Two beams on the top edge with different colors and delays, staggered."
      >
        <GlowEdge
          radius={12}
          beams={[
            { edge: "top", from: "#6366f1", to: "#a855f7", width: 60, duration: 3000 * speedMultiplier, delay: 0 },
            { edge: "top", from: "#ec4899", to: "#f43f5e", width: 60, duration: 3000 * speedMultiplier, delay: 1500 },
            { edge: "bottom", from: "#06b6d4", to: "#3b82f6", width: 60, duration: 3000 * speedMultiplier, delay: 750, reverse: true },
            { edge: "bottom", from: "#8b5cf6", to: "#d946ef", width: 60, duration: 3000 * speedMultiplier, delay: 2250, reverse: true },
          ]}
        >
          <Card>Multi-beam</Card>
        </GlowEdge>
      </Section>

      <Section
        title="Thick beams"
        hint="thickness controls the beam's cross-axis size. Here 6px thick."
      >
        <GlowEdge
          radius={12}
          beams={[
            { edge: "top",    from: "#f59e0b", to: "#ef4444", width: 100, thickness: 6, duration: 2500 * speedMultiplier },
            { edge: "bottom", from: "#ef4444", to: "#f59e0b", width: 100, thickness: 6, duration: 2500 * speedMultiplier, reverse: true },
          ]}
        >
          <Card>Thick beams</Card>
        </GlowEdge>
      </Section>

      <Section
        title="Speed control"
        hint="Adjust the animation speed across all beams."
      >
        <div style={{ display: "flex", gap: "12px", alignItems: "center", marginBottom: "20px" }}>
          <Segmented
            value={speed}
            onChange={setSpeed}
            options={[
              { label: "Slow", value: "slow" },
              { label: "Normal", value: "normal" },
              { label: "Fast", value: "fast" },
            ]}
          />
        </div>
        <GlowEdge
          radius={12}
          beams={[
            { edge: "top",    from: "#6366f1", to: "#ec4899", width: 80, duration: 3000 * speedMultiplier },
            { edge: "right",  from: "#ec4899", to: "#f59e0b", width: 60, duration: 4000 * speedMultiplier },
            { edge: "bottom", from: "#f59e0b", to: "#10b981", width: 80, duration: 3500 * speedMultiplier, reverse: true },
            { edge: "left",   from: "#10b981", to: "#6366f1", width: 60, duration: 4500 * speedMultiplier, reverse: true },
          ]}
        >
          <Card>Speed: {speed}</Card>
        </GlowEdge>
      </Section>
    </div>
  );
}
