import { RatingDisplay } from "@breeze-design/react";

export default function RatingDisplayDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>RatingDisplay</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Read-only star rating with an optional numeric value. No interaction.
        </p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600 }}>Basic</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <RatingDisplay value={5} />
          <RatingDisplay value={4.5} />
          <RatingDisplay value={3} />
          <RatingDisplay value={0} />
        </div>
      </section>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600 }}>Hide value</h2>
        <RatingDisplay value={4.5} showValue={false} />
      </section>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600 }}>Custom value text</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <RatingDisplay value={4.5} valueText="4.5 / 5" />
          <RatingDisplay value={4.2} valueText="4.2 (1,280 reviews)" />
        </div>
      </section>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600 }}>Sizes</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <RatingDisplay value={4} size="small" />
          <RatingDisplay value={4} size="medium" />
          <RatingDisplay value={4} size="large" />
        </div>
      </section>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600 }}>10-star scale</h2>
        <RatingDisplay value={8.5} count={10} />
      </section>
    </div>
  );
}
