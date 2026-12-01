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
      <div style={{ display: "grid", gridTemplateColumns: "160px minmax(0, 1fr)", gap: "24px", alignItems: "start" }}>
        <Anchor
          items={links}
          offsetTop={120}
          style={{
            background: "var(--breeze-surface)",
            border: "1px solid var(--breeze-stroke)",
            borderRadius: "12px",
            padding: "12px 8px",
          }}
        />
        <div style={{ display: "grid", gap: "24px" }}>
          {links.map((link) => (
            <section
              key={link.key}
              id={link.key}
              style={{
                minHeight: "640px",
                background: "var(--breeze-surface)",
                border: "1px solid var(--breeze-stroke)",
                borderRadius: "12px",
                padding: "24px",
              }}
            >
              <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 600, color: "var(--breeze-text)" }}>
                {link.title}
              </h2>
              {[1, 2, 3].map((n) => (
                <p key={n} style={{ margin: "12px 0 0", fontSize: "14px", lineHeight: 1.7, color: "var(--breeze-text-2)" }}>
                  Paragraph {n} of {link.title}. Scroll down to watch the active anchor change and the sticky
                  navigation stay in view. Click any link on the left to jump back to this section.
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
