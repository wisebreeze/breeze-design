import { useState, useEffect } from "react";
import { Fab, FabGroup, Segmented, Text } from "@breeze-design/react";
import {
  ArrowUpRegular,
  AddRegular,
  EditRegular,
  ShareRegular,
  DeleteRegular,
} from "@fluentui/react-icons";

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

export default function FabDemo() {
  const [scrolled, setScrolled] = useState(false);
  const [placement, setPlacement] = useState<
    "top-left" | "top-right" | "bottom-left" | "bottom-right"
  >("bottom-right");
  const [direction, setDirection] = useState<"vertical" | "horizontal">("vertical");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 200);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>
          Fab
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Floating action button and FabGroup for stacking multiple Fabs.
        </p>
      </header>

      <Section
        title="Single Fab"
        hint="A standalone Fab fixed to the bottom-right. Scroll the page to see the back-to-top Fab appear."
      >
        <Text variant="caption" style={{ color: "var(--breeze-text-3)" }}>
          Scroll down ↓ — the Fab appears after 200px.
        </Text>
        <div style={{ height: "120px" }} />
        <Fab
          icon={<ArrowUpRegular />}
          aria-label="Back to top"
          visible={scrolled}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        />
      </Section>

      <Section
        title="Extended Fab"
        hint="With the text prop, the Fab becomes a pill with icon + label."
      >
        <Fab
          icon={<AddRegular />}
          text="New"
          variant="primary"
          visible
          onClick={() => {}}
          aria-label="New"
        />
      </Section>

      <Section
        title="FabGroup"
        hint="Stack multiple Fabs. Pick a corner and direction — the group repositions live."
      >
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "16px" }}>
          <Segmented
            value={placement}
            onChange={(v) => setPlacement(v as typeof placement)}
            options={[
              { label: "↖", value: "top-left" },
              { label: "↗", value: "top-right" },
              { label: "↙", value: "bottom-left" },
              { label: "↘", value: "bottom-right" },
            ]}
          />
          <Segmented
            value={direction}
            onChange={(v) => setDirection(v as typeof direction)}
            options={[
              { label: "↓ vertical", value: "vertical" },
              { label: "→ horizontal", value: "horizontal" },
            ]}
          />
        </div>
        <Text variant="caption" style={{ color: "var(--breeze-text-3)" }}>
          Look at the {placement} corner — the group is fixed there.
        </Text>
        <div style={{ height: "60px" }} />
        <FabGroup key={`${placement}-${direction}`} placement={placement} direction={direction} gap={12} offset={24}>
          <Fab
            floating={false}
            icon={<AddRegular />}
            variant="primary"
            visible
            onClick={() => {}}
            aria-label="Add"
          />
          <Fab
            floating={false}
            icon={<EditRegular />}
            visible
            onClick={() => {}}
            aria-label="Edit"
          />
          <Fab
            floating={false}
            icon={<ShareRegular />}
            visible
            onClick={() => {}}
            aria-label="Share"
          />
          <Fab
            floating={false}
            icon={<DeleteRegular />}
            visible
            onClick={() => {}}
            aria-label="Delete"
          />
        </FabGroup>
      </Section>

      {/* Spacer so the page is scrollable */}
      <div style={{ height: "400px" }} />
    </div>
  );
}
