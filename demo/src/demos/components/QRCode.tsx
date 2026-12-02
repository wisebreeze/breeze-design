import { useState, type ReactNode } from "react";
import { QRCode } from "@breeze-design/react";
import type { QRCodeErrorLevel } from "@breeze-design/react";

const LEVELS: QRCodeErrorLevel[] = ["L", "M", "Q", "H"];

const LEVEL_NOTES: Record<QRCodeErrorLevel, string> = {
  L: "7% recovery — densest data",
  M: "15% recovery — default",
  Q: "25% recovery",
  H: "30% recovery — use with a logo",
};

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <h3 style={{ margin: "0 0 4px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>{title}</h3>
      {hint && (
        <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>{hint}</p>
      )}
      <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", alignItems: "flex-start" }}>{children}</div>
    </div>
  );
}

export default function QRCodeDemo() {
  const [tick, setTick] = useState(0);
  const [refreshState, setRefreshState] = useState<"expired" | "loading" | "active">("expired");

  const handleRefresh = () => {
    setRefreshState("loading");
    window.setTimeout(() => setRefreshState("active"), 1400);
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>QRCode</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          SVG QR codes with configurable error correction, centre logo, custom colors, and status overlays.
        </p>
      </header>

      <section
        style={{
          background: "var(--breeze-surface)",
          border: "1px solid var(--breeze-stroke)",
          borderRadius: "12px",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "32px",
        }}
      >
        <Section title="Basic" hint="A 4-module quiet zone is drawn in, so it scans inside any layout.">
          <QRCode value="https://breeze.design" />
          <QRCode value="https://breeze.design" size={120} />
          <QRCode value="https://breeze.design" size={96} />
        </Section>

        <Section title="Error correction" hint="Same content — higher levels add redundancy and grow the symbol.">
          {LEVELS.map((level) => (
            <div key={level} style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "center" }}>
              <QRCode value="https://breeze.design/components/qrcode" errorLevel={level} size={132} />
              <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--breeze-text)" }}>{level}</span>
              <span style={{ fontSize: "11px", color: "var(--breeze-text-3)" }}>{LEVEL_NOTES[level]}</span>
            </div>
          ))}
        </Section>

        <Section title="Colors" hint="Keep the module/background contrast high — dark on light or light on dark both scan.">
          <QRCode value="https://breeze.design" color="#0a6cff" size={132} />
          <QRCode value="https://breeze.design" color="#0a6cff" bgColor="#f2f7ff" size={132} />
          <QRCode value="https://breeze.design" color="#ffffff" bgColor="#111827" size={132} />
          <QRCode value="https://breeze.design" color="#1f6b4a" bgColor="#eafaf1" size={132} />
        </Section>

        <Section title="Logo" hint="A centre plate covers modules — pair it with errorLevel=&quot;Q&quot; or &quot;H&quot;.">
          <QRCode value="https://breeze.design" errorLevel="H" logo="BZ" logoSize={0.26} logoBordered size={140} />
          <QRCode
            value="https://breeze.design"
            errorLevel="H"
            size={140}
            logo={<span style={{ fontSize: "26px", lineHeight: 1 }}>🎨</span>}
            logoSize={0.24}
            logoBg="#ffffff"
          />
          <QRCode
            value="https://breeze.design"
            errorLevel="H"
            color="#0a6cff"
            size={140}
            logo={<span style={{ fontSize: "13px", fontWeight: 700, color: "#0a6cff" }}>BREEZE</span>}
            logoSize={0.34}
            logoBg="#ffffff"
            logoBordered
          />
        </Section>

        <Section title="Status" hint="Loading, scanned, and expired overlays sit above the modules.">
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "center" }}>
            <QRCode value="https://breeze.design" status="loading" size={132} />
            <span style={{ fontSize: "12px", color: "var(--breeze-text-2)" }}>loading</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "center" }}>
            <QRCode value="https://breeze.design" status="scanned" size={132} />
            <span style={{ fontSize: "12px", color: "var(--breeze-text-2)" }}>scanned</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "center" }}>
            <QRCode
              value={`https://breeze.design/order/${tick}`}
              status="expired"
              refreshText="Refresh"
              onRefresh={() => setTick((t) => t + 1)}
              size={132}
            />
            <span style={{ fontSize: "12px", color: "var(--breeze-text-2)" }}>expired (button regenerates)</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "center" }}>
            <QRCode
              value="https://breeze.design"
              status={refreshState}
              statusText={
                refreshState === "expired"
                  ? "扫码已超时，请刷新"
                  : refreshState === "loading"
                    ? "正在重新生成…"
                    : undefined
              }
              refreshText="点此刷新"
              onRefresh={handleRefresh}
              size={132}
            />
            <span style={{ fontSize: "12px", color: "var(--breeze-text-2)" }}>
              expired → loading → active
            </span>
          </div>
        </Section>

        <Section title="Payload" hint="Byte mode with UTF-8 — URLs, plain text, and CJK all work.">
          <QRCode value="中文内容也可以编码，扫码后是 UTF-8 文本。" size={132} />
          <QRCode value={"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore."} size={132} />
          <QRCode value="WIFI:T:WPA;S:Breeze-Office;P:letm3in;;" size={132} />
        </Section>
      </section>
    </div>
  );
}
