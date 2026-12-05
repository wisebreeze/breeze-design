import { useState } from "react";
import {
  Layout,
  TopBar,
  BottomBar,
  Navigation,
  Button,
  Card,
  Text,
  Segmented,
  type LayoutSidebarMode,
  type NavItem,
  type BottomBarItem,
} from "@breeze-design/react";

const NAV: NavItem[] = [
  { key: "home", label: "Home", icon: <span>🏠</span> },
  {
    key: "library",
    label: "Library",
    icon: <span>📚</span>,
    children: [
      { key: "library/recent", label: "Recently added" },
      { key: "library/favorites", label: "Favorites" },
    ],
  },
  { key: "settings", label: "Settings", icon: <span>⚙️</span> },
];

const TABS: BottomBarItem[] = [
  { key: "feed", label: "Feed", icon: <span>📰</span> },
  { key: "search", label: "Search", icon: <span>🔍</span> },
  { key: "me", label: "Me", icon: <span>👤</span> },
];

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

function TopBarSearch() {
  return <div style={{ fontSize: 13, color: "var(--breeze-text-2)" }}>Search…</div>;
}

function Content({ label }: { label: string }) {
  return (
    <div style={{ display: "grid", gap: "12px" }}>
      <Text variant="heading">{label}</Text>
      {Array.from({ length: 12 }, (_, i) => (
        <Card key={i} bordered padding="md">
          Scroll card {i + 1} — the main area scrolls on its own.
        </Card>
      ))}
    </div>
  );
}

/** A mini app shell shown inside a fixed-height frame so each mode is visible
 *  on one page. */
function Shell({ mode }: { mode: LayoutSidebarMode }) {
  const [key, setKey] = useState("home");
  const [tab, setTab] = useState("feed");
  return (
    <div style={{ height: "440px", borderRadius: "12px", overflow: "hidden", border: "1px solid var(--breeze-stroke)" }}>
      <Layout
        sidebarMode={mode}
        topBar={
          <TopBar
            left={<strong>{mode === "inset" ? "Inset" : mode === "offcanvas" ? "Offcanvas" : "Full"}</strong>}
            center={<TopBarSearch />}
            right={<Button size="sm" variant="text">Sign in</Button>}
            variant="solid"
            borderBottom
          />
        }
        sidebar={
          <Navigation items={NAV} selectedKey={key} onSelect={setKey} />
        }
        bottomBar={<BottomBar items={TABS} value={tab} onChange={setTab} variant="solid" />}
      >
        <Content label={key} />
      </Layout>
    </div>
  );
}

export default function LayoutDemo() {
  const [mode, setMode] = useState<LayoutSidebarMode>("full");
  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Layout</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          App shell composing TopBar, Navigation, the scrolling main area and an optional BottomBar.
        </p>
      </header>

      <Section
        title="Sidebar placement"
        hint="full renders the sidebar beside the top bar; inset floats it under the top bar; offcanvas slides it over the content behind a toggle."
      >
        <div style={{ marginBottom: "16px" }}>
          <Segmented
            options={[
              { value: "full", label: "Full" },
              { value: "inset", label: "Inset" },
              { value: "offcanvas", label: "Offcanvas" },
            ]}
            value={mode}
            onChange={(v) => setMode(v as LayoutSidebarMode)}
          />
        </div>
        <Shell mode={mode} />
      </Section>

      <Section title="All three side by side" hint="Each shell owns its own scroll area and navigation state.">
        <div style={{ display: "grid", gap: "16px", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
          <div>
            <Text variant="caption">full</Text>
            <Shell mode="full" />
          </div>
          <div>
            <Text variant="caption">inset</Text>
            <Shell mode="inset" />
          </div>
          <div>
            <Text variant="caption">offcanvas</Text>
            <Shell mode="offcanvas" />
          </div>
        </div>
      </Section>
    </div>
  );
}
