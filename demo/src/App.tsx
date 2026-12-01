/**
 * Breeze Design — Demo App with router.
 *
 * Home page shows a grid of component cards. Clicking a card navigates
 * to that component's preview page.
 */
import { useState } from "react";
import { BrowserRouter, Routes, Route, Link, useNavigate } from "react-router-dom";
import { BreezeProvider, Card, Text } from "@breeze-design/react";
import TabsSegmented from "./demos/TabsSegmented";
import Buttons from "./demos/Buttons";
import Inputs from "./demos/Inputs";
import Overlays from "./demos/Overlays";
import DataDisplay from "./demos/DataDisplay";
import Forms from "./demos/Forms";

interface DemoEntry {
  path: string;
  title: string;
  description: string;
  icon: string;
}

const demos: DemoEntry[] = [
  { path: "/buttons", title: "Button", description: "Variants, sizes, icons, states", icon: "🔘" },
  { path: "/inputs", title: "Input", description: "Input, AutoComplete, Cascader", icon: "📝" },
  { path: "/forms", title: "Forms", description: "Checkbox, Radio, Slider", icon: "☑️" },
  { path: "/overlays", title: "Overlays", description: "Dropdown, ContextMenu, Tooltip", icon: "💬" },
  { path: "/data-display", title: "Data Display", description: "Badge, Card, Text, Steps, etc.", icon: "📊" },
  { path: "/tabs-segmented", title: "Tabs & Segmented", description: "Indicator alignment demo", icon: "📑" },
];

function Home() {
  const navigate = useNavigate();
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>
          Breeze Design — Component Gallery
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Click a card to preview the component.
        </p>
      </header>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
        gap: "16px",
      }}>
        {demos.map((demo) => (
          <Card
            key={demo.path}
            interactive
            bordered
            onClick={() => navigate(demo.path)}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span style={{ fontSize: "28px" }}>{demo.icon}</span>
              <div>
                <div style={{ fontSize: "16px", fontWeight: 600, color: "var(--breeze-text)" }}>
                  {demo.title}
                </div>
                <div style={{ fontSize: "13px", color: "var(--breeze-text-2)" }}>
                  {demo.description}
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  const [dark, setDark] = useState(false);
  return (
    <BreezeProvider mode={dark ? "dark" : "light"} accentColor="#0a6cff">
      <div style={{
        minHeight: "100vh",
        background: "var(--breeze-surface-2)",
        padding: "40px 24px",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}>
        <div style={{ maxWidth: "900px", margin: "0 auto 24px", display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "8px" }}>
          <Link
            to="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 14px",
              borderRadius: "8px",
              border: "1px solid var(--breeze-stroke)",
              background: "var(--breeze-surface)",
              color: "var(--breeze-text)",
              textDecoration: "none",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            ← Home
          </Link>
          <button
            onClick={() => setDark((d) => !d)}
            style={{
              padding: "6px 14px",
              borderRadius: "8px",
              border: "1px solid var(--breeze-stroke)",
              background: "var(--breeze-surface)",
              color: "var(--breeze-text)",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            {dark ? "Light" : "Dark"} mode
          </button>
        </div>
        {children}
      </div>
    </BreezeProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/buttons" element={<Buttons />} />
          <Route path="/inputs" element={<Inputs />} />
          <Route path="/forms" element={<Forms />} />
          <Route path="/overlays" element={<Overlays />} />
          <Route path="/data-display" element={<DataDisplay />} />
          <Route path="/tabs-segmented" element={<TabsSegmented />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
