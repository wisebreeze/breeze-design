import { Skeleton, SkeletonCard, SkeletonList, SkeletonImage, Card } from "@breeze-design/react";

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

export default function SkeletonDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Skeleton</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Placeholder shapes for loading states. A translucent gradient sweeps across each block on a loop.
        </p>
      </header>

      <Section title="Shapes" hint="text (default), rect, circle.">
        <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ width: "200px" }}>
            <Skeleton rows={3} />
          </div>
          <Skeleton shape="rect" width={160} height={100} />
          <Skeleton shape="circle" width={56} height={56} />
        </div>
      </Section>

      <Section title="Card placeholder" hint="SkeletonCard: avatar + title + 2 lines.">
        <div style={{ maxWidth: "420px" }}>
          <Card bordered style={{ padding: "20px" }}>
            <SkeletonCard />
          </Card>
        </div>
      </Section>

      <Section title="List placeholder" hint="SkeletonList: N rows of avatar + title + subtitle.">
        <div style={{ maxWidth: "420px" }}>
          <SkeletonList rows={4} />
        </div>
      </Section>

      <Section title="Image placeholder" hint="SkeletonImage: media block.">
        <SkeletonImage height={220} />
      </Section>

      <Section title="Inactive" hint="active=false freezes the sweep into a static grey block.">
        <div style={{ display: "flex", gap: "24px", alignItems: "center" }}>
          <div style={{ width: "200px" }}>
            <Skeleton rows={3} active={false} />
          </div>
          <Skeleton shape="rect" width={160} height={100} active={false} />
          <Skeleton shape="circle" width={56} height={56} active={false} />
        </div>
      </Section>

      <Section title="Mixed layout" hint="Compose freely to mock any UI.">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
          <Card bordered style={{ padding: "20px" }}>
            <SkeletonImage height={120} />
            <div style={{ marginTop: "16px" }}>
              <Skeleton width="70%" height={18} />
              <div style={{ marginTop: "10px" }}>
                <Skeleton rows={2} />
              </div>
            </div>
          </Card>
          <Card bordered style={{ padding: "20px" }}>
            <div style={{ display: "flex", gap: "12px", marginBottom: "16px" }}>
              <Skeleton shape="circle" width={36} height={36} />
              <div style={{ flex: 1 }}>
                <Skeleton width="50%" height={14} />
                <div style={{ marginTop: "6px" }}>
                  <Skeleton width="30%" height={12} />
                </div>
              </div>
            </div>
            <Skeleton rows={3} />
          </Card>
        </div>
      </Section>
    </div>
  );
}
