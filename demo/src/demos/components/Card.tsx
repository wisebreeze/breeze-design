import { Card, Text, Button, Tag, AddRegular, StarFilled } from "@breeze-design/react";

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

export default function CardDemo() {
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
        Card
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Surface container with an optional header bar. The header's left side
        holds an icon + title; the right side holds extra actions or status.
        Without a header the card is a plain surface.
      </p>

      <Section
        title="Plain card"
        hint="No header — just a bordered surface with body content. Backwards compatible."
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <Card bordered>
            <Text variant="heading" style={{ display: "block", marginBottom: "8px" }}>
              Card Title
            </Text>
            <Text variant="body">This is the card body content.</Text>
          </Card>
          <Card bordered interactive onClick={() => alert("Card clicked!")}>
            <Text variant="heading" style={{ display: "block", marginBottom: "8px" }}>
              Interactive Card
            </Text>
            <Text variant="body">Click me — I have hover/active states.</Text>
          </Card>
        </div>
      </Section>

      <Section
        title="Header with title only"
        hint="Set the title prop to render a header bar above the body."
      >
        <Card bordered title="General Settings">
          <Text variant="body">
            Configure your account preferences, appearance, and language.
          </Text>
        </Card>
      </Section>

      <Section
        title="Header with icon + title + extra"
        hint="titleIcon sits left of the title; extra sits on the right — ideal for actions or status tags."
      >
        <Card
          bordered
          title="Mods"
          titleIcon={<AddRegular fontSize={16} />}
          extra={
            <>
              <Tag size="sm" variant="brand">12 active</Tag>
              <Button size="sm" variant="text">Manage</Button>
            </>
          }
        >
          <Text variant="body">
            Your installed modifications are listed below. Use the header
            actions to add or manage them.
          </Text>
        </Card>
      </Section>

      <Section
        title="Header with extra only"
        hint="A header renders whenever any of title / titleIcon / extra is set — even without a title."
      >
        <Card
          bordered
          titleIcon={<StarFilled fontSize={16} />}
          extra={<Button size="sm" variant="text">Refresh</Button>}
        >
          <Text variant="body">
            This card has no title text, but the icon and action still render
            a header bar.
          </Text>
        </Card>
      </Section>
    </div>
  );
}
