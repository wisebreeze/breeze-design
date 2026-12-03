/**
 * BreezeForm — data-entry form with validation and layout control.
 *
 * A controlled form container that holds field values, runs validators on
 * submit / blur / change, and renders each field with a label, required
 * marker, help text, and error message. Built to wrap native Breeze inputs
 * (Input, Select, Checkbox, Radio, etc.) without forcing a specific field
 * component — FormItem clones its child and injects value + onChange.
 *
 * Layouts:
 *   - vertical   : label above the control (default)
 *   - horizontal : label to the left, control to the right
 *   - inline     : label + control + error all on one row
 *
 * Validation:
 *   - `rules` per field: required, pattern (regex), min/max (length or
 *     numeric), validator (custom function), message.
 *   - Triggers: "submit" (default), "blur", "change".
 *   - `requiredMark` toggles the red asterisk (default "*").
 *
 * Whole-form control:
 *   - `disabled` disables every field via context.
 *   - `variant` / `size` propagate to compatible children through context
 *     (children that accept these props pick them up when FormItem clones
 *     them).
 *   - Built-in submit + reset buttons (toggle via `showSubmit` /
 *     `showReset`), with customisable labels.
 *
 * Dynamic fields:
 *   - `useFormContext()` exposes `addField`, `removeField`, `moveField` so
 *     callers can add / remove / reorder fields at runtime.
 *   - `draggable` on FormItem enables native HTML5 drag-and-drop reordering
 *     within the form; the form calls `onReorder` with the new field order.
 *
 * Label tooltip:
 *   - `tooltip` on FormItem renders a question-mark icon next to the label;
 *     hovering shows a Tooltip with the content, clicking fires `onTooltipClick`.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { Button } from "./Button";
import { Tooltip } from "./Tooltip";
import { InfoCircleRegular } from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export type FormLayout = "vertical" | "horizontal" | "inline";
export type FormVariant = "filled" | "outline" | "underline";
export type FormSize = "small" | "medium" | "large";
export type FormTrigger = "submit" | "blur" | "change";

export interface FormRule {
  required?: boolean;
  /** RegExp or string pattern; the field value must match. */
  pattern?: RegExp | string;
  /** Min length (string) or min value (number). */
  min?: number;
  /** Max length (string) or max value (number). */
  max?: number;
  /** Custom validator: returns an error string or undefined when valid. */
  validator?: (value: unknown, values: Record<string, unknown>) => string | undefined | Promise<string | undefined>;
  /** Override the auto-generated error message. */
  message?: string;
  /** When to run this rule. Default "submit". */
  trigger?: FormTrigger;
}

