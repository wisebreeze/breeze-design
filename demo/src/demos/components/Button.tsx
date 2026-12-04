import { Button, ButtonGroup } from "@breeze-design/react";
import { AddRegular, SearchRegular, DeleteRegular, ArrowDownloadRegular } from "@fluentui/react-icons";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
      <span style={{ width: "100px", fontSize: "13px", color: "var(--breeze-text-2)" }}>{label}</span>
      {children}
    </div>
  );
}

export default function ButtonDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Button</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Variants, sizes, icons, and states.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Variants</h2>
        <Row label="default"><Button>Default</Button></Row>
        <Row label="primary"><Button variant="primary">Primary</Button></Row>
        <Row label="dashed"><Button variant="dashed">Dashed</Button></Row>
        <Row label="text"><Button variant="text">Text</Button></Row>
        <Row label="link"><Button variant="link">Link</Button></Row>
      </section>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginTop: "24px" }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Sizes</h2>
        <Row label="sm"><Button size="sm">Small</Button></Row>
        <Row label="md"><Button size="md">Medium</Button></Row>
        <Row label="lg"><Button size="lg">Large</Button></Row>
      </section>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginTop: "24px" }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>With icons</h2>
        <Row label="leading"><Button icon={<AddRegular />}>Add</Button></Row>
        <Row label="trailing"><Button icon={<SearchRegular />} iconPosition="end">Search</Button></Row>
        <Row label="icon only"><Button icon={<DeleteRegular />} aria-label="Delete" /></Row>
        <Row label="primary + icon"><Button variant="primary" icon={<ArrowDownloadRegular />}>Download</Button></Row>
      </section>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginTop: "24px" }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>States</h2>
        <Row label="disabled"><Button disabled>Disabled</Button></Row>
        <Row label="loading"><Button loading>Loading</Button></Row>
      </section>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginTop: "24px" }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>ButtonGroup</h2>
        <Row label="horizontal">
          <ButtonGroup>
            <Button>One</Button>
            <Button>Two</Button>
            <Button>Three</Button>
          </ButtonGroup>
        </Row>
        <Row label="primary">
          <ButtonGroup variant="primary" size="sm">
            <Button>Save</Button>
            <Button>Cancel</Button>
          </ButtonGroup>
        </Row>
        <Row label="vertical">
          <ButtonGroup vertical>
            <Button>Top</Button>
            <Button>Middle</Button>
            <Button>Bottom</Button>
          </ButtonGroup>
        </Row>
      </section>
    </div>
  );
}
