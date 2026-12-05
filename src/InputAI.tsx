/**
 * BreezeInput.AI — AI chat-style input with a bottom control bar.
 *
 * A multi-line textarea with a footer row of custom controls. Designed for
 * chat / AI prompt inputs where the user expects:
 *   - A "+" button (left) that opens a menu (attach files, pick mode, etc.)
 *   - A send button (right) that submits the text
 *   - Any other custom controls in between
 *
 * The footer is fully customizable via the `footer` prop — pass any
 * ReactNode. For convenience, `leading` and `trailing` props place
 * content at the left and right ends of the footer.
 *
 * Layout:
 *   ┌─────────────────────────────────┐
 *   │ <textarea> (auto-grows)          │
 *   │                                 │
 *   ├─────────────────────────────────┤
 *   │ [+] ............... [send btn]  │  ← footer (custom controls)
 *   └─────────────────────────────────┘
 *
 * Usage:
 *   <Input.AI
 *     placeholder="Ask anything..."
 *     leading={<Dropdown items={[...]} trigger="click">...</Dropdown>}
 *     trailing={<Button variant="primary" icon={<SendIcon />} onClick={send} />}
 *     onSubmit={(value) => send(value)}
 *   />
 *
 * Or fully custom footer:
 *   <Input.AI footer={<MyToolbar />} />
 */

import {
  forwardRef,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type TextareaHTMLAttributes,
  type ReactNode,
  type KeyboardEvent,
} from "react";
import { makeStyles, shorthands } from "@griffel/react";
import { breeze } from "./tokens";

/** A message waiting in the send queue. */
export interface QueuedMessage {
  id: string;
  text: string;
}