export interface FormItemProps {
  /** Field name — key into the form values object. */
  name: string;
  /** Label text. */
  label?: ReactNode;
  /** Help text shown below the control when there is no error. */
  help?: ReactNode;
  /** Validation rules. */
  rules?: FormRule[];
  /** Span this field across all columns in a multi-column form. */
  fullSpan?: boolean;
  /** Hide the label but keep its column space (horizontal layout). */
  noLabel?: boolean;
  /** Extra node rendered after the control (e.g. a suffix hint). */
  extra?: ReactNode;
  /** Tooltip content shown on hover of the question-mark icon next to the label. */
  tooltip?: ReactNode;
  /** Fired when the question-mark icon is clicked. */
  onTooltipClick?: () => void;
  /** Custom icon for the tooltip trigger. Defaults to an info circle. */
  tooltipIcon?: ReactNode;
  /** Enable drag-and-drop reordering for this item. */
  draggable?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export interface FormProps {
  /** Initial values; the form is controlled by internal state seeded from this. */
  initialValues?: Record<string, unknown>;
  /** Called with the full values object when validation passes on submit. */
  onFinish?: (values: Record<string, unknown>) => void;
  /** Called when validation fails on submit. */
  onFinishFailed?: (errors: Record<string, string>) => void;
  /** Field layout. Default "vertical". */
  layout?: FormLayout;
  /** Number of columns for the field grid. Default 1. */
  columns?: number;
  /** Label width for horizontal layout (px or CSS length). Default 100px. */
  labelWidth?: number | string;
  /** Disable every field in the form. */
  disabled?: boolean;
  /** Propagate this appearance to compatible children. */
  variant?: FormVariant;
  /** Propagate this size to compatible children. */
  size?: FormSize;
  /** Required mark string. Default "*". Set false to hide. */
  requiredMark?: ReactNode | false;
  /** Show the built-in submit button. Default false — render your own Button with type="submit" instead. */
  showSubmit?: boolean;
  /** Submit button label. Default "Submit". */
  submitText?: ReactNode;
  /** Show the built-in reset button. Default false — render your own Button with type="reset" instead. */
  showReset?: boolean;
  /** Reset button label. Default "Reset". */
  resetText?: ReactNode;
  /** Extra nodes rendered beside the action buttons. */
  actions?: ReactNode;
  /** Align the action row: left / center / right. Default "right". */
  actionsAlign?: "left" | "center" | "right";
  /** Called with the new field order after a drag-and-drop reorder. */
  onReorder?: (newOrder: string[]) => void;
  /** Auto-scroll to the first field with an error after a failed submit. Default false. */
  scrollToError?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

// ── Context ───────────────────────────────────────────────────────────

interface FormContextValue {
  values: Record<string, unknown>;
  errors: Record<string, string>;
  layout: FormLayout;
  labelWidth: number | string;
  disabled: boolean;
  variant?: FormVariant;
  size?: FormSize;
  requiredMark: ReactNode | false;
  registerField: (name: string, rules: FormRule[]) => void;
  setValue: (name: string, value: unknown) => void;
  validateField: (name: string, trigger: FormTrigger) => void;
  blurField: (name: string) => void;
  addField: (name: string, value?: unknown) => void;
  removeField: (name: string) => void;
  moveField: (from: number, to: number) => void;
  onDragStart: (e: React.PointerEvent, fieldName: string) => void;
}

const FormContext = createContext<FormContextValue | null>(null);

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    fontFamily: breeze.font.family,
  },
  grid: {
    display: "grid",
    gap: "16px",
  },
  itemVertical: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  itemHorizontal: {
    display: "flex",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: "12px",
  },
  itemInline: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
  },
  label: {
    display: "flex",
    alignItems: "center",
    gap: "4px",
    fontSize: breeze.text.sm,
    fontWeight: breeze.weight.medium,
    color: breeze.color.text2,
    flexShrink: 0,
  },
  labelVertical: {
    marginTop: "0",
  },
  labelHorizontal: {
    height: "32px",
    justifyContent: "flex-end",
  },
  labelInline: {
    height: "32px",
  },
  required: {
    color: breeze.color.danger,
    fontSize: breeze.text.sm,
    lineHeight: "1",
  },
  control: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
  controlInline: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap",
  },
  help: {
    fontSize: breeze.text.xs,
    color: breeze.color.text3,
    lineHeight: "1.4",
  },
  error: {
    fontSize: breeze.text.xs,
    color: breeze.color.danger,
    lineHeight: "1.4",
  },
  actions: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  tooltipIcon: {
    display: "inline-flex",
    alignItems: "center",
    marginLeft: "4px",
    color: breeze.color.text3,
    cursor: "help",
    fontSize: "14px",
    verticalAlign: "middle",
    ":hover": {
      color: breeze.color.text2,
    },
  },
  dragGhost: {
    position: "fixed",
    top: "0",
    left: "0",
    pointerEvents: "none",
    zIndex: 9999,
    opacity: "0.85",
    transform: "scale(0.98)",
    boxShadow: breeze.shadow.lg,
    borderRadius: breeze.radius.md,
    backgroundColor: breeze.color.card,
    padding: "8px 12px",
    fontSize: breeze.text.sm,
    color: breeze.color.text,
  },
  dragIndicator: {
    height: "2px",
    backgroundColor: breeze.color.brand,
    borderRadius: "1px",
    margin: "2px 0",
    opacity: "0",
    transition: "opacity 120ms",
  },
  dragIndicatorActive: {
    opacity: "1",
  },
});

// ── FormItem ──────────────────────────────────────────────────────────

