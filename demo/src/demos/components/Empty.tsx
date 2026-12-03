import { Empty, Card, Button } from "@breeze-design/react";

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

export default function EmptyDemo() {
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
        Empty
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Lightweight placeholder for empty / no-data states. An icon, a title,
        a description, and an optional action button.
      </p>

      <Section title="Basic" hint="The default empty state with an icon, title, and description.">
        <Card bordered>
          <Empty title="No messages" description="When you receive messages, they will appear here." />
        </Card>
      </Section>

      <Section title="With action" hint="Add an action button to let users create or refresh.">
        <Card bordered>
          <Empty
            title="No projects yet"
            description="Create your first project to get started."
            actionText="New project"
            actionPrimary
            onAction={() => alert("Create!")}
          />
        </Card>
      </Section>

      <Section title="Sizes" hint="sm / md (default) / lg — adjust the icon and spacing to fit the container.">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
          <Card bordered>
            <Empty size="sm" title="No data" />
          </Card>
          <Card bordered>
            <Empty size="md" title="No data" />
          </Card>
          <Card bordered>
            <Empty size="lg" title="No data" />
          </Card>
        </div>
      </Section>

      <Section title="Custom icon" hint="Pass any node as the icon — an emoji, an SVG, an image.">
        <Card bordered>
          <Empty
            icon={<span style={{ fontSize: "56px", lineHeight: 1 }}>📭</span>}
            title="Inbox zero"
            description="You've handled everything. Nice work!"
          />
        </Card>
      </Section>

      <Section title="Custom action" hint="Use the action slot for a fully custom button row.">
        <Card bordered>
          <Empty
            title="Search returned no results"
            description="Try adjusting your filters or search terms."
            action={
              <div style={{ display: "flex", gap: "8px" }}>
                <Button size="small" variant="default">Clear filters</Button>
                <Button size="small" variant="primary">Search again</Button>
              </div>
            }
          />
        </Card>
      </Section>
    </div>
  );
}
