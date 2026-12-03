import { useState } from "react";
import { CheckmarkRegular, DismissRegular, MoreHorizontalRegular, Rate } from "@breeze-design/react";
import type { RateProps } from "@breeze-design/react";

const tooltips: RateProps["tooltips"] = ["terrible", "bad", "normal", "good", "wonderful"];

export default function RateDemo() {
  const [value, setValue] = useState(3);
  const [halfValue, setHalfValue] = useState(2.5);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Rate</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Star rating with half-selection, custom characters, tooltips, and more.</p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", display: "flex", flexDirection: "column", gap: "32px" }}>
        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Basic</h3>
          <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap" }}>
            <Rate defaultValue={3} />
            <Rate defaultValue={3} allowClear={false} />
            <Rate defaultValue={2} disabled />
            <Rate defaultValue={4} readOnly />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Half selection</h3>
          <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap" }}>
            <Rate allowHalf defaultValue={2.5} onChange={(v) => setHalfValue(v)} />
            <span style={{ fontSize: "14px", color: "var(--breeze-text-2)" }}>{halfValue} stars</span>
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>With tooltips &amp; text</h3>
          <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap" }}>
            <Rate tooltips={tooltips} value={value} onChange={setValue} />
            <span style={{ fontSize: "14px", color: "var(--breeze-text-2)" }}>{value ? (tooltips?.[value - 1] as string) : "not rated"}</span>
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Custom character</h3>
          <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap", flexDirection: "column" }}>
            <Rate character="A" allowHalf />
            <Rate character="好" allowHalf />
            <Rate character="★" allowHalf style={{ fontSize: "24px" }} />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Character function (per-star)</h3>
          <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap", flexDirection: "column" }}>
            <Rate defaultValue={2} character={({ index }) => index} />
            <Rate
              defaultValue={3}
              character={({ index }) => {
                if (index <= 2) return <DismissRegular />;
                if (index <= 3) return <MoreHorizontalRegular />;
                return <CheckmarkRegular />;
              }}
            />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Count &amp; sizes</h3>
          <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap", flexDirection: "column" }}>
            <Rate count={10} defaultValue={7} />
            <div style={{ display: "flex", gap: "24px", alignItems: "center" }}>
              <Rate size="small" defaultValue={3} />
              <Rate size="medium" defaultValue={3} />
              <Rate size="large" defaultValue={3} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
