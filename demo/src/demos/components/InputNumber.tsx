import { useState } from "react";
import { InputNumber } from "@breeze-design/react";
import type { InputNumberProps } from "@breeze-design/react";

export default function InputNumberDemo() {
  const [basic, setBasic] = useState<number | null>(3);
  const [bounded, setBounded] = useState<number | null>(50);
  const [decimal, setDecimal] = useState<number | null>(1.5);
  const [currency, setCurrency] = useState<number | null>(1000);
  const [percent, setPercent] = useState<number | null>(75);
  const [wheel, setWheel] = useState<number | null>(10);

  const onChange: InputNumberProps["onChange"] = (v) => console.log("change", v);
  const onStep: InputNumberProps["onStep"] = (v, info) => console.log("step", v, info);

  const currencyFormatter: InputNumberProps["formatter"] = (value) => {
    if (value === null) return "";
    const [start, end] = `${value}`.split(".");
    const grouped = `${start}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return `$ ${end ? `${grouped}.${end}` : `${grouped}`}`;
  };
  const currencyParser: InputNumberProps["parser"] = (s) =>
    Number(s.replace(/\$\s?|(,*)/g, ""));

  const percentFormatter: InputNumberProps["formatter"] = (value) =>
    value === null ? "" : `${value}%`;
  const percentParser: InputNumberProps["parser"] = (s) =>
    Number(s.replace("%", ""));

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>InputNumber</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Numeric input with step controls.</p>
      </header>

      <section style={{ display: "flex", flexDirection: "column", gap: "32px", background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Basic</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
            Use the step buttons or ArrowUp/ArrowDown keys. Hold Shift to step ×10.
          </p>
          <InputNumber value={basic} onChange={setBasic} onStep={onStep} style={{ width: "160px" }} />
          <div style={{ marginTop: "8px", fontSize: "12px", color: "var(--breeze-text-3)" }}>Value: {basic ?? "(empty)"}</div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Dial controls</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
            Opt in with `dial` to put minus on the left and plus on the right of the value.
          </p>
          <InputNumber value={basic} onChange={setBasic} dial style={{ width: "160px" }} />
          <div style={{ marginTop: "8px", fontSize: "12px", color: "var(--breeze-text-3)" }}>Value: {basic ?? "(empty)"}</div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Bounded (0–100, step 5)</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
            Values are clamped to [min, max] on blur or Enter. The step buttons disable at the boundaries.
          </p>
          <InputNumber value={bounded} onChange={setBounded} min={0} max={100} step={5} style={{ width: "160px" }} />
          <div style={{ marginTop: "8px", fontSize: "12px", color: "var(--breeze-text-3)" }}>Value: {bounded ?? "(empty)"}</div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Decimal (step 0.1, precision 1)</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
            Precision is inferred from the step; pass an explicit `precision` to override.
          </p>
          <InputNumber value={decimal} onChange={setDecimal} step={0.1} precision={1} style={{ width: "160px" }} />
          <div style={{ marginTop: "8px", fontSize: "12px", color: "var(--breeze-text-3)" }}>Value: {decimal ?? "(empty)"}</div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Formatter — currency</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
            `formatter` renders the value with a prefix and thousands separators; `parser` strips them on commit.
          </p>
          <InputNumber
            value={currency}
            onChange={setCurrency}
            defaultValue={1000}
            formatter={currencyFormatter}
            parser={currencyParser}
            style={{ width: "200px" }}
          />
          <div style={{ marginTop: "8px", fontSize: "12px", color: "var(--breeze-text-3)" }}>Value: {currency ?? "(empty)"}</div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Formatter — percent</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
            A suffix-style formatter with min/max bounds.
          </p>
          <InputNumber
            value={percent}
            onChange={setPercent}
            min={0}
            max={100}
            formatter={percentFormatter}
            parser={percentParser}
            style={{ width: "160px" }}
          />
          <div style={{ marginTop: "8px", fontSize: "12px", color: "var(--breeze-text-3)" }}>Value: {percent ?? "(empty)"}</div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Change on wheel</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
            Hover and scroll to step the value. Enable with `changeOnWheel`.
          </p>
          <InputNumber value={wheel} onChange={setWheel} changeOnWheel min={0} style={{ width: "160px" }} />
          <div style={{ marginTop: "8px", fontSize: "12px", color: "var(--breeze-text-3)" }}>Value: {wheel ?? "(empty)"}</div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>No controls & disabled</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
            Hide the step buttons with `controls=&#123;false&#125;`, or disable the whole field.
          </p>
          <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
            <InputNumber defaultValue={42} controls={false} onChange={onChange} style={{ width: "160px" }} />
            <InputNumber defaultValue={42} disabled style={{ width: "160px" }} />
            <InputNumber defaultValue={42} readOnly style={{ width: "160px" }} />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Sizes & appearances</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
            All Breeze Input props pass through.
          </p>
          <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" }}>
            <InputNumber defaultValue={10} size="small" style={{ width: "120px" }} />
            <InputNumber defaultValue={10} size="medium" style={{ width: "140px" }} />
            <InputNumber defaultValue={10} size="large" style={{ width: "160px" }} />
            <InputNumber defaultValue={10} appearance="outline" style={{ width: "140px" }} />
            <InputNumber defaultValue={10} appearance="underline" style={{ width: "140px" }} />
          </div>
        </div>
      </section>
    </div>
  );
}