export interface InputAIProps
  extends Omit<
    TextareaHTMLAttributes<HTMLTextAreaElement>,
    | "onChange" | "size" | "value" | "disabled" | "className" | "style"
    | "rows" | "placeholder" | "onSubmit"
  > {
  /** Current value (controlled). */
  value?: string;
  /** Fired with the new string value on every change. */
  onChange?: (value: string) => void;
  /** Fired on Enter (without Shift). The current value is passed. */
  onSubmit?: (value: string) => void;
  /** Minimum rows for the textarea. Default 1. */
  minRows?: number;
  /** Maximum rows before scrolling. Default 8. */
  maxRows?: number;
  /** Auto-grow to fit content. Default true. */
  autoSize?: boolean;
  /** Controls at the left end of the footer (e.g. a "+" menu). */
  leading?: ReactNode;
  /** Controls inserted between the "+" button and the trailing side (e.g. a model selector). */
  leadingExtra?: ReactNode;
  /** Optional content rendered between the textarea and the footer
   *  (e.g. attachment chips). Hidden when empty. */
  attachments?: ReactNode;
  /** Controls at the right end of the footer (e.g. a send button). */
  trailing?: ReactNode;
  /** Controls inserted between the leading side and the send button (e.g. extra actions). */
  trailingExtra?: ReactNode;
  /** Fully custom footer. Overrides leading/trailing. */
  footer?: ReactNode;
  /** Visual variant. Default "outline". */
  variant?: "outline" | "filled";
  /** Disabled state. */
  disabled?: boolean;
  /** When true and the input is empty, a stop button replaces the send button. */
  sending?: boolean;
  /** Called when the stop button is clicked. */
  onStop?: () => void;
  /** Queued messages waiting to be sent (shown as chips above the textarea).
   *  Each item has an id, text, and optional attachments snapshot. */
  queue?: QueuedMessage[];
  /** Add a message to the queue (called when the user submits while sending). */
  onQueueAdd?: (text: string) => void;
  /** Remove a queued message by id (called when the user clicks the × on a chip). */
  onQueueRemove?: (id: string) => void;
  /** Edit a queued message: restore it to the input box and remove from queue. */
  onQueueEdit?: (id: string) => void;
  /** Send the first queued message immediately (skip waiting for current send to finish). */
  onQueueSendNow?: () => void;
  /** Placeholder text. */
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
}

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    minWidth: "0",
    borderRadius: breeze.radius.lg,
    overflow: "hidden",
    cursor: "text",
    transitionProperty: "border-color, box-shadow, background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
  },
  // ── Variants ──────────────────────────────────────────────────────────
  outline: {
    border: `1px solid ${breeze.color.stroke}`,
    backgroundColor: breeze.color.surface,
    ":hover": { border: `1px solid ${breeze.color.brand}` },
    ":focus-within": {
      border: `1px solid ${breeze.color.brand}`,
      boxShadow: `0 0 0 2px ${breeze.color.brandSoft}`,
    },
  },
  filled: {
    border: `1px solid transparent`,
    backgroundColor: breeze.color.surface2,
    ":hover": {
      backgroundColor: breeze.color.surface,
      border: `1px solid ${breeze.color.brand}`,
    },
    ":focus-within": {
      backgroundColor: breeze.color.surface,
      border: `1px solid ${breeze.color.brand}`,
      boxShadow: `0 0 0 2px ${breeze.color.brandSoft}`,
    },
  },
  // ── Textarea ──────────────────────────────────────────────────────────
  textarea: {
    width: "100%",
    border: "none",
    outline: "none",
    backgroundColor: "transparent",
    color: breeze.color.text,
    fontFamily: breeze.font.family,
    fontSize: breeze.text.sm,
    lineHeight: "22px",
    resize: "none",
    overflowY: "auto",
    overflowX: "hidden",
    scrollbarWidth: "thin",
    scrollbarColor: `${breeze.color.stroke} transparent`,
    padding: "12px 14px 4px 14px",
    "::placeholder": { color: breeze.color.text3, userSelect: "none" },
    "::-webkit-scrollbar": { width: "6px", background: "transparent" },
    "::-webkit-scrollbar-thumb": {
      backgroundColor: breeze.color.stroke,
      borderRadius: "3px",
    },
    "::-webkit-scrollbar-track": { background: "transparent" },
    "::-webkit-scrollbar-button": { display: "none", height: "0", width: "0" },
  },
  // ── Footer ────────────────────────────────────────────────────────────
  footer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "8px",
    padding: "6px 8px 6px 8px",
    flexShrink: 0,
  },
  // ── Attachments slot (between textarea and footer) ──
  attachmentsContainer: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "6px",
    padding: "0 8px",
    flexShrink: 0,
  },
  footerSide: {
    display: "flex",
    alignItems: "center",
    gap: "4px",
  },
  // ── Default "+" button ────────────────────────────────────────────────
  addBtn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "32px",
    height: "32px",
    border: "none",
    borderRadius: breeze.radius.full,
    backgroundColor: "transparent",
    color: breeze.color.text3,
    cursor: "pointer",
    flexShrink: 0,
    transitionProperty: "background-color, color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": {
      backgroundColor: breeze.color.cardHover,
      color: breeze.color.text,
    },
  },
  // ── Default send button ───────────────────────────────────────────────
  sendBtn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "32px",
    height: "32px",
    border: "none",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.brand,
    color: breeze.color.textOnBrand,
    cursor: "pointer",
    flexShrink: 0,
    transitionProperty: "background-color, transform, opacity",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": { backgroundColor: breeze.color.brandHover },
    ":active": { transform: "scale(0.92)" },
    ":disabled": {
      backgroundColor: breeze.color.stroke,
      color: breeze.color.text3,
      cursor: "not-allowed",
      transform: "none",
    },
  },
  sendBtnDisabled: {
    backgroundColor: breeze.color.stroke,
    color: breeze.color.text3,
    cursor: "not-allowed",
  },
  // ── Stop button (shown when sending && input empty) ──────────────────
  stopBtn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "32px",
    height: "32px",
    border: "none",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.cardHover,
    color: breeze.color.text,
    cursor: "pointer",
    flexShrink: 0,
    transitionProperty: "background-color, transform",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": { backgroundColor: breeze.color.stroke },
    ":active": { transform: "scale(0.92)" },
  },
  // ── Queue button (shown when sending && input has value) ─────────────
  // Replaces the send button while a message is in flight. Clicking it
  // adds the current input to the queue instead of sending immediately.
  queueBtn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "32px",
    height: "32px",
    border: "none",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.brand,
    color: "#fff",
    cursor: "pointer",
    flexShrink: 0,
    transitionProperty: "background-color, transform",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    ":hover": { backgroundColor: breeze.color.brandHover },
    ":active": { transform: "scale(0.92)" },
  },
  // ── Queue chips (messages waiting to be sent) ────────────────────────
  queueContainer: {
    display: "flex",
    flexDirection: "column",
    ...shorthands.gap("4px"),
    ...shorthands.padding("8px", "12px", "0", "12px"),
  },
  queueChip: {
    display: "flex",
    alignItems: "center",
    ...shorthands.gap("8px"),
    ...shorthands.padding("6px", "10px"),
    borderRadius: breeze.radius.md,
    backgroundColor: breeze.color.surface2,
    border: `1px solid ${breeze.color.stroke}`,
    fontSize: "13px",
    color: breeze.color.text2,
    cursor: "default",
  },
  queueChipIndex: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "18px",
    height: "18px",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.brandSoft,
    color: breeze.color.brand,
    fontSize: "11px",
    fontWeight: 600,
    flexShrink: 0,
  },
  queueChipText: {
    flex: "1",
    minWidth: "0",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  queueChipBtn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "20px",
    height: "20px",
    border: "none",
    borderRadius: breeze.radius.sm,
    backgroundColor: "transparent",
    color: breeze.color.text3,
    cursor: "pointer",
    flexShrink: 0,
    ":hover": {
      backgroundColor: breeze.color.cardHover,
      color: breeze.color.text,
    },
  },
});

