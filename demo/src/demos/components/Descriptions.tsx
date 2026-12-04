import { Descriptions, Card, Tag } from "@breeze-design/react";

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

export default function DescriptionsDemo() {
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
        Descriptions
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        A term / definition list — like a glossary or a detail panel. Pairs a
        label column with a value column, supports borders, multi-column
        layout, and custom styling.
      </p>

      <Section title="Basic" hint="Default: single column, no border, colon after label.">
        <Descriptions title="Server info">
          <Descriptions.Item label="IP">192.168.1.100</Descriptions.Item>
          <Descriptions.Item label="Port">25565</Descriptions.Item>
          <Descriptions.Item label="Version">1.20.4 (Fabric)</Descriptions.Item>
          <Descriptions.Item label="Status">
            <Tag>Online</Tag>
          </Descriptions.Item>
        </Descriptions>
      </Section>

      <Section title="Bordered" hint="bordered adds a table-style border around and between cells.">
        <Card bordered style={{ padding: "20px" }}>
          <Descriptions title="User profile" bordered column={2}>
            <Descriptions.Item label="Username">steve</Descriptions.Item>
            <Descriptions.Item label="UUID">069a79f4-44e9-4726-a5be-fca90e38aaf5</Descriptions.Item>
            <Descriptions.Item label="Email">steve@example.com</Descriptions.Item>
            <Descriptions.Item label="Joined">2024-03-15</Descriptions.Item>
            <Descriptions.Item label="Role">Admin</Descriptions.Item>
            <Descriptions.Item label="MFA">Enabled</Descriptions.Item>
          </Descriptions>
        </Card>
      </Section>

      <Section title="Multi-column" hint="column controls how many label/value pairs fit per row.">
        <Descriptions bordered column={3} labelAlign="right" labelWidth={100}>
          <Descriptions.Item label="CPU">Intel i7-12700K</Descriptions.Item>
          <Descriptions.Item label="GPU">RTX 4070</Descriptions.Item>
          <Descriptions.Item label="RAM">32 GB DDR5</Descriptions.Item>
          <Descriptions.Item label="Storage">2 TB NVMe</Descriptions.Item>
          <Descriptions.Item label="OS">Windows 11</Descriptions.Item>
          <Descriptions.Item label="Java">OpenJDK 21</Descriptions.Item>
        </Descriptions>
      </Section>

      <Section title="Span" hint="An item with span fills the remaining columns in its row.">
        <Descriptions bordered column={3}>
          <Descriptions.Item label="Name">Breeze Design</Descriptions.Item>
          <Descriptions.Item label="Version">0.0.3</Descriptions.Item>
          <Descriptions.Item label="License">MIT</Descriptions.Item>
          <Descriptions.Item label="Description" span={3}>
            A modern React UI library built on design tokens. Token-driven
            theming with light/dark/system modes and accent-color ramp
            generation, powered by Griffel CSS-in-JS.
          </Descriptions.Item>
        </Descriptions>
      </Section>

      <Section title="No colon, custom label style" hint="Set colon={false} and pass labelStyle for custom colours.">
        <Descriptions
          colon={false}
          labelWidth={80}
          labelStyle={{ color: "var(--breeze-text-3)", fontWeight: 400 }}
        >
          <Descriptions.Item label="Total">¥ 2,845.00</Descriptions.Item>
          <Descriptions.Item label="Discount">−¥ 200.00</Descriptions.Item>
          <Descriptions.Item label="Paid">¥ 2,645.00</Descriptions.Item>
        </Descriptions>
      </Section>
    </div>
  );
}
