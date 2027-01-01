/**
 * Breeze Design — barrel export.
 *
 * Import from "../breeze" (or "../../breeze" depending on depth):
 *   import { Button, Card, Badge, Text } from "../breeze";
 *
 * Migration path:
 *   1. Swap Fluent UI imports for Breeze equivalents one component at a time.
 *   2. Breeze components that still delegate to Fluent UI are marked with a
 *      comment in their source file. Replace the internals when ready.
 *   3. Once all call sites use Breeze components, the Fluent UI dependency
 *      can be removed.
 */

export { breeze } from "./tokens";
export { generateBrandRamp, generateColorScheme } from "./utils/colorUtils";
export type { BrandRamp, ColorScheme, ColorSchemeMode } from "./utils/colorUtils";
export type { BreezeThemeMode, BreezeResolvedTheme, BreezeWindowSize } from "./Provider";
export {
  BreezeProvider,
  useBreezeTheme,
  useBreezeWindowSize,
  BREEZE_BREAKPOINTS,
} from "./Provider";
export type { ButtonVariant, ButtonSize, ButtonIconPosition, ButtonProps, ButtonGroupProps } from "./Button";
export { Button, ButtonGroup } from "./Button";
export type { TopBarVariant, TopBarProps } from "./TopBar";
export { TopBar } from "./TopBar";
export type { LayoutSidebarMode, LayoutSidebarEdge, LayoutSidebarSpan, LayoutProps } from "./Layout";
export { Layout } from "./Layout";
export type { ClockView, ClockNumbers, ClockNest, ClockValue, ClockProps } from "./Clock";
export { Clock } from "./Clock";
export type { ToolbarDisplayMode, ToolbarSize, ToolbarItem, ToolbarProps } from "./Toolbar";
export { Toolbar } from "./Toolbar";
export type { PullToRefreshProps } from "./PullToRefresh";
export { PullToRefresh } from "./PullToRefresh";
export type { BottomBarItemMode, BottomBarItem, BottomBarVariant, BottomBarProps } from "./BottomBar";
export { BottomBar } from "./BottomBar";
export type { BottomSheetProps } from "./BottomSheet";
export { BottomSheet } from "./BottomSheet";
export type { CardProps } from "./Card";
export { Card } from "./Card";
export type { ChipsProps } from "./Chips";
export { Chips } from "./Chips";
export type { CodeBlockProps, CodeBlockVariant } from "./CodeBlock";
export { CodeBlock } from "./CodeBlock";
export type { TagVariant, TagProps } from "./Tag";
export { Tag } from "./Tag";
export type { TextVariant } from "./Text";
export { Text } from "./Text";
export type { InputProps, InputAppearance, InputSize, InputStatus } from "./Input";
export { Input } from "./Input";
export type { QueuedMessage, InputAIProps } from "./InputAI";
export type { SpinnerProps, SpinnerSize } from "./Spinner";
export { Spinner } from "./Spinner";
export type { LoadingOverlayProps } from "./LoadingOverlay";
export { LoadingOverlay } from "./LoadingOverlay";
export type { SkinViewerProps, SkinModel, SkinPose } from "./SkinViewer";
export { SkinViewer } from "./SkinViewer";
export type {
  ProgressType,
  ProgressStatus,
  ProgressStrokeLinecap,
  ProgressValuePosition,
  ProgressSegment,
  ProgressGradient,
  ProgressProps,
} from "./Progress";
export { Progress } from "./Progress";
export type { SegmentedOption, SegmentedProps } from "./Segmented";
export { Segmented } from "./Segmented";
export type { SliderProps, SliderSize, SliderVariant } from "./Slider";
export { Slider } from "./Slider";
export type { SwitchProps, SwitchSize } from "./Switch";
export { Switch } from "./Switch";
export type { PaginationProps } from "./Pagination";
export { Pagination } from "./Pagination";
export type { FabProps, FabVariant, FabGroupPlacement, FabGroupDirection, FabGroupProps, SpeedDialAction, SpeedDialProps } from "./Fab";
export { Fab, FabGroup, SpeedDial } from "./Fab";
export type { FlexDirection, FlexJustify, FlexAlign, FlexWrap, FlexGap, FlexProps } from "./Flex";
export { Flex } from "./Flex";
export type { GlowEdgeSide, GlowBeam, GlowEdgeProps } from "./GlowEdge";
export { GlowEdge } from "./GlowEdge";
export type { GridGap, GridItemAlign, GridTrackAlign, GridAutoFlow, GridProps } from "./Grid";
export { Grid } from "./Grid";
export type { MenuItem, MenuAction, MenuCheckItem, MenuDivider, MenuSubmenu, SubmenuTrigger } from "./Menu";
export { Menu } from "./Menu";
export type { MarkdownProps } from "./Markdown";
export { Markdown } from "./Markdown";
export type { MarkdownEditorProps, MarkdownTool, MarkdownViewMode } from "./MarkdownEditor";
export { MarkdownEditor } from "./MarkdownEditor";
export type { DropdownProps, DropdownTrigger, DropdownAppearance } from "./Dropdown";
export { Dropdown } from "./Dropdown";
export type { TooltipPlacement, TooltipProps } from "./Tooltip";
export { Tooltip } from "./Tooltip";
export type { PopoverPlacement, PopoverTriggerAction, PopoverProps } from "./Popover";
export { Popover } from "./Popover";
export type {
  TourPlacement,
  TourType,
  TourTarget,
  TourStep,
  TourProps,
} from "./Tour";
export { Tour } from "./Tour";
export type { DialogProps } from "./Dialog";
export { Dialog } from "./compat";
export {
  DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, DialogTrigger,
  TabList, Tab, Field, Label, Textarea, MessageBar, MessageBarBody, MessageBarTitle, MessageBarActions,
  Accordion, AccordionItem, AccordionHeader, AccordionPanel,
  RadioGroup, Checkbox,
} from "./compat";
export type { DialogOpenChangeData } from "./compat";
export { tokens } from "./compatTokens";
export type { AlertType, AlertProps } from "./Alert";
export { Alert } from "./Alert";
export type { QRCodeProps, QRCodeStatus, QRCodeErrorLevel } from "./QRCode";
export { QRCode } from "./QRCode";
export { encodeQr, byteCapacity, numDataCodewords } from "./qrEncode";
export type { QrErrorLevel, QrMatrix } from "./qrEncode";
export type { TabOption, TabItem, TabsType, TabPlacement, TabsSize, TabsIndicator, TabsMore, TabsProps } from "./Tabs";
export { Tabs } from "./Tabs";
export type { LinkTone, LinkProps } from "./Link";
export { Link } from "./Link";
export type { DividerOrientation, DividerVariant, DividerSpacing, DividerProps } from "./Divider";
export { Divider } from "./Divider";
export type { SpaceDirection, SpaceSize, SpaceAlign, SpaceProps } from "./Space";
export { Space } from "./Space";
export type { MasonryGap, MasonryColumns, MasonryProps } from "./Masonry";
export { Masonry } from "./Masonry";
export type { NavItem, NavigationProps } from "./Navigation";
export { Navigation } from "./Navigation";
export type { RatingDisplayProps } from "./RatingDisplay";
export { RatingDisplay } from "./RatingDisplay";
export type { SwatchSize, SwatchPickerProps } from "./SwatchPicker";
export { SwatchPicker } from "./SwatchPicker";
export type { PopconfirmOkType, PopconfirmProps } from "./Popconfirm";
export { Popconfirm } from "./Popconfirm";
export type { ChoiceSize, RadioProps } from "./Radio";
export { Radio } from "./compat";
export type { CheckboxProps } from "./Checkbox";

