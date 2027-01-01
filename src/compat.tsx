/**
 * Compatibility building blocks for applications migrating from Fluent UI.
 * These components are implemented with Breeze styling and primitives only.
 */
import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useId,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { Dialog as CoreDialog } from "./Dialog";
import { Input } from "./Input";
import { Button } from "./Button";
import { breeze } from "./tokens";
import { makeStyles } from "./style/react";
import { Checkbox as CoreCheckbox } from "./Checkbox";
import { Radio as CoreRadio } from "./Radio";
import { ChevronDownRegular, ChevronUpRegular } from "./icons";

const flexEnd: CSSProperties = { display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 8 };

// ── Dialog compound compatibility ─────────────────────────────────────

export interface DialogOpenChangeData {
  open: boolean;
  type?: string;
  reason?: string;
}

type DialogChangeHandler = ((open: boolean) => void) | ((event: unknown, data: DialogOpenChangeData) => void);

interface CompoundDialogProps {
  open: boolean;
  onOpenChange: DialogChangeHandler;
  children?: ReactNode;
  title?: ReactNode;
  footer?: ReactNode;
  width?: "sm" | "md" | "lg" | number;
  className?: string;
  style?: CSSProperties;
  modalType?: string;
  closable?: boolean;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
}

const DialogCloseContext = createContext<() => void>(() => {});

function findByType(nodes: ReactNode, type: unknown): ReactElement<any> | null {
  for (const child of Children.toArray(nodes)) {
    if (isValidElement(child)) {
      if (child.type === type) return child as ReactElement<any>;
      const props = child.props as { children?: ReactNode };
      const found = findByType(props.children, type);
      if (found) return found;
    }
  }
  return null;
}

function childOf(node: ReactElement<any> | null, type: unknown): ReactNode {
  if (!node) return null;
  const found = findByType(node.props.children, type);
  return found ? found.props.children : null;
}

export function Dialog(props: CompoundDialogProps) {
  const surface = findByType(props.children, DialogSurface);
  const emitChange = (open: boolean) => {
    const fn = props.onOpenChange as (...args: never[]) => void;
    if (fn.length >= 2) fn(undefined as never, { open } as never);
    else fn(open as never);
  };
  const bodyContent = (() => {
    if (!surface) return props.children;
    const body = findByType(surface.props.children, DialogBody);
    const content = childOf(body, DialogContent);
    const className = body ? String(body.props.className ?? "") : undefined;
    const onClick = surface.props.onClick as ((e: MouseEvent<HTMLDivElement>) => void) | undefined;
    return (
      <div className={className} onClick={onClick}>
        {content ?? (body ? body.props.children : null)}
      </div>
    );
  })();
  const title = surface ? childOf(surface, DialogTitle) : props.title;
  const actions = surface ? findByType(surface.props.children, DialogActions) : null;
  const footer = surface
    ? <div style={flexEnd}>{actions ? actions.props.children : null}</div>
    : props.footer;
  return (
    <DialogCloseContext.Provider value={() => emitChange(false)}>
      <CoreDialog
        open={props.open}
        onOpenChange={emitChange}
        title={title}
        footer={footer}
        width={props.width}
        className={props.className}
        style={props.style}
        closable={props.closable}
        closeOnBackdrop={props.closeOnBackdrop}
        closeOnEscape={props.closeOnEscape}
      >
        {bodyContent}
      </CoreDialog>
    </DialogCloseContext.Provider>
  );
}

interface SimpleBoxProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}
export function DialogSurface({ children, ...rest }: SimpleBoxProps) {
  return <div {...rest}>{children}</div>;
}
export function DialogBody({ children, ...rest }: SimpleBoxProps) {
  return <div {...rest}>{children}</div>;
}
export function DialogTitle({ children, ...rest }: SimpleBoxProps) {
  return <div {...rest}>{children}</div>;
}
export function DialogContent({ children, ...rest }: SimpleBoxProps) {
  return <div {...rest}>{children}</div>;
}
export function DialogActions({ children, style, ...rest }: SimpleBoxProps) {
  return <div {...rest} style={{ ...flexEnd, ...style }}>{children}</div>;
}
export function DialogTrigger({
  children,
  disableButtonEnhancement: _disableButtonEnhancement,
}: {
  children: ReactElement<any>;
  disableButtonEnhancement?: boolean;
}) {
  const close = useContext(DialogCloseContext);
  const props = children.props as { onClick?: (e: MouseEvent<HTMLElement>) => void };
  return cloneElement(children, {
    onClick: (e: MouseEvent<HTMLElement>) => {
      props.onClick?.(e);
      close();
    },
  });
}

// ── TabList / Tab compatibility ────────────────────────────────────────

