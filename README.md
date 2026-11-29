# Breeze Design

A React component library with CSS-variable design tokens, light/dark theming, and accent-color ramp generation.

Built for [BreezeLauncher](https://github.com/wisebreeze) and extracted as a standalone design system.

## Features

- **30+ components**: Button, Card, Badge, Text, Input, Spinner, Segmented, Slider, Pagination, Fab, Menu, Dropdown, Tooltip, Tabs, Link, Divider, Radio, Checkbox, Breadcrumb, AutoComplete, Cascader, Splitter, Anchor, Steps, ContextMenu, InputAI
- **Token-driven**: all colors, spacing, radius, typography, shadows, and motion durations are CSS custom properties (`--breeze-*`), defined in `tokens.css` and mirrored as typed constants in `tokens.ts`
- **Light / dark / system theming** via `BreezeProvider` — sets `data-breeze-theme` on a wrapper (and mirrors onto `<html>` for portal-rendered components)
- **Accent-color ramp generation** — pass a single hex seed to `BreezeProvider` and the full brand ramp (brand, hover, pressed, soft, stroke) is derived via HSL tonal shifts
- **Responsive window-size context** — `useBreezeWindowSize()` exposes discrete buckets (`small` / `medium` / `large`) plus raw pixel width, with rAF-throttled resize handling
- **Fluent UI `makeStyles`** under the hood — components use `@fluentui/react-components`'s style engine for zero-runtime CSS-in-JS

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

## Tech stack

- React 19 + TypeScript 5.7 (strict)
- `@fluentui/react-components` (`makeStyles` style engine)
- `@fluentui/react-icons`
- `framer-motion` (animations in Fab, Tabs, Segmented)
- `react-i18next` (used by `ContextMenu` for default text-editing menu labels)

## License

MIT
