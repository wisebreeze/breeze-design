# Breeze Design

[English](./README.md) | [简体中文](./README.zh-CN.md) | 繁體中文

![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)
![React 18+](https://img.shields.io/badge/react-%E2%89%A518-61dafb.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6.svg)
![Griffel](https://img.shields.io/badge/style--engine-Griffel-0078d4.svg)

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
npm install breeze-design
```

Peer 相依：`react` 和 `react-dom`（>=18）。

## 用法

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

### 主題

`BreezeProvider` 驅動兩個獨立的上下文層：

1. **主題**（`useBreezeTheme`）—— `mode: "light" | "dark" | "system"`，透過 `prefers-color-scheme` 解析，外加 `accentColor` 種子色
2. **視窗尺寸**（`useBreezeWindowSize`）—— 離散分檔 + 原始寬度，rAF 節流

兩個上下文刻意分離：僅消費主題的元件不會在 resize 時重新渲染，反之亦然。

### 設計權杖

權杖是作用域限定在 `[data-breeze-theme]` 下的 CSS 自訂屬性。`BreezeProvider` 在其包裹層 div 上設定該屬性；portal 渲染的元件則讀取同步到 `<html>` 上的屬性。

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

### 本地化（i18n）

Breeze Design 內建**英文預設值**，不硬相依任何 i18n 框架。渲染使用者可見文字的元件接受 `defaultLabels` prop，消費方可傳入翻譯後的字串。

`ContextMenu` 元件是主要範例——其內建的文字編輯選單（復原 / 重做 / 剪下 / 複製 / 貼上 / 全選）預設為英文，可覆寫任意子集的標籤：

```tsx
import { ContextMenu } from "breeze-design";

// 英文（預設——無需傳 props）
<ContextMenu><input /></ContextMenu>

// 中文
<ContextMenu
  defaultLabels={{
    undo: "復原",
    redo: "重做",
    cut: "剪下",
    copy: "複製",
    paste: "貼上",
    selectAll: "全選",
  }}
>
  <input />
</ContextMenu>

// 對接你自己的 i18n 方案（react-i18next、FormatJS 等）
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

未提供的標籤 key 會回退到英文。這使得本庫保持框架無關——你自帶 i18n，Breeze 只負責渲染你傳入的字串。

## 技術棧

- React 18+ + TypeScript 5.7（嚴格模式）
- `@griffel/react` —— CSS-in-JS 樣式引擎（`makeStyles` / `shorthands`）
- 內嵌 SVG 圖示（提取自 Fluent System Icons，MIT）
- CSS transition + `getBoundingClientRect` 測量，用於滑動指示器（Tabs、Segmented）和掛載/卸載動畫（Fab）——無動畫庫

## 授權條款

MIT
