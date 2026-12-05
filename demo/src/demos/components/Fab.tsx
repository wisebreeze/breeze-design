import { useState, useEffect, useRef } from "react";
import { Fab, FabGroup, SpeedDial, Segmented, Text } from "@breeze-design/react";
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

/** An isolated relative-positioned box so absolute-positioned Fabs
 *  anchor to this container, not the viewport. */
function PreviewBox({
  height = 240,
  style,
  children,
}: {
  height?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        position: "relative",
        height: `${height}px`,
        overflow: "hidden",
        borderRadius: "8px",
        border: "1px solid var(--breeze-stroke)",
        background: "var(--breeze-surface-2)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export default function FabDemo() {
  const [placement, setPlacement] = useState<
    "top-left" | "top-right" | "bottom-left" | "bottom-right"
  >("bottom-right");
  const [direction, setDirection] = useState<"vertical" | "horizontal">("vertical");

  // Scroll-triggered demo — listens to a scroll container ref, not window.
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 100);
    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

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
        Fab
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Floating action buttons and FabGroup. Each demo below is isolated
        in its own container — Fabs are positioned relative to the box,
        not the viewport.
      </p>

      <Section
        title="Single Fab"
        hint="A standard Fab in the bottom-right corner of this box. Scroll the content to see the scroll-triggered variant appear."
      >
        <PreviewBox height={280}>
          <div
            ref={scrollRef}
            style={{ height: "100%", overflowY: "auto", padding: "16px" }}
          >
            {Array.from({ length: 20 }, (_, i) => (
              <p
                key={i}
                style={{
                  margin: "0 0 12px",
                  fontSize: "14px",
                  color: "var(--breeze-text-2)",
                }}
              >
                Scroll down to reveal the back-to-top Fab. Line {i + 1}.
              </p>
            ))}
          </div>
          <Fab
            floating="absolute"
            icon={<ArrowUpRegular />}
            aria-label="Back to top"
            visible={scrolled}
            onClick={() =>
              scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" })
            }
          />
        </PreviewBox>
      </Section>

      <Section
        title="Extended Fab"
        hint="When `text` is set, the Fab becomes a pill with icon + label."
      >
        <PreviewBox height={200}>
          <Fab
            floating="absolute"
            icon={<AddRegular />}
            text="New"
            variant="primary"
            visible
            onClick={() => {}}
            aria-label="New"
          />
        </PreviewBox>
      </Section>

      <Section
        title="FabGroup"
        hint="Multiple Fabs stacked in a corner. Switch placement and direction — the group re-anchors inside this box."
      >
        <div style={{ display: "flex", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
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
        <PreviewBox height={320}>
          <FabGroup
            key={`${placement}-${direction}`}
            floating="absolute"
            placement={placement}
            direction={direction}
            gap={12}
            offset={16}
          >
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
        </PreviewBox>
      </Section>

      <Section
        title="Speed Dial"
        hint="Hover or click the primary Fab to expand a stack of actions. The whole cluster is one hover region — moving the pointer from the trigger up to an action does not collapse it. Click toggles a pinned state: click to open (stays open), click again to close."
      >
        <PreviewBox style={{ height: "320px", position: "relative" }}>
          <SpeedDial
            floating="absolute"
            icon={<AddRegular />}
            aria-label="Actions"
            actions={[
              { key: "edit", icon: <EditRegular />, label: "Edit", onClick: () => alert("Edit") },
              { key: "share", icon: <ShareRegular />, label: "Share", onClick: () => alert("Share") },
              { key: "delete", icon: <DeleteRegular />, label: "Delete", onClick: () => alert("Delete") },
            ]}
          />
        </PreviewBox>
      </Section>
    </div>
  );
}
