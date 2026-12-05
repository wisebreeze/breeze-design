import { useState } from "react";
import { Chips, Text } from "@breeze-design/react";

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
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
        {children}
      </div>
    </section>
  );
}

export default function ChipsDemo() {
  const [selected, setSelected] = useState<Record<string, boolean>>({
    react: true,
  });
  const [history, setHistory] = useState([
    "breeze design",
    "react components",
    "griffel css",
    "wails 3",
  ]);

  const toggle = (key: string) => {
    setSelected((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const removeHistory = (item: string) => {
    setHistory((prev) => prev.filter((h) => h !== item));
  };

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
        Chips
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Selectable chips for filters, tags, and search history. Click to
        toggle selection; closable chips show a dismiss button.
      </p>

      <Section
        title="Selectable"
        hint="Click to toggle. Selected chips use the brand colour; unselected use a neutral surface."
      >
        <Chips
          selected={!!selected.react}
          onSelect={() => toggle("react")}
        >
          React
        </Chips>
        <Chips
          selected={!!selected.vue}
          onSelect={() => toggle("vue")}
        >
          Vue
        </Chips>
        <Chips
          selected={!!selected.svelte}
          onSelect={() => toggle("svelte")}
        >
          Svelte
        </Chips>
        <Chips
          selected={!!selected.solid}
          onSelect={() => toggle("solid")}
        >
          Solid
        </Chips>
      </Section>

      <Section
        title="Closable (search history)"
        hint="Non-selectable action chips: clicking the chip fires an action (e.g. re-run the search), clicking × removes it. No selected state."
      >
        {history.length > 0 ? (
          history.map((h) => (
            <Chips
              key={h}
              selectable={false}
              onClick={() => console.log(`search: ${h}`)}
              closable
              onClose={() => removeHistory(h)}
            >
              {h}
            </Chips>
          ))
        ) : (
          <Text variant="caption" style={{ color: "var(--breeze-text-3)" }}>
            History cleared.
          </Text>
        )}
      </Section>

      <Section
        title="Disabled"
        hint="Disabled chips cannot be selected or closed, and appear dimmed."
      >
        <Chips disabled>Locked</Chips>
        <Chips disabled selected>
          Locked & selected
        </Chips>
        <Chips disabled closable>
          Locked & closable
        </Chips>
      </Section>

      <Section
        title="Combined"
        hint="Selectable + closable together. The chip can be toggled and also removed."
      >
        <Chips
          selected={!!selected.filter1}
          onSelect={() => toggle("filter1")}
          closable
          onClose={() => console.log("remove filter1")}
        >
          filter: active
        </Chips>
        <Chips
          selected={!!selected.filter2}
          onSelect={() => toggle("filter2")}
          closable
          onClose={() => console.log("remove filter2")}
        >
          filter: verified
        </Chips>
        <Chips
          selected={!!selected.filter3}
          onSelect={() => toggle("filter3")}
          closable
          onClose={() => console.log("remove filter3")}
        >
          filter: recent
        </Chips>
      </Section>
    </div>
  );
}
