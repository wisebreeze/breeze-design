import { Input } from "@breeze-design/react";
import { SearchRegular, MailRegular } from "@fluentui/react-icons";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: "20px" }}>
      <label style={{ display: "block", marginBottom: "6px", fontSize: "13px", color: "var(--breeze-text-2)" }}>{label}</label>
      {children}
    </div>
  );
}

export default function InputDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Input</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Text input with icons and states.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <Row label="Basic"><Input placeholder="Type something..." style={{ width: "300px" }} /></Row>
        <Row label="With leading icon"><Input contentBefore={<SearchRegular fontSize={16} />} placeholder="Search..." style={{ width: "300px" }} /></Row>
        <Row label="With trailing icon"><Input contentAfter={<MailRegular fontSize={16} />} placeholder="Email" style={{ width: "300px" }} /></Row>
        <Row label="Disabled"><Input disabled defaultValue="Can't edit" style={{ width: "300px" }} /></Row>
      </section>
    </div>
  );
}