interface TabContextValue {
  selected?: string | number;
  select: (value: string | number) => void;
}
const TabContext = createContext<TabContextValue>({ select: () => {} });
const useTabStyles = makeStyles({
  tab: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "6px",
    border: "none",
    backgroundColor: "transparent",
    color: breeze.color.text2,
    fontFamily: breeze.font.family,
    cursor: "pointer",
    borderRadius: breeze.radius.sm,
    whiteSpace: "nowrap",
    ":hover": { backgroundColor: breeze.color.cardHover, color: breeze.color.text },
  },
});

export function TabList({
  children,
  selectedValue,
  defaultSelectedValue,
  onTabSelect,
  vertical = false,
  size,
  className,
  style,
}: {
  children?: ReactNode;
  selectedValue?: string | number;
  defaultSelectedValue?: string | number;
  onTabSelect?: (event: unknown, data: { value: string | number }) => void;
  vertical?: boolean;
  size?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const [internal, setInternal] = useState<string | number | undefined>(defaultSelectedValue);
  const selected = selectedValue !== undefined ? selectedValue : internal;
  return (
    <TabContext.Provider
      value={{
        selected,
        select: (value) => {
          setInternal(value);
          onTabSelect?.(undefined, { value });
        },
      }}
    >
      <div
        className={className}
        role="tablist"
        aria-orientation={vertical ? "vertical" : "horizontal"}
        style={{ display: "flex", flexDirection: vertical ? "column" : "row", gap: 4, alignItems: vertical ? "stretch" : "center", ...style }}
      >
        {Children.map(children, (child) =>
          isValidElement(child)
            ? cloneElement(child as ReactElement<any>, { size })
            : child,
        )}
      </div>
    </TabContext.Provider>
  );
}

export function Tab({
  children,
  value,
  icon,
  disabled,
  className,
  size,
}: {
  children?: ReactNode;
  value: string | number;
  icon?: ReactNode;
  disabled?: boolean;
  className?: string;
  size?: string;
}) {
  const ctx = useContext(TabContext);
  const styles = useTabStyles();
  const active = ctx.selected === value;
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      disabled={disabled}
      className={`${styles.tab} ${className ?? ""}`}
      onClick={() => ctx.select(value)}
      style={{
        flexDirection: size ? "row" : "row",
        padding: size === "small" ? "5px 10px" : "7px 12px",
        fontSize: size === "small" ? 12 : 13,
        fontWeight: active ? 600 : 400,
        color: active ? breeze.color.brand : breeze.color.text2,
        backgroundColor: active ? breeze.color.brandSoft : "transparent",
      }}
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}

// ── Form helpers ───────────────────────────────────────────────────────

export function Field({
  label,
  hint,
  required,
  children,
  className,
  style,
}: {
  label?: ReactNode;
  hint?: ReactNode;
  required?: boolean;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={className} style={{ display: "flex", flexDirection: "column", gap: 6, ...style }}>
      {label ? <Label>{label}{required ? " *" : ""}</Label> : null}
      {children}
      {hint ? <span style={{ fontSize: 12, color: breeze.color.text3 }}>{hint}</span> : null}
    </div>
  );
}

export function Label({
  children,
  className,
  style,
  htmlFor,
}: {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  htmlFor?: string;
  fontWeight?: string | number;
}) {
  return <label htmlFor={htmlFor} className={className} style={{ fontSize: 13, fontWeight: 600, color: breeze.color.text, ...style }}>{children}</label>;
}

export function Textarea({
  value,
  onChange,
  placeholder,
  rows,
  className,
  disabled,
  style,
}: {
  value?: string;
  onChange?: (event: any, data: any) => void;
  placeholder?: string;
  rows?: number;
  className?: string;
  disabled?: boolean;
  style?: CSSProperties;
  appearance?: string;
  size?: string;
  resize?: string;
}) {
  return (
    <Input
      multiline
      rows={rows}
      value={value}
      placeholder={placeholder}
      className={className}
      disabled={disabled}
      style={style}
      onChange={(next: string) => {
        if (!onChange) return;
        if (onChange.length >= 2) onChange(undefined as never, { value: next } as never);
        else onChange(next as never, undefined);
      }}
    />
  );
}

// ── MessageBar / Alert compatibility ──────────────────────────────────

const intentColors: Record<string, { color: string; background: string }> = {
  info: { color: breeze.color.brand, background: breeze.color.brandSoft },
  success: { color: "var(--breeze-success)", background: "var(--breeze-success-soft)" },
  warning: { color: "var(--breeze-warning)", background: "var(--breeze-warning-soft)" },
  error: { color: breeze.color.danger, background: "var(--breeze-danger-soft)" },
};
export function MessageBar({
  children,
  intent = "info",
  className,
  style,
}: {
  children?: ReactNode;
  intent?: string;
  shape?: string;
  layout?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const c = intentColors[intent] ?? intentColors.info;
  return <div className={className} role="status" style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "10px 12px", borderRadius: breeze.radius.md, color: c.color, backgroundColor: c.background, ...style }}>{children}</div>;
}
export function MessageBarBody({ children, className }: { children?: ReactNode; className?: string }) {
  return <div className={className} style={{ flex: 1, color: breeze.color.text, lineHeight: 1.5 }}>{children}</div>;
}
export function MessageBarTitle({ children, className }: { children?: ReactNode; className?: string }) {
  return <div className={className} style={{ fontWeight: 600, color: breeze.color.text }}>{children}</div>;
}
export function MessageBarActions({ children, className }: { children?: ReactNode; className?: string }) {
  return <div className={className} style={{ display: "flex", gap: 6, flexShrink: 0 }}>{children}</div>;
}

