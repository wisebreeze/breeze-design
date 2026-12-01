/**
 * Inputs demo — Input, AutoComplete, Cascader.
 */
import { useState } from "react";
import { Input, AutoComplete, Cascader } from "@breeze-design/react";
import type { AutoCompleteOption, CascaderOption } from "@breeze-design/react";
import { SearchRegular, MailRegular } from "@fluentui/react-icons";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: "20px" }}>
      <label style={{ display: "block", marginBottom: "6px", fontSize: "13px", color: "var(--breeze-text-2)" }}>{label}</label>
      {children}
    </div>
  );
}

const autoOptions: AutoCompleteOption[] = [
  { key: "apple", value: "apple", label: "Apple" },
  { key: "banana", value: "banana", label: "Banana" },
  { key: "cherry", value: "cherry", label: "Cherry" },
  { key: "durian", value: "durian", label: "Durian" },
  { key: "elderberry", value: "elderberry", label: "Elderberry" },
];

const cascaderOptions: CascaderOption[] = [
  {
    value: "zhejiang",
    label: "Zhejiang",
    children: [
      { value: "hangzhou", label: "Hangzhou" },
      { value: "ningbo", label: "Ningbo" },
    ],
  },
  {
    value: "jiangsu",
    label: "Jiangsu",
    children: [
      { value: "nanjing", label: "Nanjing" },
      { value: "suzhou", label: "Suzhou" },
    ],
  },
];

export default function Inputs() {
  const [autoVal, setAutoVal] = useState("");
  const [cascaderVal, setCascaderVal] = useState<string[]>([]);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>
          Inputs
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Input, AutoComplete, Cascader.
        </p>
      </header>

      <section style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
      }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Input</h2>
        <Row label="Basic">
          <Input placeholder="Type something..." style={{ width: "300px" }} />
        </Row>
        <Row label="With leading icon">
          <Input contentBefore={<SearchRegular fontSize={16} />} placeholder="Search..." style={{ width: "300px" }} />
        </Row>
        <Row label="With trailing icon">
          <Input contentAfter={<MailRegular fontSize={16} />} placeholder="Email" style={{ width: "300px" }} />
        </Row>
        <Row label="Disabled">
          <Input disabled defaultValue="Can't edit" style={{ width: "300px" }} />
        </Row>
      </section>

      <section style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
        marginTop: "24px",
      }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>AutoComplete</h2>
        <Row label="Fruit picker">
          <AutoComplete
            options={autoOptions}
            value={autoVal}
            onChange={setAutoVal}
            placeholder="Type a fruit..."
            style={{ width: "300px" }}
          />
        </Row>
      </section>

      <section style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
        marginTop: "24px",
      }}>
        <h2 style={{ margin: "0 0 20px", fontSize: "16px", fontWeight: 600 }}>Cascader</h2>
        <Row label="Region selector">
          <div style={{ width: "300px" }}>
            <Cascader
              options={cascaderOptions}
              value={cascaderVal}
              onChange={(v) => setCascaderVal(v)}
              placeholder="Select region"
              clearable
            />
          </div>
        </Row>
      </section>
    </div>
  );
}
