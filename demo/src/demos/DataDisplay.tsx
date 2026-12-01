/**
 * Data display demo — Badge, Card, Text, Divider, Breadcrumb, Pagination, Steps.
 */
import {
  Badge,
  Card,
  Text,
  Divider,
  Breadcrumb,
  Pagination,
  Steps,
} from "@breeze-design/react";
import type { BreadcrumbItem, StepItem } from "@breeze-design/react";
import { useState } from "react";

const breadcrumbItems: BreadcrumbItem[] = [
  { key: "home", label: "Home" },
  { key: "settings", label: "Settings" },
  { key: "account", label: "Account" },
];

const stepItems: StepItem[] = [
  { key: "1", title: "Download" },
  { key: "2", title: "Install" },
  { key: "3", title: "Configure" },
  { key: "4", title: "Finish" },
];

export default function DataDisplay() {
  const [page, setPage] = useState(1);
  const [currentStep, setCurrentStep] = useState(1);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>
          Data Display
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Badge, Card, Text, Divider, Breadcrumb, Pagination, Steps.
        </p>
      </header>

      <section style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
        marginBottom: "24px",
      }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Badge</h2>
        <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
          <Badge variant="neutral">Default</Badge>
          <Badge variant="brand">Brand</Badge>
          <Badge variant="success">Success</Badge>
          <Badge variant="danger">Danger</Badge>
          <Badge variant="warning">Warning</Badge>
        </div>
      </section>

      <section style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
        marginBottom: "24px",
      }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Card & Text</h2>
        <div style={{ marginBottom: "16px" }}>
          <Card bordered>
            <Text variant="heading" style={{ display: "block", marginBottom: "8px" }}>Card Title</Text>
            <Text variant="body">This is the card body content. It demonstrates the Card and Text components working together.</Text>
          </Card>
        </div>
      </section>

      <section style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
        marginBottom: "24px",
      }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Divider</h2>
        <div>Content above</div>
        <Divider />
        <div>Content below</div>
      </section>

      <section style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
        marginBottom: "24px",
      }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Breadcrumb</h2>
        <Breadcrumb items={breadcrumbItems} />
      </section>

      <section style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
        marginBottom: "24px",
      }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Pagination</h2>
        <Pagination page={page} total={10} onChange={setPage} />
      </section>

      <section style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
      }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Steps</h2>
        <Steps items={stepItems} current={currentStep} onChange={setCurrentStep} />
      </section>
    </div>
  );
}
