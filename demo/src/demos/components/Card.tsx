import { Card, Text } from "@breeze-design/react";

export default function CardDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Card</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Surface container.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <div style={{ marginBottom: "16px" }}>
          <Card bordered>
            <Text variant="heading" style={{ display: "block", marginBottom: "8px" }}>Card Title</Text>
            <Text variant="body">This is the card body content.</Text>
          </Card>
        </div>
        <div style={{ marginBottom: "16px" }}>
          <Card bordered interactive onClick={() => alert("Card clicked!")}>
            <Text variant="heading" style={{ display: "block", marginBottom: "8px" }}>Interactive Card</Text>
            <Text variant="body">Click me — I have hover/active states.</Text>
          </Card>
        </div>
      </section>
    </div>
  );
}
