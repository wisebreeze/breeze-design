import { useState } from "react";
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
  const [v1, setV1] = useState("");
  const [v2, setV2] = useState("");
  const [v3, setV3] = useState("");
  const [v4, setV4] = useState("");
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
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginTop: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600, color: "var(--breeze-text)" }}>Character counter</h2>
        <Row label="Below (default)">
          <Input
            value={v1}
            onChange={setV1}
            placeholder="Type..."
            maxLength={20}
            showCount
            style={{ width: "300px" }}
          />
        </Row>
        <Row label="Bottom-right overlay (single-line)">
          <Input
            value={v2}
            onChange={setV2}
            placeholder="Type..."
            maxLength={20}
            showCount
            countPlacement="bottom-right"
            style={{ width: "300px" }}
          />
        </Row>
        <Row label="Bottom-right overlay (multiline)">
          <Input
            multiline
            rows={4}
            defaultValue=""
            placeholder="Type a message..."
            maxLength={120}
            showCount
            countPlacement="bottom-right"
            style={{ width: "400px" }}
          />
        </Row>
        <Row label="Emoji-safe (code points)">
          <Input
            value={v3}
            onChange={setV3}
            placeholder="Type emoji…"
            maxLength={10}
            showCount
            style={{ width: "300px" }}
          />
        </Row>
        <Row label="Grapheme clusters">
          <Input
            value={v4}
            onChange={setV4}
            placeholder="Skin tones / families count once"
            maxLength={10}
            showCount
            countBy={(v) => (globalThis.Intl?.Segmenter
              ? Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(v)).length
              : Array.from(v).length)}
            style={{ width: "300px" }}
          />
        </Row>
      </section>
    </div>
  );
}
