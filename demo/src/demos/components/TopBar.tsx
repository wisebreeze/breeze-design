import { useState } from "react";
import {
  TopBar,
  Button,
  Text,
  Segmented,
  Input,
  type TopBarVariant,
} from "@breeze-design/react";

function Section({ title, hint, children }: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
        marginBottom: "24px",
      }}
    >
      <h2
        style={{
          margin: "0 0 4px",
          fontSize: "18px",
          fontWeight: 600,
          color: "var(--breeze-text)",
        }}
      >
        {title}
      </h2>
      {hint && (
        <p
          style={{
            margin: "0 0 20px",
            fontSize: "13px",
            color: "var(--breeze-text-2)",
          }}
        >
          {hint}
        </p>
      )}
      {children}
    </section>
  );
}

/** A scrollable container with neutral content behind the bar so the
 *  blur / gradient effect is visible without visual noise. */
function PreviewSurface({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        position: "relative",
        height: "320px",
        overflow: "auto",
        borderRadius: "8px",
        border: "1px solid var(--breeze-stroke)",
        background: "var(--breeze-surface-2)",
      }}
    >
      {children}
      <div style={{ padding: "80px 24px 24px" }}>
        {Array.from({ length: 12 }).map((_, i) => (
          <p
            key={i}
            style={{
              margin: "0 0 12px",
              fontSize: "14px",
              color: "var(--breeze-text-2)",
              lineHeight: "1.6",
            }}
          >
            Scroll me — the TopBar above stays sticky and blurs this content.
            Line {i + 1} of background text to demonstrate the frosted-glass
            effect as you scroll.
          </p>
        ))}
      </div>
    </div>
  );
}

const VARIANT_OPTIONS: { label: string; value: TopBarVariant }[] = [
  { label: "Blur", value: "blur" },
  { label: "Gradient", value: "gradient" },
  { label: "Solid", value: "solid" },
];

function VariantDemo() {
  const [variant, setVariant] = useState<TopBarVariant>("blur");
  return (
    <Section
      title="Background variants"
      hint="Switch between blur (frosted glass), gradient (bottom fade mask, no fill), and solid (opaque). Scroll the content below to see the effect."
    >
      <div style={{ display: "flex", gap: "12px", alignItems: "center", marginBottom: "16px" }}>
        <Segmented
          value={variant}
          onChange={(v) => setVariant(v as TopBarVariant)}
          options={VARIANT_OPTIONS}
        />
        <span style={{ fontSize: "13px", color: "var(--breeze-text-3)" }}>
          Current: {variant}
        </span>
      </div>
      <PreviewSurface>
        <TopBar
          variant={variant}
          left={<Button size="sm" variant="text">☰</Button>}
          center={<Text variant="heading" style={{ fontSize: "16px" }}>Inbox</Text>}
          right={<Button size="sm" variant="text">⚙</Button>}
        />
      </PreviewSurface>
    </Section>
  );
}

function SlotsDemo() {
  return (
    <Section
      title="Three slots"
      hint="left / center / right are independent. Provide any combination — each is optional."
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <PreviewSurface>
          <TopBar
            left={<Text variant="heading" style={{ fontSize: "16px" }}>Logo</Text>}
            right={<Button size="sm" variant="text">Login</Button>}
          />
        </PreviewSurface>
        <PreviewSurface>
          <TopBar
            center={<Input placeholder="Search…" style={{ width: "320px" }} />}
          />
        </PreviewSurface>
        <PreviewSurface>
          <TopBar
            left={<Button size="sm" variant="text">←</Button>}
            center={<Text variant="heading" style={{ fontSize: "16px" }}>Settings</Text>}
            right={
              <>
                <Button size="sm" variant="text">A</Button>
                <Button size="sm" variant="text">B</Button>
              </>
            }
          />
        </PreviewSurface>
      </div>
    </Section>
  );
}

export default function TopBarDemo() {
  return (
    <div style={{ padding: "32px 24px", maxWidth: "900px", margin: "0 auto" }}>
      <h1
        style={{
          margin: "0 0 8px",
          fontSize: "28px",
          fontWeight: 700,
          color: "var(--breeze-text)",
        }}
      >
        TopBar
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Top application bar with left / center / right slots and three
        background variants: frosted blur, gradient fade, and solid.
      </p>

      <VariantDemo />
      <SlotsDemo />
    </div>
  );
}
