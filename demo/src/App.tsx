/**
 * Breeze Design — Demo App with router.
 *
 * Home page shows a grid of component cards. Clicking a card navigates
 * to that component's individual preview page.
 */
import { useState } from "react";
import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";
import { BreezeProvider, Button as BreezeButton, Card, Text, SnackbarProvider, NotificationProvider } from "@breeze-design/react";

import Anchor from "./demos/components/Anchor";
import Alert from "./demos/components/Alert";
import AutoComplete from "./demos/components/AutoComplete";
import Avatar from "./demos/components/Avatar";
import Badge from "./demos/components/Badge";
import Tag from "./demos/components/Tag";
import Breadcrumb from "./demos/components/Breadcrumb";
import Button from "./demos/components/Button";
import CardDemo from "./demos/components/Card";
import Carousel from "./demos/components/Carousel";
import Cascader from "./demos/components/Cascader";
import Checkbox from "./demos/components/Checkbox";
import CodeBlock from "./demos/components/CodeBlock";
import Collapse from "./demos/components/Collapse";
import ClockDemo from "./demos/components/Clock";
import ContextMenu from "./demos/components/ContextMenu";
import DatePicker from "./demos/components/DatePicker";
import Calendar from "./demos/components/Calendar";
import Dialog from "./demos/components/Dialog";
import Divider from "./demos/components/Divider";
import Dropdown from "./demos/components/Dropdown";
import Fab from "./demos/components/Fab";
import SpaceDemo from "./demos/components/Space";
import LayoutDemo from "./demos/components/Layout";
import MasonryDemo from "./demos/components/Masonry";
import MarkdownDemo from "./demos/components/Markdown";
import NavigationDemo from "./demos/components/Navigation";
import RatingDisplayDemo from "./demos/components/RatingDisplay";
import SwatchPickerDemo from "./demos/components/SwatchPicker";
import PopconfirmDemo from "./demos/components/Popconfirm";
import PullToRefreshDemo from "./demos/components/PullToRefresh";
import Input from "./demos/components/Input";
import InputAI from "./demos/components/InputAI";
import InputNumber from "./demos/components/InputNumber";
import OTPInput from "./demos/components/OTPInput";
import LinkDemo from "./demos/components/Link";
import Mentions from "./demos/components/Mentions";
import Pagination from "./demos/components/Pagination";
import Radio from "./demos/components/Radio";
import Rate from "./demos/components/Rate";
import Segmented from "./demos/components/Segmented";
import Select from "./demos/components/Select";
import Slider from "./demos/components/Slider";
import Switch from "./demos/components/Switch";
import Progress from "./demos/components/Progress";
import QRCode from "./demos/components/QRCode";
import Spinner from "./demos/components/Spinner";
import Splitter from "./demos/components/Splitter";
import Steps from "./demos/components/Steps";
import Tabs from "./demos/components/Tabs";
import Table from "./demos/components/Table";
import TextDemo from "./demos/components/Text";
import TimePicker from "./demos/components/TimePicker";
import Popover from "./demos/components/Popover";
import Tooltip from "./demos/components/Tooltip";
import Tour from "./demos/components/Tour";
import Transfer from "./demos/components/Transfer";
import TreeSelect from "./demos/components/TreeSelect";
import Upload from "./demos/components/Upload";
import Watermark from "./demos/components/Watermark";
import ColorPicker from "./demos/components/ColorPicker";
import Timeline from "./demos/components/Timeline";
import Skeleton from "./demos/components/Skeleton";
import SkinViewerDemo from "./demos/components/SkinViewer";
import Statistic from "./demos/components/Statistic";
import Result from "./demos/components/Result";
import Empty from "./demos/components/Empty";
import Descriptions from "./demos/components/Descriptions";
import ImageDemo from "./demos/components/Image";
import Drawer from "./demos/components/Drawer";
import FormDemo from "./demos/components/Form";
import Notification from "./demos/components/Notification";
import Tree from "./demos/components/Tree";
import ListDemo from "./demos/components/List";
import LoadingOverlayDemo from "./demos/components/LoadingOverlay";
import SnackbarDemo from "./demos/components/Snackbar";
import ToastDemo from "./demos/components/Toast";
import TopBarDemo from "./demos/components/TopBar";
import ToolbarDemo from "./demos/components/Toolbar";
import BottomBarDemo from "./demos/components/BottomBar";
import BottomSheetDemo from "./demos/components/BottomSheet";
import ChipsDemo from "./demos/components/Chips";
import GlowEdgeDemo from "./demos/components/GlowEdge";
import FlexDemo from "./demos/components/Flex";
import GridDemo from "./demos/components/Grid";

