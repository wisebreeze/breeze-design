import { useEffect, useState } from "react";
import { Statistic, Card, Button, Tag } from "@breeze-design/react";

function Section({ title, hint, children }: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
      <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 600, color: "var(--breeze-text)" }}>{title}</h2>
      {hint && <p style={{ margin: "0 0 20px", fontSize: "13px", color: "var(--breeze-text-2)" }}>{hint}</p>}
      {children}
    </section>
  );
}

export default function StatisticDemo() {
  // Counter demo: a value that changes on a timer.
  const [count, setCount] = useState(1024);
  const [loading, setLoading] = useState(false);

  // Simulate a data refresh: show skeleton briefly, then a new value.
  const refresh = () => {
    setLoading(true);
    window.setTimeout(() => {
      setCount(Math.floor(Math.random() * 9000) + 1000);
      setLoading(false);
    }, 1200);
  };

  // Auto-increment a second stat every 3s to showcase the count-up.
  const [active, setActive] = useState(11253);
  useEffect(() => {
    const id = window.setInterval(() => {
      setActive((v) => v + Math.floor(Math.random() * 200) - 80);
    }, 3000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Statistic</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Display a single statistic value with count-up animation, prefix/suffix, and a skeleton loading state.
        </p>
      </header>

      <Section title="Basic" hint="Title + value. The number eases from the previous value when it changes.">
        <div style={{ display: "flex", gap: "48px", flexWrap: "wrap" }}>
          <Statistic title="Active users" value={active} />
          <Statistic title="Daily views" value={8846} />
          <Statistic title="Conversion" value={0.2364} precision={2} suffix="%" />
        </div>
      </Section>

      <Section title="Prefix & suffix" hint="prefix renders before the number at a smaller size; suffix after it.">
        <div style={{ display: "flex", gap: "48px", flexWrap: "wrap" }}>
          <Statistic title="Account balance" value={9280} prefix="¥" />
          <Statistic title="Network speed" value={156.8} precision={1} suffix="MB/s" />
          <Statistic title="Downloads" value={1024000} suffix="+" />
        </div>
      </Section>

      <Section title="Loading" hint="loading=true replaces the value with a Skeleton block.">
        <div style={{ display: "flex", gap: "48px", alignItems: "center", flexWrap: "wrap" }}>
          <Statistic title="Live count" value={count} loading={loading} />
          <Button size="sm" onClick={refresh}>Refresh</Button>
          <Tag variant="brand">{loading ? "Loading…" : "Loaded"}</Tag>
        </div>
      </Section>

      <Section title="Counter animation" hint="Click to jump to a new value; the number tweens over 1s.">
        <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap" }}>
          <Statistic title="Score" value={count} duration={1000} />
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <Button size="sm" onClick={() => setCount(0)}>0</Button>
            <Button size="sm" onClick={() => setCount(5000)}>5,000</Button>
            <Button size="sm" onClick={() => setCount(99999)}>99,999</Button>
            <Button size="sm" onClick={() => setCount(Math.floor(Math.random() * 100000))}>Random</Button>
          </div>
        </div>
      </Section>

      <Section title="Precision & separators" hint="precision controls decimals; groupSeparator / decimalSeparator are locale-aware.">
        <div style={{ display: "flex", gap: "48px", flexWrap: "wrap" }}>
          <Statistic title="Pi" value={3.14159265} precision={4} />
          <Statistic title="Revenue (de-DE)" value={1234567.89} precision={2} groupSeparator="." decimalSeparator="," prefix="€" />
          <Statistic title="No grouping" value={1234567} groupSeparator="" />
        </div>
      </Section>

      <Section title="Formatter" hint="A custom formatter receives the rounded number and owns the string entirely.">
        <div style={{ display: "flex", gap: "48px", flexWrap: "wrap" }}>
          <Statistic
            title="Compact views"
            value={active}
            formatter={(n) => {
              if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
              if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
              return String(Math.round(n));
            }}
          />
          <Statistic
            title="Bytes"
            value={1048576}
            formatter={(n) => {
              if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(2)} MB`;
              if (n >= 1024) return `${(n / 1024).toFixed(2)} KB`;
              return `${Math.round(n)} B`;
            }}
          />
        </div>
      </Section>

      <Section title="Sizes & colours" hint="size scales the value font; valueStyle tints the number.">
        <div style={{ display: "flex", gap: "48px", alignItems: "flex-end", flexWrap: "wrap" }}>
          <Statistic title="Small" value={1234} size="sm" />
          <Statistic title="Medium" value={1234} size="md" />
          <Statistic title="Large" value={1234} size="lg" />
        </div>
        <div style={{ display: "flex", gap: "48px", marginTop: "24px", flexWrap: "wrap" }}>
          <Statistic title="Success" value={98.6} precision={1} suffix="%" valueStyle={{ color: "var(--breeze-success)" }} />
          <Statistic title="Warning" value={42} suffix="%" valueStyle={{ color: "var(--breeze-warning)" }} />
          <Statistic title="Danger" value={7} suffix=" errors" valueStyle={{ color: "var(--breeze-danger)" }} />
          <Statistic title="Brand" value={1280} prefix="¥" valueStyle={{ color: "var(--breeze-brand)" }} />
        </div>
      </Section>

      <Section title="In a card" hint="A common dashboard layout: a row of stat cards.">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px" }}>
          <Card bordered style={{ padding: "20px" }}>
            <Statistic title="Total sales" value={284560} prefix="¥" valueStyle={{ color: "var(--breeze-brand)" }} />
          </Card>
          <Card bordered style={{ padding: "20px" }}>
            <Statistic title="New orders" value={1284} suffix="+" valueStyle={{ color: "var(--breeze-success)" }} />
          </Card>
          <Card bordered style={{ padding: "20px" }}>
            <Statistic title="Refund rate" value={1.8} precision={1} suffix="%" valueStyle={{ color: "var(--breeze-warning)" }} />
          </Card>
          <Card bordered style={{ padding: "20px" }}>
            <Statistic title="Pending" value={loading ? count : 36} loading={loading} valueStyle={{ color: "var(--breeze-danger)" }} />
          </Card>
        </div>
      </Section>
    </div>
  );
}
