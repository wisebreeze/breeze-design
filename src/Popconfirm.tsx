/**
 * BreezePopconfirm — popover-style confirmation dialog.
 *
 * A small floating card that asks the user to confirm an action before it
 * proceeds. Built on Popover: click the trigger, a bubble appears with an
 * icon, title, description, and confirm/cancel buttons.
 *
 *   - title: the question (e.g. "Delete this item?").
 *   - description: optional extra detail.
 *   - icon: optional leading icon (defaults to a warning style when `okType`
 *     is "danger").
 *   - okText / cancelText: button labels. Default "OK" / "Cancel".
 *   - okType: "default" | "primary" (default) | "danger" — styles the confirm
 *     button.
 *   - okButtonProps / cancelButtonProps: passthrough props for the buttons.
 *   - onConfirm / onCancel: fired when the user clicks confirm / cancel.
 *   - placement / action / open / onOpenChange / arrow: same as Popover.
 *
 * Usage:
 *   <Popconfirm
 *     title="Delete this file?"
 *     description="This action cannot be undone."
 *     okText="Delete"
 *     okType="danger"
 *     onConfirm={handleDelete}
 *   >
 *     <Button>Delete</Button>
 *   </Popconfirm>
 */

import { useCallback, useState, type ReactNode } from "react";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import { Popover, type PopoverPlacement, type PopoverTriggerAction } from "./Popover";
import { Button, type ButtonProps } from "./Button";

export type PopconfirmOkType = "default" | "primary" | "danger";

export interface PopconfirmProps {
  /** The question being asked (e.g. "Delete this item?"). */
  title: ReactNode;
  /** Optional extra detail below the title. */
  description?: ReactNode;
  /** Leading icon. Defaults to a warning indicator when okType is "danger". */
  icon?: ReactNode;
  /** Confirm button text. Default "OK". */
  okText?: ReactNode;
  /** Cancel button text. Default "Cancel". */
  cancelText?: ReactNode;
  /** Confirm button style. Default "primary". */
  okType?: PopconfirmOkType;
  /** Extra props for the confirm button. */
  okButtonProps?: Partial<ButtonProps>;
  /** Extra props for the cancel button. */
  cancelButtonProps?: Partial<ButtonProps>;
  /** Fired when the user confirms. */
  onConfirm?: () => void;
  /** Fired when the user cancels. */
  onCancel?: () => void;
  /** Trigger element. Use instead of children. */
  trigger?: ReactNode;
  children?: ReactNode;
  placement?: PopoverPlacement;
  action?: PopoverTriggerAction;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  arrow?: boolean;
  className?: string;
}

const useStyles = makeStyles({
  body: {
    display: "flex",
    columnGap: "8px",
    alignItems: "flex-start",
  },
  icon: {
    flexShrink: "0",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "20px",
    height: "20px",
    fontSize: "16px",
    marginTop: "2px",
  },
  iconDanger: { color: breeze.color.danger },
  iconWarning: { color: breeze.color.warning },
  content: {
    flex: "1",
    minWidth: "0",
  },
  title: {
    fontWeight: breeze.weight.semibold,
    fontSize: breeze.text.sm,
    color: breeze.color.text,
    lineHeight: "1.4",
  },
  description: {
    marginTop: "4px",
    fontSize: breeze.text.xs,
    color: breeze.color.text2,
    lineHeight: "1.5",
  },
  actions: {
    display: "flex",
    justifyContent: "flex-end",
    columnGap: "8px",
    marginTop: "12px",
  },
});

export function Popconfirm({
  title,
  description,
  icon,
  okText = "OK",
  cancelText = "Cancel",
  okType = "primary",
  okButtonProps,
  cancelButtonProps,
  onConfirm,
  onCancel,
  trigger,
  children,
  placement = "top",
  action = "click",
  open: openProp,
  onOpenChange: onOpenChangeProp,
  arrow = true,
  className,
}: PopconfirmProps) {
  const styles = useStyles();
  // Manage open state internally when uncontrolled so the confirm/cancel
  // buttons can close the popover without the caller passing onOpenChange.
  const [innerOpen, setInnerOpen] = useState(false);
  const open = openProp ?? innerOpen;
  const onOpenChange = useCallback((v: boolean) => {
    setInnerOpen(v);
    onOpenChangeProp?.(v);
  }, [onOpenChangeProp]);

  const handleConfirm = useCallback(() => {
    onConfirm?.();
    onOpenChange(false);
  }, [onConfirm, onOpenChange]);

  const handleCancel = useCallback(() => {
    onCancel?.();
    onOpenChange(false);
  }, [onCancel, onOpenChange]);

  // Only danger gets a default warning icon; otherwise no icon and the
  // title sits flush at the top-left.
  const showIcon = icon != null || okType === "danger";
  const iconNode = icon ?? (okType === "danger" ? "⚠" : null);
  const iconClass = [
    styles.icon,
    okType === "danger" ? styles.iconDanger : styles.iconWarning,
  ].filter(Boolean).join(" ");

  const content = (
    <div>
      <div className={styles.body}>
        {showIcon && <span className={iconClass}>{iconNode}</span>}
        <div className={styles.content}>
          <div className={styles.title}>{title}</div>
          {description && <div className={styles.description}>{description}</div>}
        </div>
      </div>
      <div className={styles.actions}>
        <Button size="sm" variant="default" onClick={handleCancel} {...cancelButtonProps}>
          {cancelText}
        </Button>
        <Button
          size="sm"
          variant={okType === "primary" ? "primary" : "default"}
          danger={okType === "danger"}
          onClick={handleConfirm}
          {...okButtonProps}
        >
          {okText}
        </Button>
      </div>
    </div>
  );

  return (
    <Popover
      content={content}
      trigger={trigger}
      placement={placement}
      action={action}
      open={open}
      onOpenChange={onOpenChange}
      arrow={arrow}
      minWidth={240}
      className={className}
    >
      {children}
    </Popover>
  );
}