// MD3 Material Symbols icon paths.
const AddIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5z" fill="currentColor"/>
  </svg>
);

const SendIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <path d="M3.4 20.4l17.45-7.48a1 1 0 0 0 0-1.84L3.4 3.6a.993.993 0 0 0-1.39.91L2 9.12c0 .5.37.93.87.99L17 12 2.87 13.88c-.5.07-.87.5-.87 1l.01 4.61c0 .71.73 1.2 1.39.91z" fill="currentColor"/>
  </svg>
);

const StopIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>
  </svg>
);

// Queue icon: a stack of horizontal lines (like a list waiting to be processed).
const QueueIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M4 6h12v2H4V6zm0 5h12v2H4v-2zm0 5h8v2H4v-2zm14-3l4 3-4 3v-6z" fill="currentColor"/>
  </svg>
);

// Edit icon (pencil) for the "return to editor" action on a queue chip.
const EditIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
    <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" fill="currentColor"/>
  </svg>
);

// Close icon (×) for removing a queue chip.
const CloseIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
    <path d="M18.3 5.71L12 12.01l-6.3-6.3-1.41 1.41L10.59 13.42 4.29 19.71l1.41 1.41L12 14.83l6.3 6.29 1.41-1.41-6.3-6.29 6.3-6.29-1.41-1.42z" fill="currentColor"/>
  </svg>
);

