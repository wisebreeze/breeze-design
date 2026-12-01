/**
 * Breeze Design — Demo App with router.
 *
 * Home page shows a grid of component cards. Clicking a card navigates
 * to that component's individual preview page.
 */
import { useState } from "react";
import { BrowserRouter, Routes, Route, Link, useNavigate } from "react-router-dom";
import { BreezeProvider, Card, Text } from "@breeze-design/react";

import Anchor from "./demos/components/Anchor";
import AutoComplete from "./demos/components/AutoComplete";
import Avatar from "./demos/components/Avatar";
import Badge from "./demos/components/Badge";
import BadgeCount from "./demos/components/BadgeCount";
import Breadcrumb from "./demos/components/Breadcrumb";
import Button from "./demos/components/Button";
import CardDemo from "./demos/components/Card";
import Cascader from "./demos/components/Cascader";
import Checkbox from "./demos/components/Checkbox";
import ContextMenu from "./demos/components/ContextMenu";
import DatePicker from "./demos/components/DatePicker";
import Divider from "./demos/components/Divider";
import Dropdown from "./demos/components/Dropdown";
import Fab from "./demos/components/Fab";
import Input from "./demos/components/Input";
import InputAI from "./demos/components/InputAI";
import InputNumber from "./demos/components/InputNumber";
import LinkDemo from "./demos/components/Link";
import Mentions from "./demos/components/Mentions";
import Pagination from "./demos/components/Pagination";
import Radio from "./demos/components/Radio";
import Rate from "./demos/components/Rate";
import Segmented from "./demos/components/Segmented";
import Select from "./demos/components/Select";
import Slider from "./demos/components/Slider";
import Spinner from "./demos/components/Spinner";
import Splitter from "./demos/components/Splitter";
import Steps from "./demos/components/Steps";
import Tabs from "./demos/components/Tabs";
import TextDemo from "./demos/components/Text";
import TimePicker from "./demos/components/TimePicker";
import Tooltip from "./demos/components/Tooltip";
import Transfer from "./demos/components/Transfer";
import TreeSelect from "./demos/components/TreeSelect";
import Upload from "./demos/components/Upload";
import TabsSegmented from "./demos/TabsSegmented";

interface DemoEntry {
  path: string;
  title: string;
  icon: string;
}

const demos: DemoEntry[] = [
  { path: "/anchor", title: "Anchor", icon: "⚓" },
  { path: "/autocomplete", title: "AutoComplete", icon: "🔤" },
  { path: "/avatar", title: "Avatar", icon: "👤" },
  { path: "/badge", title: "Badge", icon: "🏷️" },
  { path: "/badge-count", title: "BadgeCount", icon: "🔴" },
  { path: "/breadcrumb", title: "Breadcrumb", icon: "🧭" },
  { path: "/button", title: "Button", icon: "🔘" },
  { path: "/card", title: "Card", icon: "💳" },
  { path: "/cascader", title: "Cascader", icon: "📂" },
  { path: "/checkbox", title: "Checkbox", icon: "☑️" },
  { path: "/context-menu", title: "ContextMenu", icon: "🖱️" },
  { path: "/date-picker", title: "DatePicker", icon: "📅" },
  { path: "/divider", title: "Divider", icon: "➖" },
  { path: "/dropdown", title: "Dropdown", icon: "📋" },
  { path: "/fab", title: "Fab", icon: "➕" },
  { path: "/input", title: "Input", icon: "📝" },
  { path: "/input-ai", title: "InputAI", icon: "🤖" },
  { path: "/input-number", title: "InputNumber", icon: "🔢" },
  { path: "/link", title: "Link", icon: "🔗" },
  { path: "/mentions", title: "Mentions", icon: "💬" },
  { path: "/pagination", title: "Pagination", icon: "📄" },
  { path: "/radio", title: "Radio", icon: "📻" },
  { path: "/rate", title: "Rate", icon: "⭐" },
  { path: "/segmented", title: "Segmented", icon: "🔀" },
  { path: "/select", title: "Select", icon: "📋" },
  { path: "/slider", title: "Slider", icon: "🎚️" },
  { path: "/spinner", title: "Spinner", icon: "⏳" },
  { path: "/splitter", title: "Splitter", icon: "↔️" },
  { path: "/steps", title: "Steps", icon: "📊" },
  { path: "/tabs", title: "Tabs", icon: "📑" },
  { path: "/text", title: "Text", icon: "✏️" },
  { path: "/time-picker", title: "TimePicker", icon: "🕐" },
  { path: "/tooltip", title: "Tooltip", icon: "💬" },
  { path: "/transfer", title: "Transfer", icon: "🔄" },
  { path: "/tree-select", title: "TreeSelect", icon: "🌲" },
  { path: "/upload", title: "Upload", icon: "📤" },
  { path: "/tabs-segmented", title: "Tabs & Segmented (full)", icon: "🧪" },
];

function Home() {
  const navigate = useNavigate();
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>
          Breeze Design Components
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Click a card to preview the component.
        </p>
      </header>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: "12px" }}>
        {demos.map((d) => (
          <Card key={d.path} bordered interactive onClick={() => navigate(d.path)}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", padding: "8px 0" }}>
              <span style={{ fontSize: "28px" }}>{d.icon}</span>
              <Text variant="body2" style={{ fontWeight: 600 }}>{d.title}</Text>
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
          <Route path="/anchor" element={<Anchor />} />
          <Route path="/autocomplete" element={<AutoComplete />} />
          <Route path="/avatar" element={<Avatar />} />
          <Route path="/badge" element={<Badge />} />
          <Route path="/badge-count" element={<BadgeCount />} />
          <Route path="/breadcrumb" element={<Breadcrumb />} />
          <Route path="/button" element={<Button />} />
          <Route path="/card" element={<CardDemo />} />
          <Route path="/cascader" element={<Cascader />} />
          <Route path="/checkbox" element={<Checkbox />} />
          <Route path="/context-menu" element={<ContextMenu />} />
          <Route path="/date-picker" element={<DatePicker />} />
          <Route path="/divider" element={<Divider />} />
          <Route path="/dropdown" element={<Dropdown />} />
          <Route path="/fab" element={<Fab />} />
          <Route path="/input" element={<Input />} />
          <Route path="/input-ai" element={<InputAI />} />
          <Route path="/input-number" element={<InputNumber />} />
          <Route path="/link" element={<LinkDemo />} />
          <Route path="/mentions" element={<Mentions />} />
          <Route path="/pagination" element={<Pagination />} />
          <Route path="/radio" element={<Radio />} />
          <Route path="/rate" element={<Rate />} />
          <Route path="/segmented" element={<Segmented />} />
          <Route path="/select" element={<Select />} />
          <Route path="/slider" element={<Slider />} />
          <Route path="/spinner" element={<Spinner />} />
          <Route path="/splitter" element={<Splitter />} />
          <Route path="/steps" element={<Steps />} />
          <Route path="/tabs" element={<Tabs />} />
          <Route path="/text" element={<TextDemo />} />
          <Route path="/time-picker" element={<TimePicker />} />
          <Route path="/tooltip" element={<Tooltip />} />
          <Route path="/transfer" element={<Transfer />} />
          <Route path="/tree-select" element={<TreeSelect />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/tabs-segmented" element={<TabsSegmented />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