interface DemoEntry {
  path: string;
  title: string;
  icon: string;
}

const demos: DemoEntry[] = [
  { path: "/alert", title: "Alert", icon: "🔔" },
  { path: "/anchor", title: "Anchor", icon: "⚓" },
  { path: "/top-bar", title: "TopBar", icon: "📐" },
  { path: "/autocomplete", title: "AutoComplete", icon: "🔤" },
  { path: "/avatar", title: "Avatar", icon: "👤" },
  { path: "/badge", title: "Badge", icon: "🔴" },
  { path: "/breadcrumb", title: "Breadcrumb", icon: "🧭" },
  { path: "/bottom-bar", title: "BottomBar", icon: "📱" },
  { path: "/bottom-sheet", title: "BottomSheet", icon: "📋" },
  { path: "/button", title: "Button", icon: "🔘" },
  { path: "/card", title: "Card", icon: "💳" },
  { path: "/carousel", title: "Carousel", icon: "🎠" },
  { path: "/cascader", title: "Cascader", icon: "📂" },
  { path: "/checkbox", title: "Checkbox", icon: "☑️" },
  { path: "/chips", title: "Chips", icon: "🏷️" },
  { path: "/clock", title: "Clock", icon: "🕰️" },
  { path: "/code-block", title: "CodeBlock", icon: "📄" },
  { path: "/collapse", title: "Collapse", icon: "🗂️" },
  { path: "/color-picker", title: "ColorPicker", icon: "🎨" },
  { path: "/context-menu", title: "ContextMenu", icon: "🖱️" },
  { path: "/date-picker", title: "DatePicker", icon: "📅" },
  { path: "/calendar", title: "Calendar", icon: "🗓️" },
  { path: "/descriptions", title: "Descriptions", icon: "📋" },
  { path: "/dialog", title: "Dialog", icon: "🪟" },
  { path: "/divider", title: "Divider", icon: "➖" },
  { path: "/drawer", title: "Drawer", icon: "📥" },
  { path: "/dropdown", title: "Dropdown", icon: "📋" },
  { path: "/empty", title: "Empty", icon: "📭" },
  { path: "/fab", title: "Fab", icon: "➕" },
  { path: "/flex", title: "Flex", icon: "↔️" },
  { path: "/glow-edge", title: "GlowEdge", icon: "✨" },
  { path: "/grid", title: "Grid", icon: "🔲" },
  { path: "/form", title: "Form", icon: "📝" },
  { path: "/image", title: "Image", icon: "🖼️" },
  { path: "/input", title: "Input", icon: "📝" },
  { path: "/input-ai", title: "InputAI", icon: "🤖" },
  { path: "/input-number", title: "InputNumber", icon: "🔢" },
  { path: "/link", title: "Link", icon: "🔗" },
  { path: "/list", title: "List", icon: "📋" },
  { path: "/loading-overlay", title: "LoadingOverlay", icon: "⌛" },
  { path: "/layout", title: "Layout", icon: "🖼️" },
  { path: "/masonry", title: "Masonry", icon: "🧱" },
  { path: "/markdown", title: "Markdown", icon: "📝" },
  { path: "/mentions", title: "Mentions", icon: "💬" },
  { path: "/navigation", title: "Navigation", icon: "🧭" },
  { path: "/notification", title: "Notification", icon: "🔔" },
  { path: "/otp-input", title: "OTPInput", icon: "🔐" },
  { path: "/pagination", title: "Pagination", icon: "📄" },
  { path: "/popconfirm", title: "Popconfirm", icon: "❓" },
  { path: "/pull-to-refresh", title: "PullToRefresh", icon: "🔄" },
  { path: "/popover", title: "Popover", icon: "🫧" },
  { path: "/progress", title: "Progress", icon: "📶" },
  { path: "/qrcode", title: "QRCode", icon: "🔳" },
  { path: "/radio", title: "Radio", icon: "📻" },
  { path: "/rate", title: "Rate", icon: "⭐" },
  { path: "/rating-display", title: "RatingDisplay", icon: "⭐" },
  { path: "/result", title: "Result", icon: "✅" },
  { path: "/segmented", title: "Segmented", icon: "🔀" },
  { path: "/select", title: "Select", icon: "📋" },
  { path: "/skeleton", title: "Skeleton", icon: "💀" },
  { path: "/skin-viewer", title: "SkinViewer", icon: "🧍" },
  { path: "/slider", title: "Slider", icon: "🎚️" },
  { path: "/snackbar", title: "Snackbar", icon: "📢" },
  { path: "/space", title: "Space", icon: "␣" },
  { path: "/spinner", title: "Spinner", icon: "⏳" },
  { path: "/splitter", title: "Splitter", icon: "↔️" },
  { path: "/statistic", title: "Statistic", icon: "🔢" },
  { path: "/steps", title: "Steps", icon: "📊" },
  { path: "/swatch-picker", title: "SwatchPicker", icon: "🎨" },
  { path: "/switch", title: "Switch", icon: "🔘" },
  { path: "/table", title: "Table", icon: "📊" },
  { path: "/tabs", title: "Tabs", icon: "📑" },
  { path: "/tag", title: "Tag", icon: "🏷️" },
  { path: "/text", title: "Text", icon: "✏️" },
  { path: "/time-picker", title: "TimePicker", icon: "🕐" },
  { path: "/timeline", title: "Timeline", icon: "⏱️" },
  { path: "/toast", title: "Toast", icon: "🍞" },
  { path: "/tooltip", title: "Tooltip", icon: "💬" },
  { path: "/toolbar", title: "Toolbar", icon: "🛠️" },
  { path: "/tour", title: "Tour", icon: "🧭" },
  { path: "/transfer", title: "Transfer", icon: "🔄" },
  { path: "/tree", title: "Tree", icon: "🌳" },
  { path: "/tree-select", title: "TreeSelect", icon: "🌲" },
  { path: "/upload", title: "Upload", icon: "📤" },
  { path: "/watermark", title: "Watermark", icon: "💧" },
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
  const navigate = useNavigate();
  return (
    <BreezeProvider mode={dark ? "dark" : "light"} accentColor="#0a6cff">
      <SnackbarProvider placement="top-right" maxCount={5} duration={4000} showProgress gap={12} offset={24}>
        <NotificationProvider placement="top-right" maxCount={5} duration={5000} showProgress gap={12} offset={24}>
          <div style={{
            minHeight: "100vh",
            background: "var(--breeze-surface-2)",
            padding: "40px 24px",
            fontFamily: "system-ui, -apple-system, sans-serif",
          }}>
            <div style={{ maxWidth: "900px", margin: "0 auto 24px", display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "8px" }}>
              <BreezeButton size="sm" variant="default" onClick={() => navigate("/")}>
                ← Home
              </BreezeButton>
              <BreezeButton size="sm" variant="default" onClick={() => setDark((d) => !d)}>
                {dark ? "Light" : "Dark"} mode
              </BreezeButton>
            </div>
            {children}
          </div>
        </NotificationProvider>
      </SnackbarProvider>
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
          <Route path="/alert" element={<Alert />} />
          <Route path="/autocomplete" element={<AutoComplete />} />
          <Route path="/avatar" element={<Avatar />} />
          <Route path="/badge" element={<Badge />} />
          <Route path="/tag" element={<Tag />} />
          <Route path="/breadcrumb" element={<Breadcrumb />} />
          <Route path="/button" element={<Button />} />
          <Route path="/card" element={<CardDemo />} />
          <Route path="/carousel" element={<Carousel />} />
          <Route path="/cascader" element={<Cascader />} />
          <Route path="/checkbox" element={<Checkbox />} />
          <Route path="/clock" element={<ClockDemo />} />
          <Route path="/code-block" element={<CodeBlock />} />
          <Route path="/collapse" element={<Collapse />} />
          <Route path="/context-menu" element={<ContextMenu />} />
          <Route path="/date-picker" element={<DatePicker />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/dialog" element={<Dialog />} />
          <Route path="/divider" element={<Divider />} />
          <Route path="/dropdown" element={<Dropdown />} />
          <Route path="/fab" element={<Fab />} />
          <Route path="/input" element={<Input />} />
          <Route path="/input-ai" element={<InputAI />} />
          <Route path="/input-number" element={<InputNumber />} />
          <Route path="/otp-input" element={<OTPInput />} />
          <Route path="/link" element={<LinkDemo />} />
          <Route path="/mentions" element={<Mentions />} />
          <Route path="/markdown" element={<MarkdownDemo />} />
          <Route path="/pagination" element={<Pagination />} />
          <Route path="/radio" element={<Radio />} />
          <Route path="/rate" element={<Rate />} />
          <Route path="/segmented" element={<Segmented />} />
          <Route path="/select" element={<Select />} />
          <Route path="/slider" element={<Slider />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/qrcode" element={<QRCode />} />
          <Route path="/spinner" element={<Spinner />} />
          <Route path="/splitter" element={<Splitter />} />
          <Route path="/steps" element={<Steps />} />
          <Route path="/tabs" element={<Tabs />} />
          <Route path="/table" element={<Table />} />
          <Route path="/text" element={<TextDemo />} />
          <Route path="/time-picker" element={<TimePicker />} />
          <Route path="/popover" element={<Popover />} />
          <Route path="/tooltip" element={<Tooltip />} />
          <Route path="/tour" element={<Tour />} />
          <Route path="/transfer" element={<Transfer />} />
          <Route path="/tree-select" element={<TreeSelect />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/watermark" element={<Watermark />} />
          <Route path="/color-picker" element={<ColorPicker />} />
          <Route path="/timeline" element={<Timeline />} />
          <Route path="/skeleton" element={<Skeleton />} />
          <Route path="/skin-viewer" element={<SkinViewerDemo />} />
          <Route path="/statistic" element={<Statistic />} />
          <Route path="/result" element={<Result />} />
          <Route path="/empty" element={<Empty />} />
          <Route path="/descriptions" element={<Descriptions />} />
          <Route path="/image" element={<ImageDemo />} />
          <Route path="/drawer" element={<Drawer />} />
          <Route path="/form" element={<FormDemo />} />
          <Route path="/notification" element={<Notification />} />
          <Route path="/tree" element={<Tree />} />
          <Route path="/list" element={<ListDemo />} />
          <Route path="/loading-overlay" element={<LoadingOverlayDemo />} />
          <Route path="/snackbar" element={<SnackbarDemo />} />
          <Route path="/space" element={<SpaceDemo />} />
          <Route path="/layout" element={<LayoutDemo />} />
          <Route path="/masonry" element={<MasonryDemo />} />
          <Route path="/navigation" element={<NavigationDemo />} />
          <Route path="/rating-display" element={<RatingDisplayDemo />} />
          <Route path="/swatch-picker" element={<SwatchPickerDemo />} />
          <Route path="/switch" element={<Switch />} />
          <Route path="/popconfirm" element={<PopconfirmDemo />} />
          <Route path="/pull-to-refresh" element={<PullToRefreshDemo />} />
          <Route path="/toast" element={<ToastDemo />} />
          <Route path="/top-bar" element={<TopBarDemo />} />
          <Route path="/toolbar" element={<ToolbarDemo />} />
          <Route path="/bottom-bar" element={<BottomBarDemo />} />
          <Route path="/bottom-sheet" element={<BottomSheetDemo />} />
          <Route path="/chips" element={<ChipsDemo />} />
          <Route path="/glow-edge" element={<GlowEdgeDemo />} />
          <Route path="/flex" element={<FlexDemo />} />
          <Route path="/grid" element={<GridDemo />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
