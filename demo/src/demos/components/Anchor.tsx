import { Anchor } from "@breeze-design/react";
import type { AnchorLinkItem } from "@breeze-design/react";

const links: AnchorLinkItem[] = [
  { key: "section1", title: "Section 1", href: "#section1" },
  { key: "section2", title: "Section 2", href: "#section2" },
  { key: "section3", title: "Section 3", href: "#section3" },
];

export default function AnchorDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Anchor</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Anchor navigation links.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <Anchor items={links} direction="horizontal" offsetTop={120} />
      </section>
      <div style={{ display: "grid", gap: "16px", marginTop: "24px" }}>
        {links.map((link) => (
          <section
            key={link.key}
            id={link.key}
            style={{
              minHeight: "220px",
              background: "var(--breeze-surface)",
              border: "1px solid var(--breeze-stroke)",
              borderRadius: "12px",
              padding: "24px",
            }}
          >
            <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 600, color: "var(--breeze-text)" }}>
              {link.title}
            </h2>
            <p style={{ margin: "8px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
              Scroll target for {link.title}. Click the anchor links above to jump here.
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
