import { useState, useCallback } from "react";
import { PullToRefresh, Text, Tag } from "@breeze-design/react";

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

function ListView({ count, last }: { count: number; last: string }) {
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: "8px 16px 24px" }}>
      {Array.from({ length: count }).map((_, i) => (
        <li
          key={i}
          style={{
            padding: "12px 16px",
            borderBottom: "1px solid var(--breeze-stroke)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Text variant="body">Item #{i + 1}</Text>
          {i === 0 && <Tag size="sm" variant="brand">new</Tag>}
        </li>
      ))}
      <li style={{ padding: "16px", textAlign: "center" }}>
        <Text variant="caption" style={{ color: "var(--breeze-text-3)" }}>
          Last refreshed: {last}
        </Text>
      </li>
    </ul>
  );
}

export default function PullToRefreshDemo() {
  const [count, setCount] = useState(20);
  const [last, setLast] = useState("—");

  const handleRefresh = useCallback(async () => {
    // Simulate a network request.
    await new Promise((r) => setTimeout(r, 1200));
    setCount((c) => c + 5);
    setLast(new Date().toLocaleTimeString());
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
        PullToRefresh
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Pull down while at the top of the list to refresh. The BreezeSpinner
        fades in as you pull and keeps spinning until the refresh completes —
        the same gesture Android swipe-to-refresh lists use.
      </p>

      <Section
        title="Swipe to refresh"
        hint="Drag the list down from the top. Release past the threshold to trigger a refresh; the spinner stays until the promise resolves."
      >
        <div
          style={{
            height: "420px",
            border: "1px solid var(--breeze-stroke)",
            borderRadius: "8px",
            overflow: "hidden",
            background: "var(--breeze-surface-2)",
          }}
        >
          <PullToRefresh onRefresh={handleRefresh}>
            <ListView count={count} last={last} />
          </PullToRefresh>
        </div>
      </Section>
    </div>
  );
}