export function FormItem({
  name,
  label,
  help,
  rules,
  fullSpan,
  noLabel,
  extra,
  tooltip,
  onTooltipClick,
  tooltipIcon,
  draggable,
  className,
  style,
  children,
}: FormItemProps) {
  const ctx = useContext(FormContext);
  const styles = useStyles();
  if (!ctx) throw new Error("FormItem must be used inside a <Form>");

  // Register this field's rules so the form can validate on submit/blur/change.
  useEffect(() => {
    ctx.registerField(name, rules ?? []);
  }, [name, rules, ctx]);

  const error = ctx.errors[name];
  const value = ctx.values[name];
  const isRequired = rules?.some((r) => r.required);

  // Clone the child to inject value + onChange so any Breeze input works.
  const child = children as React.ReactElement<{
    value?: unknown;
    onChange?: (e: unknown) => void;
    onBlur?: (e: unknown) => void;
    checked?: unknown;
    disabled?: boolean;
    status?: string;
    appearance?: string;
    size?: string;
  }>;

  const injected = child
    ? {
        ...child.props,
        value: child.props.value !== undefined ? child.props.value : value,
        checked: child.props.checked !== undefined ? child.props.checked : value,
        onChange: (e: unknown) => {
          // Support both event targets and raw values.
          const raw =
            e && typeof e === "object" && "target" in e
              ? (e as { target: { value: unknown; checked?: unknown; type?: string } }).target
              : null;
          const next = raw
            ? raw.type === "checkbox"
              ? raw.checked
              : raw.value
            : e;
          ctx.setValue(name, next);
          ctx.validateField(name, "change");
          child.props.onChange?.(e);
        },
        onBlur: (e: unknown) => {
          ctx.blurField(name);
          child.props.onBlur?.(e);
        },
        disabled: child.props.disabled ?? ctx.disabled,
        status: error ? "error" : child.props.status,
        appearance: child.props.appearance ?? ctx.variant,
        size: child.props.size ?? ctx.size,
      }
    : null;

  const layoutClass =
    ctx.layout === "horizontal"
      ? styles.itemHorizontal
      : ctx.layout === "inline"
        ? styles.itemInline
        : styles.itemVertical;

  const labelClass =
    ctx.layout === "horizontal"
      ? styles.labelHorizontal
      : ctx.layout === "inline"
        ? styles.labelInline
        : styles.labelVertical;

  const gridStyle: CSSProperties | undefined =
    fullSpan ? { gridColumn: "1 / -1" } : undefined;

  // Tooltip icon next to the label.
  const tooltipNode = tooltip !== undefined && (
    <Tooltip content={tooltip}>
      <span
        className={styles.tooltipIcon}
        onClick={onTooltipClick}
        role={onTooltipClick ? "button" : undefined}
        tabIndex={onTooltipClick ? 0 : undefined}
      >
        {tooltipIcon ?? <InfoCircleRegular />}
      </span>
    </Tooltip>
  );

  return (
    <div
      className={[layoutClass, className].filter(Boolean).join(" ")}
      style={{ ...gridStyle, ...style }}
      data-form-field={name}
      onPointerDown={draggable ? (e) => ctx.onDragStart(e, name) : undefined}
    >
      {label !== undefined && !noLabel && (
        <label className={[styles.label, labelClass].join(" ")} style={{ width: ctx.layout === "vertical" ? undefined : ctx.labelWidth }}>
          {isRequired && ctx.requiredMark !== false && (
            <span className={styles.required}>{ctx.requiredMark}</span>
          )}
          {label}
          {tooltipNode}
        </label>
      )}
      {noLabel && ctx.layout !== "vertical" && (
        <span style={{ width: ctx.labelWidth, flexShrink: 0 }} />
      )}
      <div className={ctx.layout === "inline" ? styles.controlInline : styles.control}>
        {injected && <child.type {...injected} />}
        {extra}
        {error ? (
          <div className={styles.error}>{error}</div>
        ) : help ? (
          <div className={styles.help}>{help}</div>
        ) : null}
      </div>
    </div>
  );
}

// ── Form ──────────────────────────────────────────────────────────────

