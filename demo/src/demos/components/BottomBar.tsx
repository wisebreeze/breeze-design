import { useState } from "react";
import {
  BottomBar,
  Segmented,
  Text,
  type BottomBarItemMode,
  type BottomBarVariant,
} from "@breeze-design/react";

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

/** A scrollable container so the bottom bar sticks while content scrolls. */
function PreviewSurface({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        position: "relative",
        height: "360px",
        overflow: "auto",
        borderRadius: "8px",
        border: "1px solid var(--breeze-stroke)",
        background: "var(--breeze-surface-2)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div style={{ flex: "1", padding: "24px", color: "var(--breeze-text-2)", fontSize: "14px", lineHeight: "1.8" }}>
        {Array.from({ length: 20 }, (_, i) => (
          <p key={i} style={{ margin: "0 0 12px" }}>
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do
            eiusmod tempor incididunt ut labore et dolore magna aliqua.
          </p>
        ))}
      </div>
      {children}
    </div>
  );
}

// Simple inline SVG icons (no external dep).
const HomeIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);
const SearchIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);
const HeartIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);
const UserIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);
const BellIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

const BASE_ITEMS = [
  { key: "home", icon: <HomeIcon />, label: "Home" },
  { key: "search", icon: <SearchIcon />, label: "Search" },
  { key: "alerts", icon: <BellIcon />, label: "Alerts" },
  { key: "saved", icon: <HeartIcon />, label: "Saved" },
  { key: "profile", icon: <UserIcon />, label: "Profile" },
];

function InteractiveDemo() {
  const [active, setActive] = useState("home");
  const [variant, setVariant] = useState<BottomBarVariant>("blur");

  return (
    <Section
      title="Interactive"
      hint="Click items to switch. The default mode is icon-label: unselected items show icon only; the selected item shows icon + label."
    >
      <div style={{ display: "flex", gap: "12px", alignItems: "center", marginBottom: "16px" }}>
        <Segmented
          value={variant}
          onChange={(v) => setVariant(v as BottomBarVariant)}
          options={[
            { label: "Blur", value: "blur" },
            { label: "Solid", value: "solid" },
          ]}
        />
        <span style={{ fontSize: "13px", color: "var(--breeze-text-3)" }}>
          Active: {active}
        </span>
      </div>
      <PreviewSurface>
        <BottomBar
          value={active}
          onChange={setActive}
          variant={variant}
          items={BASE_ITEMS}
        />
      </PreviewSurface>
    </Section>
  );
}

function ModesDemo() {
  const [active, setActive] = useState("home");
  const [mode, setMode] = useState<BottomBarItemMode>("icon-label");

  const items = BASE_ITEMS.map((it) => ({ ...it, mode }));

  return (
    <Section
      title="Display modes"
      hint="Switch the mode to see how each item renders. icon = icon only; label = label only; icon-label = icon when unselected, icon + label when selected; icon-label-always = icon + label always."
    >
      <div style={{ display: "flex", gap: "12px", alignItems: "center", marginBottom: "16px" }}>
        <Segmented
          value={mode}
          onChange={(v) => setMode(v as BottomBarItemMode)}
          options={[
            { label: "icon", value: "icon" },
            { label: "label", value: "label" },
            { label: "icon-label", value: "icon-label" },
            { label: "icon-label-always", value: "icon-label-always" },
          ]}
        />
      </div>
      <PreviewSurface>
        <BottomBar
          value={active}
          onChange={setActive}
          items={items}
        />
      </PreviewSurface>
    </Section>
  );
}

function MixedModesDemo() {
  const [active, setActive] = useState("home");
  return (
    <Section
      title="Mixed modes"
      hint="Each item can have its own mode. Here Home is icon-label, Search is icon-label-always, Alerts is icon-only, Saved is label-only, Profile is icon-label."
    >
      <PreviewSurface>
        <BottomBar
          value={active}
          onChange={setActive}
          items={[
            { key: "home", icon: <HomeIcon />, label: "Home", mode: "icon-label" },
            { key: "search", icon: <SearchIcon />, label: "Search", mode: "icon-label-always" },
            { key: "alerts", icon: <BellIcon />, label: "Alerts", mode: "icon" },
            { key: "saved", icon: <HeartIcon />, label: "Saved", mode: "label" },
            { key: "profile", icon: <UserIcon />, label: "Profile", mode: "icon-label" },
          ]}
        />
      </PreviewSurface>
    </Section>
  );
}

export default function BottomBarDemo() {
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
        BottomBar
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Bottom navigation bar with three item display modes: icon only,
        label only, and icon-label (icon when unselected, icon + label when
        selected). Supports blur / solid backgrounds and controlled or
        uncontrolled selection.
      </p>

      <InteractiveDemo />
      <ModesDemo />
      <MixedModesDemo />
    </div>
  );
}
