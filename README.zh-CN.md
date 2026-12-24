# Breeze Design

![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)
![React 18+](https://img.shields.io/badge/react-%E2%89%A518-61dafb.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-7.1-3178c6.svg)
![Breeze Style](https://img.shields.io/badge/style--engine-Breeze-0a6cff.svg)

[![npm version](https://img.shields.io/npm/v/@breeze-design/react.svg)](https://www.npmjs.com/package/@breeze-design/react)
[![npm downloads](https://img.shields.io/npm/dm/@breeze-design/react.svg)](https://www.npmjs.com/package/@breeze-design/react)

[English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md)

一个基于设计令牌的现代 React UI 组件库。

为 [BreezeLauncher](https://github.com/wisebreeze) 构建，并提取为独立的设计系统。

## 特性

- **28 个组件**：Button、Card、Badge、Text、Input、Spinner、Segmented、Slider、Pagination、Fab、Menu、Dropdown、Tooltip、Tabs、Link、Divider、Radio、Checkbox、Breadcrumb、AutoComplete、Cascader、Splitter、Anchor、Steps、ContextMenu、InputAI
- **令牌驱动**：所有颜色、间距、圆角、字体、阴影和动画时长均为 CSS 自定义属性（`--breeze-*`），定义在 `tokens.css` 中，并在 `tokens.ts` 中镜像为类型化常量
- **浅色/深色/跟随系统主题**：通过 `BreezeProvider` 驱动——在包裹层设置 `data-breeze-theme`（并同步到 `<html>`，供 portal 渲染的组件使用）
- **强调色色阶生成**：向 `BreezeProvider` 传入一个十六进制种子色，即可通过 HSL 色调偏移生成完整的品牌色阶（brand、hover、pressed、soft、stroke）
- **响应式窗口尺寸上下文**：`useBreezeWindowSize()` 暴露离散分档（`small` / `medium` / `large`）及原始像素宽度，使用 rAF 节流的 resize 处理
- **零运行时依赖**：内置框架无关的原子 CSS 引擎（约 9 KB gzip），同时支持运行时与编译时模式。无 Fluent UI、无 framer-motion、无 i18n 框架。图标为内联 SVG。

## 安装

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

Peer 依赖：`react` 和 `react-dom`（>=18）。

## 用法

```tsx
import { BreezeProvider, Button, Card, Text } from "@breeze-design/react";
import "@breeze-design/react/tokens.css";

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

### 主题

`BreezeProvider` 驱动两个独立的上下文层：

1. **主题**（`useBreezeTheme`）—— `mode: "light" | "dark" | "system"`，通过 `prefers-color-scheme` 解析，外加 `accentColor` 种子色
2. **窗口尺寸**（`useBreezeWindowSize`）—— 离散分档 + 原始宽度，rAF 节流

两个上下文刻意分离：仅消费主题的组件不会在 resize 时重渲染，反之亦然。

### 设计令牌

令牌是作用域限定在 `[data-breeze-theme]` 下的 CSS 自定义属性。`BreezeProvider` 在其包裹层 div 上设置该属性；portal 渲染的组件则读取同步到 `<html>` 上的属性。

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

## 技术栈

- React 18+ + TypeScript 7.1（严格模式）
- 内置 Breeze Style Engine —— 框架无关的原子 CSS-in-JS（`makeStyles`、`shorthands`、`keyframes`、`mergeClasses`、`makeResetStyles`、`makeStaticStyles`），支持 SSR 与编译时提取
- 内联 SVG 图标（提取自 Fluent System Icons，MIT）
- CSS transition + `getBoundingClientRect` 测量，用于滑动指示器（Tabs、Segmented）和挂载/卸载动画（Fab）——无动画库

## 样式引擎

样式引擎与框架无关，运行时和编译时共用同一套 Griffel 风格对象语法：

```ts
// React（运行时或预编译）
import { makeStyles, shorthands } from "@breeze-design/react";

// Vue / Svelte / 原生 —— 不引入 React
import { createStylesHook, createSSRRenderer, makeStyles } from "@breeze-design/react/style";
```

- **运行时模式（默认）**：按需编译样式对象，按 bucket 注入原子规则到 `<style>`；支持动态样式与 SSR（`createSSRRenderer().renderStyleTags()`、`extractCritical(html)`）。
- **编译时模式（供开发者按需启用）**：`npm run build` 提取全部静态 `makeStyles` 为 `breeze.css` 与签名到类名的映射（`@breeze-design/react/style/precompiled`）。同时引入 `@breeze-design/react/breeze.css` 与 `@breeze-design/react/style/precompiled`（或调用 `configureEngine({ usePrecompiled: true })`）即零运行时注入；未命中预编译的样式自动回退到运行时编译。默认构建仍完全走运行时。可通过 `breeze-style.config.mjs` 或 `node scripts/extract-styles.mjs --prefix=... --dir=...` 自定义。

## 浏览器支持

![Chrome](https://raw.githubusercontent.com/alrra/browser-logos/master/src/chrome/chrome_48x48.png) | ![Edge](https://raw.githubusercontent.com/alrra/browser-logos/master/src/edge/edge_48x48.png) | ![Firefox](https://raw.githubusercontent.com/alrra/browser-logos/master/src/firefox/firefox_48x48.png) | ![Safari](https://raw.githubusercontent.com/alrra/browser-logos/master/src/safari/safari_48x48.png) | ![Electron](https://raw.githubusercontent.com/alrra/browser-logos/master/src/electron/electron_48x48.png)
--- | --- | --- | --- | ---
最新版 ✔ | 最新版 ✔ | 最新版 ✔ | 最新版 ✔ | 最新版 ✔

## Star 趋势

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=wisebreeze/breeze-design&type=Date&theme=dark">
  <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=wisebreeze/breeze-design&type=Date&theme=light">
  <a href="https://star-history.com/#wisebreeze/breeze-design&Date">
    <img src="https://api.star-history.com/svg?repos=wisebreeze/breeze-design&type=Date&theme=light" width="400" />
  </a>
</picture>

## 许可证

MIT
