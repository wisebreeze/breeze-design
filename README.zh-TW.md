# Breeze Design

![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)
![React 18+](https://img.shields.io/badge/react-%E2%89%A518-61dafb.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6.svg)
![Griffel](https://img.shields.io/badge/style--engine-Griffel-0078d4.svg)

[![npm version](https://img.shields.io/npm/v/@breeze-design/react.svg)](https://www.npmjs.com/package/@breeze-design/react)
[![npm downloads](https://img.shields.io/npm/dm/@breeze-design/react.svg)](https://www.npmjs.com/package/@breeze-design/react)

[English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md)

一個 React 元件庫，基於 CSS 變數設計權杖，支援淺色/深色主題與強調色色階生成。

為 [BreezeLauncher](https://github.com/wisebreeze) 建構，並提取為獨立的設計系統。

## 特性

- **28 個元件**：Button、Card、Badge、Text、Input、Spinner、Segmented、Slider、Pagination、Fab、Menu、Dropdown、Tooltip、Tabs、Link、Divider、Radio、Checkbox、Breadcrumb、AutoComplete、Cascader、Splitter、Anchor、Steps、ContextMenu、InputAI
- **權杖驅動**：所有顏色、間距、圓角、字體、陰影和動畫時長均為 CSS 自訂屬性（`--breeze-*`），定義在 `tokens.css` 中，並在 `tokens.ts` 中鏡像為型別化常數
- **淺色/深色/跟隨系統主題**：透過 `BreezeProvider` 驅動——在包裹層設定 `data-breeze-theme`（並同步到 `<html>`，供 portal 渲染的元件使用）
- **強調色色階生成**：向 `BreezeProvider` 傳入一個十六進位種子色，即可透過 HSL 色調偏移生成完整的品牌色階（brand、hover、pressed、soft、stroke）
- **響應式視窗尺寸上下文**：`useBreezeWindowSize()` 暴露離散分檔（`small` / `medium` / `large`）及原始像素寬度，使用 rAF 節流的 resize 處理
- **零重型相依**：僅相依 `@griffel/react`（CSS-in-JS 樣式引擎，約 30 KB gzip）。無 Fluent UI、無 framer-motion、無 i18n 框架。圖示為內嵌 SVG。

## 安裝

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

Peer 相依：`react` 和 `react-dom`（>=18）。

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

### 主題

`BreezeProvider` 驅動兩個獨立的上下文層：

1. **主題**（`useBreezeTheme`）—— `mode: "light" | "dark" | "system"`，透過 `prefers-color-scheme` 解析，外加 `accentColor` 種子色
2. **視窗尺寸**（`useBreezeWindowSize`）—— 離散分檔 + 原始寬度，rAF 節流

兩個上下文刻意分離：僅消費主題的元件不會在 resize 時重新渲染，反之亦然。

### 設計權杖

權杖是作用域限定在 `[data-breeze-theme]` 下的 CSS 自訂屬性。`BreezeProvider` 在其包裹層 div 上設定該屬性；portal 渲染的元件則讀取同步到 `<html>` 上的屬性。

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

## 技術棧

- React 18+ + TypeScript 5.7（嚴格模式）
- `@griffel/react` —— CSS-in-JS 樣式引擎（`makeStyles` / `shorthands`）
- 內嵌 SVG 圖示（提取自 Fluent System Icons，MIT）
- CSS transition + `getBoundingClientRect` 測量，用於滑動指示器（Tabs、Segmented）和掛載/卸載動畫（Fab）——無動畫庫

## 瀏覽器支援

![Chrome](https://raw.githubusercontent.com/alrra/browser-logos/master/src/chrome/chrome_48x48.png) | ![Edge](https://raw.githubusercontent.com/alrra/browser-logos/master/src/edge/edge_48x48.png) | ![Firefox](https://raw.githubusercontent.com/alrra/browser-logos/master/src/firefox/firefox_48x48.png) | ![Safari](https://raw.githubusercontent.com/alrra/browser-logos/master/src/safari/safari_48x48.png) | ![Electron](https://raw.githubusercontent.com/alrra/browser-logos/master/src/electron/electron_48x48.png)
--- | --- | --- | --- | ---
最新版 ✔ | 最新版 ✔ | 最新版 ✔ | 最新版 ✔ | 最新版 ✔

## Star 趨勢

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=wisebreeze/breeze-design&type=Date&theme=dark">
  <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=wisebreeze/breeze-design&type=Date&theme=light">
  <a href="https://star-history.com/#wisebreeze/breeze-design&Date">
    <img src="https://api.star-history.com/svg?repos=wisebreeze/breeze-design&type=Date&theme=light" width="400" />
  </a>
</picture>

## 授權條款

MIT