export type { BreadcrumbItem, BreadcrumbMenu, BreadcrumbProps } from "./Breadcrumb";
export { Breadcrumb } from "./Breadcrumb";
export type { AutoCompleteOption, AutoCompleteProps } from "./AutoComplete";
export { AutoComplete } from "./AutoComplete";
export type { CascaderOption, CascaderProps } from "./Cascader";
export { Cascader } from "./Cascader";
export type { SplitterProps, SplitterPanelProps, SplitterLayout, ShowCollapsibleIconMode } from "./Splitter";
export { Splitter as SplitterCompounded } from "./Splitter";
export { SplitterPanel as Splitter } from "./Splitter";
export type { AnchorProps, AnchorLinkItem, AnchorDirection } from "./Anchor";
export { Anchor } from "./Anchor";
export type { StepsProps, StepItem, StepStatus, StepsType, StepsOrientation, StepsTitlePlacement, StepsSize, StepsVariant, IconRenderInfo } from "./Steps";
export { Steps } from "./Steps";
export type { ContextMenuProps, ContextMenuDefaultLabels } from "./ContextMenu";
export { ContextMenu } from "./ContextMenu";
export type { MentionsOption, MentionsProps } from "./Mentions";
export { Mentions } from "./Mentions";
export type { InputNumberControls, InputNumberProps } from "./InputNumber";
export { InputNumber } from "./InputNumber";
export type { OTPInputProps, OTPSize, OTPStatus, OTPType, OTPChangeInfo, OTPInputRef } from "./OTPInput";
export { OTPInput } from "./OTPInput";
export type { SelectOption, SelectOptionGroup, SelectProps, SelectMode } from "./Select";
export { Select } from "./Select";
export type { TreeSelectNode, TreeSelectProps, TreeSelectSize, TreeSelectAppearance, TreeSelectStatus, ShowCheckedStrategy, LabelInValue } from "./TreeSelect";
export { TreeSelect } from "./TreeSelect";
export type { TransferItem, TransferDirection, TransferProps } from "./Transfer";
export { Transfer } from "./Transfer";
export type { DatePickerType, DatePickerSize, DatePickerAppearance, DatePickerStatus, DatePickerPreset, DatePickerProps, RangePickerProps } from "./DatePicker";
export { DatePicker } from "./DatePicker";
export type {
  CalendarSelectionMode,
  CalendarVariant,
  CalendarRange,
  CalendarCellContext,
  CalendarProps,
} from "./Calendar";
export { Calendar } from "./Calendar";
export type { CalendarPickerType, CalendarLayout, CalendarCellInfo, CalendarPanelProps } from "./CalendarPanel";
export { CalendarPanel, isSameDate, isDateDisabled } from "./CalendarPanel";
export { BreezeDate, breezeDate } from "./utils/dateUtils";
export type { BreezeDateUnit } from "./utils/dateUtils";
export type { TimePickerSize, TimePickerAppearance, TimePickerStatus, TimePickerPreset, DisabledTimeOptions, TimePickerProps, TimeRangePickerProps } from "./TimePicker";
export { TimePicker } from "./TimePicker";
export type { RateSize, RateCharacter, RateCharacterInfo, RateTooltipItem, RateProps } from "./Rate";
export { Rate } from "./Rate";
export type { UploadFile, UploadFileStatus, UploadChangeParam, UploadListType, ShowUploadListInterface, UploadProps } from "./Upload";
export { Upload } from "./Upload";
export type { AvatarShape, AvatarSize, AvatarProps, AvatarGroupMaxConfig, AvatarGroupProps } from "./Avatar";
export { Avatar } from "./Avatar";
export type { BadgeStatus, BadgeSize, BadgeProps, RibbonPlacement, RibbonPresetColor, RibbonProps } from "./Badge";
export { Badge } from "./Badge";
export type { CarouselPlacement, CarouselEffect, CarouselProps } from "./Carousel";
export { Carousel } from "./Carousel";
export type { CollapseItem, CollapseSize, CollapseProps } from "./Collapse";
export { Collapse } from "./Collapse";
export type { WatermarkProps } from "./Watermark";
export { Watermark } from "./Watermark";
export type { BreezeColor, BreezeColorFormat, BreezeColorValue, BreezeGradientStop, ColorPickerSize, ColorPickerAppearance, ColorPickerProps } from "./ColorPicker";
export { ColorPicker } from "./ColorPicker";
export { valueToCss, colorToCss, colorToHex, colorToRgbString, colorToHsbString, createColorValue, sampleGradient } from "./utils/colorMath";
export type { BreezeRgb, BreezeSolidValue, BreezeGradientValue, BreezeColorValueWithMethods } from "./utils/colorMath";
export type { TimelineStatus, TimelineMode, TimelineItem, TimelineProps } from "./Timeline";
export { Timeline } from "./Timeline";
export type { SkeletonShape, SkeletonProps } from "./Skeleton";
export { Skeleton, SkeletonCard, SkeletonList, SkeletonImage } from "./Skeleton";
export type { StatisticProps } from "./Statistic";
export { Statistic } from "./Statistic";
export type { ResultStatus, ResultAction, ResultProps } from "./Result";
export { Result } from "./Result";
export type { EmptyProps } from "./Empty";
export { Empty } from "./Empty";
export type { DescriptionsProps, DescriptionItemProps } from "./Descriptions";
export { Descriptions } from "./Descriptions";
export type { ImageProps, ImageLoadingType } from "./Image";
export { Image, PreviewOverlay } from "./Image";
export type { DrawerPlacement, DrawerProps } from "./Drawer";
export { Drawer } from "./Drawer";
export type { FormLayout, FormVariant, FormSize, FormTrigger, FormRule, FormProps, FormItemProps } from "./Form";
export { Form, FormItem, useFormContext } from "./Form";
export type { TreeNode, CheckState, TreeDragInfo, TreeProps } from "./Tree";
export { Tree } from "./Tree";
export type {
  TableColumn,
  TableColumnAlign,
  TableColumnFixed,
  TableSortOrder,
  TableSelectionMode,
  TableSize,
  TableRow,
  TableSortState,
  TableFilterState,
  TableFilterOption,
  TableEditableCellConfig,
  TableProps,
  TableLocale,
} from "./Table";
export { Table } from "./Table";
export type { ListItem, ListGroup, ListDragInfo, ListProps } from "./List";
export { List } from "./List";
export type { SnackbarType, SnackbarPlacement, SnackbarOptions, SnackbarApi, SnackbarProviderProps } from "./Snackbar";
export { SnackbarProvider, useSnackbar } from "./Snackbar";
export type { ToastType, ToastPlacement, ToastOptions, ToastApi, ToastProviderProps } from "./Toast";
export { ToastProvider, useToast } from "./Toast";
export type { NotificationType, NotificationPlacement, NotificationAction, NotificationOptions, NotificationApi, NotificationProviderProps } from "./Notification";
export { NotificationProvider, useNotification } from "./Notification";
export type { DndDropZone, DndDragCandidate, DndActiveDrag, DndDropTarget, DndDropInfo, DndProviderProps } from "./DndProvider";
export { DndProvider, useDndContext } from "./DndProvider";
export {
  ChevronRightRegular,
  ChevronDownRegular,
  ChevronLeftRegular,
  ChevronUpRegular,
  CheckmarkRegular,
  DismissRegular,
  MoreHorizontalRegular,
  AddRegular,
  ClipboardRegular,
  ClipboardPasteRegular,
  CutRegular,
  SelectAllOnRegular,
  ArrowUndoRegular,
  ArrowRedoRegular,
  ArrowResetRegular,
  SpinnerRegular,
  SearchRegular,
  StarFilled,
  PersonRegular,
  LinkRegular,
  ImageRegular,
  TableRegular,
  InfoRegular,
  LightbulbRegular,
  FlagRegular,
  WarningRegular,
  ErrorCircleRegular,
  InfoCircleRegular,
  CheckmarkCircleRegular,
  WarningCircleRegular,
  DismissCircleRegular,
} from "./icons";

// Framework-agnostic style engine and React adapter.
export * from "./style/index.ts";
export {
  makeStyles,
  makeResetStyles,
  makeStaticStyles,
  mergeClasses,
  keyframes,
  shorthands,
  configureEngine,
  createDOMRenderer,
  createSSRRenderer,
  registerPrecompiledStyles,
  RendererProvider,
  StyleDirectionProvider,
  useStyleRenderer,
} from "./style/react";

export * from "./icons-compat";