export const InputAI = forwardRef<HTMLTextAreaElement, InputAIProps>(function InputAI(
  {
    placeholder,
    value,
    onChange,
    onSubmit,
    minRows = 1,
    maxRows = 8,
    autoSize = true,
    leading,
    leadingExtra,
    trailing,
    trailingExtra,
    attachments,
    footer,
    variant = "outline",
    disabled = false,
    sending = false,
    onStop,
    queue,
    onQueueAdd,
    onQueueRemove,
    onQueueEdit,
    onQueueSendNow: _onQueueSendNow,
    className,
    style,
    ...rest
  },
  ref,
) {
  const styles = useStyles();
  const innerRef = useRef<HTMLTextAreaElement | null>(null);
  const [height, setHeight] = useState<number | undefined>(undefined);

  const setRefs = useCallback(
    (el: HTMLTextAreaElement | null) => {
      innerRef.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref) (ref as React.MutableRefObject<HTMLTextAreaElement | null>).current = el;
    },
    [ref],
  );

  // Auto-grow: measure scrollHeight and clamp to [minRows, maxRows].
  //
  // The height is applied directly to the DOM element immediately after
  // measuring — not only via setHeight. This is critical: when content
  // exceeds maxRows, the clamped height equals the previous height, so
  // React skips the re-render and never re-applies style.height. Without
  // the direct restore, the "auto" set for measurement would persist and
  // collapse the textarea to its rows attribute (minRows).
  useLayoutEffect(() => {
    if (!autoSize || !innerRef.current) return;
    const el = innerRef.current;
    const lineHeight = 22;
    const padding = 16; // 12 top + 4 bottom
    const minH = minRows * lineHeight + padding;
    const maxH = maxRows * lineHeight + padding;
    // Reset to auto so scrollHeight reflects the full content height.
    el.style.height = "auto";
    const scrollH = el.scrollHeight;
    const newHeight = Math.max(minH, Math.min(scrollH, maxH));
    // Apply immediately so the DOM is correct even if React skips the
    // re-render (newHeight === previous height).
    el.style.height = `${newHeight}px`;
    setHeight(newHeight);
  }, [value, autoSize, minRows, maxRows]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      onChange?.(e.currentTarget.value);
    },
    [onChange],
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      // Enter submits, Shift+Enter inserts newline.
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (value && !disabled) onSubmit?.(value);
      }
    },
    [value, disabled, onSubmit],
  );

  const hasValue = !!value && value.length > 0;
  const variantClass = variant === "filled" ? styles.filled : styles.outline;

  // Clicking anywhere on the component (including the footer area) focuses
  // the textarea so the user can start typing immediately. Button clicks
  // still fire their own handlers — this just additionally focuses the input.
  const handleRootClick = useCallback(() => {
    if (!disabled) innerRef.current?.focus();
  }, [disabled]);

  const rootClasses = [styles.root, variantClass, className]
    .filter(Boolean)
    .join(" ");

  // Default footer: leading (add button) + trailing (send button).
  const defaultLeading = leading ?? (
    <button
      type="button"
      className={styles.addBtn}
      tabIndex={-1}
      aria-label="Add"
      disabled={disabled}
    >
      <AddIcon />
    </button>
  );

  // Trailing button logic:
  //   sending && !hasValue           → Stop button (stop current generation)
  //   sending && hasValue            → Queue button (add to queue)
  //   !sending && hasValue          → Send button
  //   !sending && !hasValue          → Send button (disabled)
  const showStop = sending && !hasValue;
  const showQueue = sending && hasValue && onQueueAdd;

  const defaultTrailing = trailing ?? (showStop ? (
    <button
      type="button"
      className={styles.stopBtn}
      tabIndex={-1}
      aria-label="Stop"
      onClick={() => onStop?.()}
    >
      <StopIcon />
    </button>
  ) : showQueue ? (
    <button
      type="button"
      className={styles.queueBtn}
      tabIndex={-1}
      aria-label="Queue"
      onClick={() => {
        if (hasValue && value && onQueueAdd) {
          onQueueAdd(value);
          onChange?.("");
        }
      }}
    >
      <QueueIcon />
    </button>
  ) : (
    <button
      type="button"
      className={[
        styles.sendBtn,
        (!hasValue || disabled || sending) && styles.sendBtnDisabled,
      ]
        .filter(Boolean)
        .join(" ")}
      tabIndex={-1}
      aria-label="Send"
      disabled={!hasValue || disabled || sending}
      onClick={() => hasValue && !disabled && !sending && onSubmit?.(value!)}
    >
      <SendIcon />
    </button>
  ));

  return (
    <div className={rootClasses} style={style} onClick={handleRootClick}>
      {/* Queued messages — shown above the textarea while sending. */}
      {queue && queue.length > 0 && (
        <div className={styles.queueContainer}>
          {queue.map((msg, i) => (
            <div key={msg.id} className={styles.queueChip}>
              <span className={styles.queueChipIndex}>{i + 1}</span>
              <span className={styles.queueChipText} title={msg.text}>{msg.text}</span>
              {onQueueEdit && (
                <button
                  type="button"
                  className={styles.queueChipBtn}
                  aria-label="Edit"
                  title="Return to editor"
                  onClick={() => onQueueEdit(msg.id)}
                >
                  <EditIcon />
                </button>
              )}
              {onQueueRemove && (
                <button
                  type="button"
                  className={styles.queueChipBtn}
                  aria-label="Remove"
                  title="Cancel send"
                  onClick={() => onQueueRemove(msg.id)}
                >
                  <CloseIcon />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <textarea
        ref={setRefs}
        className={styles.textarea}
        placeholder={placeholder}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        rows={minRows}
        disabled={disabled}
        style={height ? { height } : undefined}
        {...rest}
      />
      {attachments && (
        <div className={styles.attachmentsContainer}>{attachments}</div>
      )}
      {footer ?? (
        <div className={styles.footer}>
          <div className={styles.footerSide}>
            {defaultLeading}
            {leadingExtra}
          </div>
          <div className={styles.footerSide}>
            {trailingExtra}
            {defaultTrailing}
          </div>
        </div>
      )}
    </div>
  );
});
