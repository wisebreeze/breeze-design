# Breeze Design

![MIT License](https://img.shields.io/badge/license-MIT-blue.svg) ![React 18+](https://img.shields.io/badge/react-%E2%89%A518-61dafb.svg) ![TypeScript](https://img.shields.io/badge/TypeScript-7.1-3178c6.svg) ![Breeze Style](https://img.shields.io/badge/style--engine-Breeze-0a6cff.svg) [![npm version](https://img.shields.io/npm/v/@breeze-design/react.svg)](https://www.npmjs.com/package/@breeze-design/react) [![npm downloads](https://img.shields.io/npm/dm/@breeze-design/react.svg)](https://www.npmjs.com/package/@breeze-design/react)

[English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md)

A modern React UI library built on design tokens.

Built for [BreezeLauncher](https://github.com/wisebreeze) and extracted as a standalone design system.

## Features

- **28 components**: Button, Card, Badge, Text, Input, Spinner, Segmented, Slider, Pagination, Fab, Menu, Dropdown, Tooltip, Tabs, Link, Divider, Radio, Checkbox, Breadcrumb, AutoComplete, Cascader, Splitter, Anchor, Steps, ContextMenu, InputAI
- **Token-driven**: all colors, spacing, radius, typography, shadows, and motion durations are CSS custom properties (`--breeze-*`), defined in `tokens.css` and mirrored as typed constants in `tokens.ts`
- **Light / dark / system theming** via `BreezeProvider` — sets `data-breeze-theme` on a wrapper (and mirrors onto `<html>` for portal-rendered components)
- **Accent-color ramp generation** — pass a single hex seed to `BreezeProvider` and the full brand ramp (brand, hover, pressed, soft, stroke) is derived via HSL tonal shifts
- **Responsive window-size context** — `useBreezeWindowSize()` exposes discrete buckets (`small` / `medium` / `large`) plus raw pixel width, with rAF-throttled resize handling
- **Zero runtime dependencies** — built-in framework-agnostic atomic CSS engine (~9 KB gzip) with runtime and compile-time modes. No Fluent UI, no framer-motion, no i18n framework. Icons are inlined SVGs.

## Install

```bash
# npm
npm install @breeze-design/react

# yarn
yarn add @breeze-design/react

# pnpm
pnpm add @breeze-design/react

# bun
bun add @breeze-design/react
```

Peer dependencies: `react` and `react-dom` (>=18).

## Usage

```tsx
import { BreezeProvider, Button, Card, Text } from "@breeze-design/react";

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
import { breeze, makeStyles } from "@breeze-design/react";

const styles = makeStyles({
  root: {
    background: breeze.color.surface,
    color: breeze.color.text,
    padding: breeze.space.lg,
    borderRadius: breeze.radius.md,
  },
});
```

## Tech stack

- React 18+ + TypeScript 7.1 (strict)
- Built-in Breeze Style Engine — framework-agnostic atomic CSS-in-JS (`makeStyles`, `shorthands`, `keyframes`, `mergeClasses`, `makeResetStyles`, `makeStaticStyles`) with SSR and compile-time extraction
- Inline SVG icons (extracted from Fluent System Icons, MIT)
- CSS transitions + `getBoundingClientRect` measurement for sliding indicators (Tabs, Segmented) and mount/unmount animations (Fab) — no animation library

## Style engine

The style engine is framework-agnostic and uses the same Griffel-style object syntax in both modes:

```ts
// React (runtime or precompiled)
import { makeStyles, shorthands } from "@breeze-design/react";

// Vue / Svelte / vanilla — no React import
import { createStylesHook, createSSRRenderer, makeStyles } from "@breeze-design/react/style";
```

- **Runtime mode (default)**: design tokens are inlined and injected automatically, so importing a component is all you need — no CSS import. Style objects compile on demand and inject atomic rules into `<style>` tags per bucket. Works with dynamic styles and SSR (`createSSRRenderer().renderStyleTags()`, `extractCritical(html)`).
- **Compile-time mode (opt-in for developers)**: `npm run build` extracts all static `makeStyles` sheets into `breeze.css` plus a signature-to-class manifest (`@breeze-design/react/style/precompiled`). Import both `@breeze-design/react/breeze.css` and `@breeze-design/react/style/precompiled` (or call `configureEngine({ usePrecompiled: true })`) to use precompiled classes with zero runtime injection; unmatched sheets fall back to the runtime compiler automatically. The default build stays fully runtime. Customize via `breeze-style.config.mjs` or `node scripts/extract-styles.mjs --prefix=... --dir=...`.

## Browser support

![Chrome](https://raw.githubusercontent.com/alrra/browser-logos/master/src/chrome/chrome_48x48.png) | ![Edge](https://raw.githubusercontent.com/alrra/browser-logos/master/src/edge/edge_48x48.png) | ![Firefox](https://raw.githubusercontent.com/alrra/browser-logos/master/src/firefox/firefox_48x48.png) | ![Safari](https://raw.githubusercontent.com/alrra/browser-logos/master/src/safari/safari_48x48.png) | ![Electron](https://raw.githubusercontent.com/alrra/browser-logos/master/src/electron/electron_48x48.png)
--- | --- | --- | --- | ---
Latest ✔ | Latest ✔ | Latest ✔ | Latest ✔ | Latest ✔

## Star history

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=wisebreeze/breeze-design&type=Date&theme=dark">
  <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=wisebreeze/breeze-design&type=Date&theme=light">
  <a href="https://star-history.com/#wisebreeze/breeze-design&Date">
    <img src="https://api.star-history.com/svg?repos=wisebreeze/breeze-design&type=Date&theme=light" width="400" />
  </a>
</picture>

## License

MIT
