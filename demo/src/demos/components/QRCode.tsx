import { useState, type ReactNode } from "react";
import { QRCode } from "@breeze-design/react";
import type { QRCodeErrorLevel } from "@breeze-design/react";

const LEVELS: QRCodeErrorLevel[] = ["L", "M", "Q", "H"];

/** Every sample on this page points at a real, public repository. */
const REPO = "https://github.com/wisebreeze/breeze-design";

function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" width="100%" height="100%" fill="currentColor" style={{ display: "block", color: "#181717" }}>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.4 7.4 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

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
        <Section
          title="Scan to open the repository"
          hint="Every sample below encodes this real, public repo — point a phone at it and GitHub opens."
        >
          <div style={{ display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" }}>
            <QRCode
              value={REPO}
              size={168}
              errorLevel="H"
              logo={<GitHubMark />}
              logoSize={0.28}
              logoBg="#ffffff"
              logoBordered
            />
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxWidth: "320px" }}>
              <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--breeze-text)" }}>
                github.com/wisebreeze/breeze-design
              </span>
              <span style={{ fontSize: "12px", lineHeight: "18px", color: "var(--breeze-text-2)" }}>
                Byte mode, error level H — the centre logo covers modules, so the
                redundant codewords absorb it.
              </span>
              <a
                href={REPO}
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: "12px", color: "var(--breeze-brand)", textDecoration: "none" }}
              >
                Open on GitHub →
              </a>
            </div>
          </div>
        </Section>

        <Section title="Basic" hint="A 4-module quiet zone is drawn in, so it scans inside any layout.">
          <QRCode value={REPO} />
          <QRCode value={REPO} size={120} />
          <QRCode value={REPO} size={96} />
        </Section>

        <Section title="Error correction" hint="Same content — higher levels add redundancy and grow the symbol.">
          {LEVELS.map((level) => (
            <div key={level} style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "center" }}>
              <QRCode value={REPO} errorLevel={level} size={132} />
              <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--breeze-text)" }}>{level}</span>
              <span style={{ fontSize: "11px", color: "var(--breeze-text-3)" }}>{LEVEL_NOTES[level]}</span>
            </div>
          ))}
        </Section>

        <Section title="Colors" hint="Keep the module/background contrast high — dark on light or light on dark both scan.">
          <QRCode value={REPO} color="#0a6cff" size={132} />
          <QRCode value={REPO} color="#0a6cff" bgColor="#f2f7ff" size={132} />
          <QRCode value={REPO} color="#ffffff" bgColor="#111827" size={132} />
          <QRCode value={REPO} color="#1f6b4a" bgColor="#eafaf1" size={132} />
        </Section>

        <Section title="Logo" hint="A centre plate covers modules — pair it with errorLevel=&quot;Q&quot; or &quot;H&quot;.">
          <QRCode value={REPO} errorLevel="H" logo="BZ" logoSize={0.26} logoBordered size={140} />
          <QRCode
            value={REPO}
            errorLevel="H"
            size={140}
            logo={<span style={{ fontSize: "26px", lineHeight: 1 }}>🎨</span>}
            logoSize={0.24}
            logoBg="#ffffff"
          />
          <QRCode
            value={REPO}
            errorLevel="H"
            color="#0a6cff"
            size={176}
            logo={
              // SVG wordmark: textLength forces the label to fit the plate at
              // any size, so it can never overflow and clip.
              <svg viewBox="0 0 100 26" preserveAspectRatio="xMidYMid meet">
                <text
                  x="50"
                  y="19"
                  textAnchor="middle"
                  textLength="96"
                  lengthAdjust="spacingAndGlyphs"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  fontSize="20"
                  fontWeight="700"
                  fill="#0a6cff"
                >
                  BREEZE
                </text>
              </svg>
            }
            logoSize={0.3}
            logoBg="#ffffff"
            logoBordered
          />
        </Section>

        <Section title="Status" hint="Loading, scanned, and expired overlays sit above the modules.">
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "center" }}>
            <QRCode value={REPO} status="loading" size={132} />
            <span style={{ fontSize: "12px", color: "var(--breeze-text-2)" }}>loading</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "center" }}>
            <QRCode value={REPO} status="scanned" size={132} />
            <span style={{ fontSize: "12px", color: "var(--breeze-text-2)" }}>scanned</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "center" }}>
            <QRCode
              value={`https://github.com/wisebreeze/breeze-design/releases/tag/v0.0.${tick}`}
              status="expired"
              refreshText="Refresh"
              onRefresh={() => setTick((t) => t + 1)}
              size={132}
            />
            <span style={{ fontSize: "12px", color: "var(--breeze-text-2)" }}>expired (button regenerates)</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "center" }}>
            <QRCode
              value={REPO}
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