// ── Accordion compatibility ───────────────────────────────────────────

const AccordionContext = createContext<{ open: Set<string>; toggle: (key: string) => void }>({ open: new Set(), toggle: () => {} });
const AccordionItemContext = createContext("");
export function Accordion({
  children,
  defaultOpenItems,
  multiple,
  className,
  style,
}: {
  children?: ReactNode;
  defaultOpenItems?: string[];
  multiple?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const [open, setOpen] = useState(() => new Set(defaultOpenItems ?? []));
  return (
    <AccordionContext.Provider
      value={{
        open,
        toggle: (key) => {
          const next = new Set(open);
          if (next.has(key)) next.delete(key);
          else {
            if (!multiple) next.clear();
            next.add(key);
          }
          setOpen(next);
        },
      }}
    >
      <div className={className} style={style}>{children}</div>
    </AccordionContext.Provider>
  );
}
export function AccordionItem({ value, children, className, containerAction }: { value: string; children?: ReactNode; className?: string; containerAction?: ReactNode }) {
  return <AccordionItemContext.Provider value={value}><div className={className}>{containerAction}{children}</div></AccordionItemContext.Provider>;
}
export function AccordionHeader({ children }: { children?: ReactNode }) {
  const key = useContext(AccordionItemContext);
  const ctx = useContext(AccordionContext);
  const isOpen = ctx.open.has(key);
  return (
    <Button variant="text" onClick={() => ctx.toggle(key)} style={{ width: "100%", justifyContent: "space-between" }} icon={isOpen ? <ChevronUpRegular /> : <ChevronDownRegular />} iconPosition="end">
      {children}
    </Button>
  );
}
export function AccordionPanel({ children }: { children?: ReactNode }) {
  const key = useContext(AccordionItemContext);
  const ctx = useContext(AccordionContext);
  return ctx.open.has(key) ? <div style={{ padding: "4px 8px 12px" }}>{children}</div> : null;
}

// ── Checkbox / Radio group compatibility ──────────────────────────────

export function Checkbox({
  checked,
  onChange,
  children,
  label,
  className,
  style,
  disabled,
}: {
  checked?: boolean;
  onChange?: (event: any, data: any) => void;
  children?: ReactNode;
  label?: ReactNode;
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
}) {
  return (
    <CoreCheckbox
      checked={checked}
      disabled={disabled}
      className={className}
      style={style}
      onChange={(e) => {
        if (!onChange) return;
        if (onChange.length >= 2) onChange(e as never, { checked: e.target.checked } as never);
        else onChange(e as never, undefined);
      }}
    >
      {children ?? label}
    </CoreCheckbox>
  );
}

interface RadioGroupContextValue {
  name: string;
  value?: string;
  change: (value: string) => void;
}
const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);
export function RadioGroup({
  children,
  value,
  onChange,
  layout = "vertical",
  className,
  style,
}: {
  children?: ReactNode;
  value?: string;
  onChange?: (event: unknown, data: { value: string }) => void;
  layout?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const autoName = useId();
  const ctx = useContext(RadioGroupContext);
  const group = ctx ?? {
    name: `radio-${autoName}`,
    value,
    change: (next: string) => onChange?.(undefined, { value: next }),
  };
  return (
    <RadioGroupContext.Provider value={group}>
      <div className={className} role="radiogroup" style={{ display: "flex", flexDirection: layout === "horizontal" ? "row" : "column", gap: 8, ...style }}>{children}</div>
    </RadioGroupContext.Provider>
  );
}
export function Radio({
  value,
  checked,
  onChange,
  label,
  children,
  className,
  style,
  disabled,
  name,
}: {
  value: string;
  name?: string;
  checked?: boolean;
  onChange?: (event: unknown) => void;
  label?: ReactNode;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
}) {
  const group = useContext(RadioGroupContext);
  const isChecked = checked !== undefined ? checked : group?.value === value;
  return (
    <CoreRadio
      name={name ?? group?.name ?? `radio-${value}`}
      value={value}
      checked={isChecked}
      disabled={disabled}
      className={className}
      style={style}
      onChange={(e) => {
        group?.change(value);
        onChange?.(e);
      }}
    >
      {children ?? label}
    </CoreRadio>
  );
}
