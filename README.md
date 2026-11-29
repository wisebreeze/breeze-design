# Breeze Design

![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)
![React 18+](https://img.shields.io/badge/react-%E2%89%A518-61dafb.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6.svg)
![Griffel](https://img.shields.io/badge/style--engine-Griffel-0078d4.svg)

English | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md)

A React component library with CSS-variable design tokens, light/dark theming, and accent-color ramp generation.

Built for [BreezeLauncher](https://github.com/wisebreeze) and extracted as a standalone design system.

## Features

- **28 components**: Button, Card, Badge, Text, Input, Spinner, Segmented, Slider, Pagination, Fab, Menu, Dropdown, Tooltip, Tabs, Link, Divider, Radio, Checkbox, Breadcrumb, AutoComplete, Cascader, Splitter, Anchor, Steps, ContextMenu, InputAI
- **Token-driven**: all colors, spacing, radius, typography, shadows, and motion durations are CSS custom properties (`--breeze-*`), defined in `tokens.css` and mirrored as typed constants in `tokens.ts`
- **Light / dark / system theming** via `BreezeProvider` — sets `data-breeze-theme` on a wrapper (and mirrors onto `<html>` for portal-rendered components)
- **Accent-color ramp generation** — pass a single hex seed to `BreezeProvider` and the full brand ramp (brand, hover, pressed, soft, stroke) is derived via HSL tonal shifts
- **Responsive window-size context** — `useBreezeWindowSize()` exposes discrete buckets (`small` / `medium` / `large`) plus raw pixel width, with rAF-throttled resize handling
- **Zero heavy dependencies** — only `@griffel/react` (CSS-in-JS style engine, ~30 KB gzip). No Fluent UI, no framer-motion, no i18n framework. Icons are inlined SVGs.

## Install

```bash
npm install breeze-design
```

Peer dependencies: `react` and `react-dom` (>=18).

## Usage

```tsx
import { BreezeProvider, Button, Card, Text } from "breeze-design";
import "breeze-design/tokens.css";

function App() {
  return (
    <BreezeProvider mode="system" accentColor="#0a6cff">
      <Card>
        <Text variant="lg">Hello Breeze</Text>
        <Button variant="primary">Click me</Button>
      </Card>
    </BreezeProvider>
  );
}
```

### Theming

`BreezeProvider` drives two independent context layers:

1. **Theme** (`useBreezeTheme`) — `mode: "light" | "dark" | "system"`, resolved via `prefers-color-scheme`, plus `accentColor` seed
2. **Window size** (`useBreezeWindowSize`) — discrete bucket + raw width, rAF-throttled

The two contexts are split so theme-only consumers don't re-render on resize, and vice versa.

### Design tokens

Tokens are CSS custom properties scoped under `[data-breeze-theme]`. `BreezeProvider` sets the attribute on its wrapper div; portal-rendered components read the mirrored attribute on `<html>`.

```ts
import { breeze } from "breeze-design";

const styles = makeStyles({
  root: {
    background: breeze.color.surface,
    color: breeze.color.text,
    padding: breeze.space.lg,
    borderRadius: breeze.radius.md,
  },
});
```

### Localization (i18n)

Breeze Design ships with **English defaults** and has no hard dependency on any i18n framework. Components that render user-facing text accept a `defaultLabels` prop so consumers can pass translated strings.

The `ContextMenu` component is the primary example — its built-in text-editing menu (Undo / Redo / Cut / Copy / Paste / Select All) defaults to English, and any subset of labels can be overridden:

```tsx
import { ContextMenu } from "breeze-design";

// English (default — no props needed)
<ContextMenu><input /></ContextMenu>

// Chinese
<ContextMenu
  defaultLabels={{
    undo: "撤销",
    redo: "重做",
    cut: "剪切",
    copy: "复制",
    paste: "粘贴",
    selectAll: "全选",
  }}
>
  <input />
</ContextMenu>

// Integrate with your own i18n solution (react-i18next, FormatJS, etc.)
<ContextMenu
  defaultLabels={{
    undo: t("contextMenu.undo"),
    redo: t("contextMenu.redo"),
    cut: t("contextMenu.cut"),
    copy: t("contextMenu.copy"),
    paste: t("contextMenu.paste"),
    selectAll: t("contextMenu.selectAll"),
  }}
>
  <input />
</ContextMenu>
```

Any label key not provided falls back to English. This keeps the library framework-agnostic — you bring your own i18n, Breeze just renders whatever strings you pass in.

## Tech stack

- React 18+ + TypeScript 5.7 (strict)
- `@griffel/react` — CSS-in-JS style engine (`makeStyles` / `shorthands`)
- Inline SVG icons (extracted from Fluent System Icons, MIT)
- CSS transitions + `getBoundingClientRect` measurement for sliding indicators (Tabs, Segmented) and mount/unmount animations (Fab) — no animation library

## License

MIT
