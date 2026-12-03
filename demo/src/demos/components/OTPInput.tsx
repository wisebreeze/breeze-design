import { useState, useRef } from "react";
import { OTPInput, Button, type OTPInputRef } from "@breeze-design/react";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: "20px" }}>
      <label style={{ display: "block", marginBottom: "6px", fontSize: "13px", color: "var(--breeze-text-2)" }}>{label}</label>
      {children}
    </div>
  );
}

export default function OTPInputDemo() {
  const [v1, setV1] = useState("");
  const [v2, setV2] = useState("");
  const [v3, setV3] = useState("");
  const [v4, setV4] = useState("");
  const ref = useRef<OTPInputRef>(null);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>OTPInput</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>One-time password / verification code input.</p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <Row label="Basic (6 digits)">
          <OTPInput value={v1} onChange={setV1} autoFocus />
        </Row>
        <Row label="Masked (4 digits)">
          <OTPInput length={4} mask value={v2} onChange={setV2} />
        </Row>
        <Row label="Alphanumeric (uppercase, 6 chars)">
          <OTPInput type="alphanumeric" length={6} value={v3} onChange={setV3} />
        </Row>
        <Row label="Status: error">
          <OTPInput status="error" defaultValue="12345" />
        </Row>
        <Row label="Status: success">
          <OTPInput status="success" defaultValue="987654" />
        </Row>
        <Row label="Disabled">
          <OTPInput disabled defaultValue="123456" />
        </Row>
        <Row label="Large size">
          <OTPInput size="large" value={v4} onChange={setV4} />
        </Row>
        <Row label="With ref control">
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <OTPInput ref={ref} />
            <Button size="sm" onClick={() => ref.current?.focus()}>Focus</Button>
            <Button size="sm" onClick={() => ref.current?.clear()}>Clear</Button>
          </div>
        </Row>
      </section>
    </div>
  );
}