export function Form({
  initialValues = {},
  onFinish,
  onFinishFailed,
  layout = "vertical",
  columns = 1,
  labelWidth = 100,
  disabled = false,
  variant,
  size,
  requiredMark = "*",
  showSubmit = false,
  submitText = "Submit",
  showReset = false,
  resetText = "Reset",
  actions,
  actionsAlign = "right",
  onReorder,
  scrollToError = false,
  className,
  style,
  children,
}: FormProps) {
  const styles = useStyles();
  const [values, setValues] = useState<Record<string, unknown>>(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const fieldsRef = useRef<Set<string>>(new Set());
  // Rules registry: FormItem registers its rules here so the form can
  // validate on submit / blur / change.
  const rulesMap = useRef<Map<string, FormRule[]>>(new Map());

  const setValue = useCallback((name: string, value: unknown) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  }, []);

  const registerField = useCallback((name: string, rules: FormRule[]) => {
    fieldsRef.current.add(name);
    rulesMap.current.set(name, rules);
  }, []);

  const runRule = useCallback(
    async (rule: FormRule, val: unknown, allValues: Record<string, unknown>): Promise<string | undefined> => {
      if (rule.required) {
        const empty =
          val === undefined ||
          val === null ||
          val === "" ||
          (Array.isArray(val) && val.length === 0);
        if (empty) return rule.message ?? "This field is required";
      }
      if (rule.pattern !== undefined && val !== undefined && val !== null && val !== "") {
        const re = typeof rule.pattern === "string" ? new RegExp(rule.pattern) : rule.pattern;
        if (!re.test(String(val))) return rule.message ?? "Invalid format";
      }
      if (rule.min !== undefined && val !== undefined && val !== null && val !== "") {
        if (typeof val === "string" && val.length < rule.min)
          return rule.message ?? `At least ${rule.min} characters`;
        if (typeof val === "number" && val < rule.min)
          return rule.message ?? `Must be ≥ ${rule.min}`;
      }
      if (rule.max !== undefined && val !== undefined && val !== null && val !== "") {
        if (typeof val === "string" && val.length > rule.max)
          return rule.message ?? `At most ${rule.max} characters`;
        if (typeof val === "number" && val > rule.max)
          return rule.message ?? `Must be ≤ ${rule.max}`;
      }
      if (rule.validator) return rule.validator(val, allValues);
      return undefined;
    },
    [],
  );

  const validateField = useCallback(
    (name: string, trigger: FormTrigger) => {
      // Find rules for this field from the registered FormItem children.
      // We store rules on a ref map populated during render of FormItem.
      const fieldRules = rulesMap.current.get(name);
      if (!fieldRules) return;
      const val = values[name];
      Promise.all(
        fieldRules
          .filter((r) => (r.trigger ?? "submit") === trigger)
          .map((r) => runRule(r, val, values)),
      ).then((results) => {
        const err = results.find((r) => r !== undefined);
        setErrors((prev) => {
          if (err) return { ...prev, [name]: err! };
          const next = { ...prev };
          delete next[name];
          return next;
        });
      });
    },
    [values, runRule],
  );

  const blurField = useCallback(
    (name: string) => {
      validateField(name, "blur");
    },
    [validateField],
  );

  // ── Dynamic field operations ──
  const addField = useCallback((name: string, value?: unknown) => {
    fieldsRef.current.add(name);
    setValues((prev) => (name in prev ? prev : { ...prev, [name]: value }));
  }, []);

  const removeField = useCallback((name: string) => {
    fieldsRef.current.delete(name);
    rulesMap.current.delete(name);
    setValues((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
    setErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }, []);

  const moveField = useCallback((from: number, to: number) => {
    // Reorder is handled by the parent via onReorder callback; the form
    // itself only tracks values/errors, not DOM order. We expose this so
    // callers can programmatically reorder.
    onReorderRef.current?.(getFieldOrder());
  }, []);

  // ── Pointer-based drag-and-drop reordering ──
  // Uses Pointer Events so it works with mouse, touch, and pen alike.
  const dragState = useRef<{
    fieldName: string;
    pointerId: number;
    startX: number;
    startY: number;
    ghost: HTMLDivElement | null;
    active: boolean;
  } | null>(null);

  const onDragStart = useCallback((e: React.PointerEvent, fieldName: string) => {
    // Only start on primary button.
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragState.current = {
      fieldName,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      ghost: null,
      active: false,
    };
    // Capture so we keep getting move events even outside the element.
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }, []);

  // Track onReorder in a ref so the drag handlers don't need to re-bind.
  const onReorderRef = useRef(onReorder);
  useEffect(() => {
    onReorderRef.current = onReorder;
  }, [onReorder]);

  // Collect the current field order from the DOM (data-form-field attributes).
  const getFieldOrder = useCallback(() => {
    const formEl = formRef.current;
    if (!formEl) return [];
    const els = formEl.querySelectorAll<HTMLElement>("[data-form-field]");
    return Array.from(els).map((el) => el.dataset.formField!);
  }, []);

  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const ds = dragState.current;
      if (!ds || e.pointerId !== ds.pointerId) return;
      const dx = e.clientX - ds.startX;
      const dy = e.clientY - ds.startY;
      // Activate after a small threshold so a plain click doesn't trigger drag.
      if (!ds.active && Math.hypot(dx, dy) > 6) {
        ds.active = true;
        // Create a ghost element following the pointer.
        const ghost = document.createElement("div");
        ghost.className = "breeze-form-drag-ghost";
        const sourceEl = formRef.current?.querySelector<HTMLElement>(
          `[data-form-field="${ds.fieldName}"]`,
        );
        if (sourceEl) {
          ghost.textContent = sourceEl.textContent || ds.fieldName;
        }
        ghost.style.position = "fixed";
        ghost.style.top = "0";
        ghost.style.left = "0";
        ghost.style.pointerEvents = "none";
        ghost.style.zIndex = "9999";
        ghost.style.opacity = "0.9";
        ghost.style.transform = "translate(-50%, -50%) scale(0.98)";
        ghost.style.boxShadow = "var(--breeze-shadow-lg)";
        ghost.style.borderRadius = "var(--breeze-radius-md)";
        ghost.style.backgroundColor = "var(--breeze-card)";
        ghost.style.padding = "8px 14px";
        ghost.style.fontSize = "14px";
        ghost.style.color = "var(--breeze-text)";
        ghost.style.maxWidth = "300px";
        ghost.style.whiteSpace = "nowrap";
        ghost.style.overflow = "hidden";
        ghost.style.textOverflow = "ellipsis";
        document.body.appendChild(ghost);
        ds.ghost = ghost;
        // Dim the source.
        const src = formRef.current?.querySelector<HTMLElement>(
          `[data-form-field="${ds.fieldName}"]`,
        );
        if (src) src.style.opacity = "0.35";
      }
      if (ds.active && ds.ghost) {
        ds.ghost.style.left = `${e.clientX}px`;
        ds.ghost.style.top = `${e.clientY}px`;
        // Hit-test: find the field under the pointer.
        const els = formRef.current?.querySelectorAll<HTMLElement>(
          "[data-form-field]",
        );
        if (els) {
          let targetName: string | null = null;
          let insertBefore = false;
          for (const el of els) {
            const rect = el.getBoundingClientRect();
            if (
              e.clientY >= rect.top &&
              e.clientY <= rect.bottom
            ) {
              targetName = el.dataset.formField!;
              insertBefore = e.clientY < rect.top + rect.height / 2;
              break;
            }
          }
          // Visual feedback: show an insertion indicator.
          els.forEach((el) => {
            el.style.borderTop = "";
            el.style.borderBottom = "";
          });
          if (targetName && targetName !== ds.fieldName) {
            const targetEl = formRef.current?.querySelector<HTMLElement>(
              `[data-form-field="${targetName}"]`,
            );
            if (targetEl) {
              targetEl.style.borderTop = insertBefore
                ? "2px solid var(--breeze-brand)"
                : "";
              targetEl.style.borderBottom = !insertBefore
                ? "2px solid var(--breeze-brand)"
                : "";
            }
          }
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const ds = dragState.current;
      if (!ds || e.pointerId !== ds.pointerId) return;
      if (ds.active) {
        // Determine the target field and position.
        const els = formRef.current?.querySelectorAll<HTMLElement>(
          "[data-form-field]",
        );
        if (els) {
          const order = Array.from(els).map((el) => el.dataset.formField!);
          const fromIdx = order.indexOf(ds.fieldName);
          let toIdx = order.length - 1;
          let insertBefore = false;
          for (let i = 0; i < els.length; i++) {
            const rect = els[i].getBoundingClientRect();
            if (
              e.clientY >= rect.top &&
              e.clientY <= rect.bottom
            ) {
              toIdx = i;
              insertBefore = e.clientY < rect.top + rect.height / 2;
              break;
            }
          }
          // Compute the new order.
          const newOrder = order.filter((n) => n !== ds.fieldName);
          let insertAt = toIdx;
          if (fromIdx < toIdx) insertAt = toIdx - 1;
          if (!insertBefore) insertAt = insertAt + 1;
          insertAt = Math.max(0, Math.min(insertAt, newOrder.length));
          newOrder.splice(insertAt, 0, ds.fieldName);
          // Clean up visual styles.
          els.forEach((el) => {
            el.style.borderTop = "";
            el.style.borderBottom = "";
            el.style.opacity = "";
          });
          if (fromIdx !== toIdx || !insertBefore) {
            onReorderRef.current?.(newOrder);
          }
        }
      }
      // Clean up ghost.
      if (ds.ghost) {
        ds.ghost.remove();
      }
      const src = formRef.current?.querySelector<HTMLElement>(
        `[data-form-field="${ds.fieldName}"]`,
      );
      if (src) src.style.opacity = "";
      dragState.current = null;
    };

    const onPointerCancel = (e: PointerEvent) => {
      const ds = dragState.current;
      if (!ds || e.pointerId !== ds.pointerId) return;
      if (ds.ghost) ds.ghost.remove();
      const els = formRef.current?.querySelectorAll<HTMLElement>(
        "[data-form-field]",
      );
      els?.forEach((el) => {
        el.style.borderTop = "";
        el.style.borderBottom = "";
        el.style.opacity = "";
      });
      dragState.current = null;
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
    };
  }, []);

  const ctxValue = useMemo<FormContextValue>(
    () => ({
      values,
      errors,
      layout,
      labelWidth,
      disabled,
      variant,
      size,
      requiredMark,
      registerField,
      setValue,
      validateField,
      blurField,
      addField,
      removeField,
      moveField,
      onDragStart,
    }),
    [values, errors, layout, labelWidth, disabled, variant, size, requiredMark, registerField, setValue, validateField, blurField, addField, removeField, moveField, onDragStart],
  );

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      // Run all rules with trigger "submit" (or no trigger).
      const allErrors: Record<string, string> = {};
      await Promise.all(
        Array.from(rulesMap.current.entries()).map(async ([name, fieldRules]) => {
          const val = values[name];
          const results = await Promise.all(
            fieldRules
              .filter((r) => (r.trigger ?? "submit") === "submit")
              .map((r) => runRule(r, val, values)),
          );
          const err = results.find((r) => r !== undefined);
          if (err) allErrors[name] = err!;
        }),
      );
      setErrors(allErrors);
      if (Object.keys(allErrors).length > 0) {
        // Auto-scroll to the first error field in DOM order.
        if (scrollToError && formRef.current) {
          const els = formRef.current.querySelectorAll<HTMLElement>("[data-form-field]");
          for (const el of els) {
            const fieldName = el.dataset.formField!;
            if (allErrors[fieldName]) {
              el.scrollIntoView({ behavior: "smooth", block: "center" });
              break;
            }
          }
        }
        onFinishFailed?.(allErrors);
      } else {
        onFinish?.(values);
      }
    },
    [values, runRule, onFinish, onFinishFailed, scrollToError],
  );

  const handleReset = useCallback(() => {
    setValues(initialValues);
    setErrors({});
  }, [initialValues]);

  const gridStyle: CSSProperties =
    columns > 1
      ? { display: "grid", gridTemplateColumns: `repeat(${columns}, 1fr)`, gap: "16px" }
      : { display: "flex", flexDirection: "column", gap: "16px" };

  // Wrap children to collect rules from FormItem.
  const collectRules = (node: ReactNode): ReactNode => {
    return node;
  };

  return (
    <FormContext.Provider value={ctxValue}>
      <form
        ref={formRef}
        className={[styles.root, className].filter(Boolean).join(" ")}
        style={style}
        onSubmit={handleSubmit}
      >
        <div style={gridStyle}>
          {children}
        </div>
        {(showSubmit || showReset || actions) && (
          <div
            className={styles.actions}
            style={{
              justifyContent:
                actionsAlign === "left" ? "flex-start"
                : actionsAlign === "center" ? "center"
                : "flex-end",
            }}
          >
            {actions}
            {showReset && (
              <Button type="button" variant="default" onClick={handleReset} disabled={disabled}>
                {resetText}
              </Button>
            )}
            {showSubmit && (
              <Button type="submit" variant="primary" disabled={disabled}>
                {submitText}
              </Button>
            )}
          </div>
        )}
      </form>
    </FormContext.Provider>
  );
}

// ── Hook: access form context from outside FormItem ───────────────────

export function useFormContext() {
  const ctx = useContext(FormContext);
  if (!ctx) throw new Error("useFormContext must be used inside a <Form>");
  return ctx;
}
