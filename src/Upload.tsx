/**
 * BreezeUpload — file upload component with list, picture wall, drag,
 * paste, folder, and avatar modes.
 *
 * A self-contained upload component that manages a file list, generates
 * thumbnail previews for images, supports drag-and-drop, paste, and
 * directory upload, and renders different list layouts:
 *
 *   listType:
 *     - "text"          : file list with icon + name + status (default)
 *     - "picture"       : file list with small thumbnail + name + status
 *     - "picture-card"  : grid of square cards with thumbnail (picture wall)
 *     - "picture-circle": circular avatar-style cards
 *
 * Features:
 *   - Controlled (fileList) or uncontrolled (defaultFileList)
 *   - action: URL to upload to (XHR with progress), or customRequest
 *   - beforeUpload: validate / transform / reject files before upload
 *   - accept: limit file types (MIME or extensions)
 *   - maxCount: limit the number of files
 *   - multiple: allow multiple file selection
 *   - directory: upload a folder (preserves relative paths)
 *   - drag (type="drag"): drag-and-drop zone
 *   - pastable: paste files from clipboard (Ctrl+V)
 *   - disabled / readOnly
 *   - showUploadList: hide the list (e.g. for avatar mode)
 *   - onPreview: custom preview handler (e.g. open a lightbox)
 *   - onRemove: intercept removal
 *   - iconRender: custom file type icon
 *   - itemRender: fully custom list item rendering
 *   - progress: progress bar styling
 *   - Image preview modal built-in (or use onPreview for custom)
 *
 * The component uses native <input type="file"> for selection, HTML5
 * drag-and-drop for the drop zone, and the Clipboard API for paste.
 * Upload is done via XMLHttpRequest so progress events are available.
 *
 * Usage:
 *   <Upload action="/api/upload" onChange={(info) => console.log(info.fileList)}>
 *     <Button>Upload</Button>
 *   </Upload>
 *
 *   <Upload.Dragger>
 *     <p>Click or drag file to this area</p>
 *   </Upload.Dragger>
 */

import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { makeStyles } from "@griffel/react";
import { breeze } from "./tokens";
import {
  DismissRegular,
  ChevronDownRegular,
  CheckmarkRegular,
  SpinnerRegular,
} from "./icons";

// ── Types ─────────────────────────────────────────────────────────────

export type UploadFileStatus = "error" | "done" | "uploading" | "removed";

export interface UploadFile<T = any> {
  uid: string;
  name: string;
  size?: number;
  type?: string;
  status?: UploadFileStatus;
  percent?: number;
  url?: string;
  thumbUrl?: string;
  originFileObj?: File;
  response?: T;
  error?: any;
  lastModified?: number;
}

export interface UploadChangeParam<T = UploadFile> {
  file: T;
  fileList: T[];
  event?: { percent: number };
}

export type UploadListType = "text" | "picture" | "picture-card" | "picture-circle";

export interface ShowUploadListInterface {
  showRemoveIcon?: boolean | ((file: UploadFile) => boolean);
  showPreviewIcon?: boolean | ((file: UploadFile) => boolean);
  showDownloadIcon?: boolean | ((file: UploadFile) => boolean);
  removeIcon?: ReactNode | ((file: UploadFile) => ReactNode);
  previewIcon?: ReactNode | ((file: UploadFile) => ReactNode);
  downloadIcon?: ReactNode | ((file: UploadFile) => ReactNode);
  extra?: ReactNode | ((file: UploadFile) => ReactNode);
}

export interface UploadProps {
  /** Field name for the form field (sent to server). */
  name?: string;
  /** Upload URL. If provided, files are uploaded via XHR. */
  action?: string | ((file: File) => string | PromiseLike<string>);
  /** HTTP method. Default "POST". */
  method?: "POST" | "PUT" | "PATCH" | "post" | "put" | "patch";
  /** Request headers. */
  headers?: Record<string, string>;
  /** Additional form data to send with each file. */
  data?: Record<string, unknown> | ((file: UploadFile) => Record<string, unknown> | Promise<Record<string, unknown>>);
  /** Send credentials with the request. Default false. */
  withCredentials?: boolean;
  /** Controlled file list. */
  fileList?: UploadFile[];
  /** Initial file list (uncontrolled). */
  defaultFileList?: UploadFile[];
  /** Called when the file list changes (any file status change). */
  onChange?: (info: UploadChangeParam) => void;
  /** Called when a file's upload progress changes. */
  onProgress?: (event: { percent: number }, file: UploadFile) => void;
  /** Called when a file is successfully uploaded. */
  onSuccess?: (response: any, file: UploadFile) => void;
  /** Called when a file upload fails. */
  onError?: (error: any, file: UploadFile) => void;
  /** Called before a file is uploaded. Return false to skip, Upload.LIST_IGNORE to exclude from list, or a transformed File/Blob. */
  beforeUpload?: (file: File, fileList: File[]) => boolean | string | Blob | File | Promise<boolean | string | Blob | File>;
  /** Custom upload implementation (replaces the default XHR). */
  customRequest?: (options: {
    file: File;
    data?: Record<string, unknown>;
    headers?: Record<string, string>;
    action?: string;
    method?: string;
    withCredentials?: boolean;
    onProgress: (event: { percent: number }) => void;
    onSuccess: (response: any) => void;
    onError: (error: any) => void;
  }) => void;
  /** Limit file types (MIME types or extensions, comma-separated). */
  accept?: string;
  /** Allow multiple file selection. Default false. */
  multiple?: boolean;
  /** Upload a directory (preserves relative paths). Default false. */
  directory?: boolean;
  /** Enable paste-to-upload (Ctrl+V). Default false. */
  pastable?: boolean;
  /** Disable the entire component. */
  disabled?: boolean;
  /** Maximum number of files. When maxCount=1, new uploads replace the existing file. */
  maxCount?: number;
  /** List layout type. Default "text". */
  listType?: UploadListType;
  /** Show or hide the file list. Pass an object to customise icons. Default true. */
  showUploadList?: boolean | ShowUploadListInterface;
  /** Called when a file item is clicked (for custom preview). */
  onPreview?: (file: UploadFile) => void;
  /** Called when the download icon is clicked. */
  onDownload?: (file: UploadFile) => void;
  /** Called when a file is about to be removed. Return false to prevent. */
  onRemove?: (file: UploadFile) => void | boolean | Promise<void | boolean>;
  /** Custom file type icon renderer. */
  iconRender?: (file: UploadFile, listType?: UploadListType) => ReactNode;
  /** Fully custom list item renderer. */
  itemRender?: (
    originNode: ReactNode,
    file: UploadFile,
    fileList: UploadFile[],
    actions: { download: () => void; preview: () => void; remove: () => void },
  ) => ReactNode;
  /** Custom thumbnail generator (returns a data URL promise). */
  previewFile?: (file: File | Blob) => PromiseLike<string>;
  /** Whether a file is an image (for thumbnail rendering). Default: checks type or extension. */
  isImageUrl?: (file: UploadFile) => boolean;
  /** Trigger element (button, etc.). */
  children?: ReactNode;
  /** Style for the root container. */
  style?: CSSProperties;
  className?: string;
  /** Internal: render as drag-and-drop zone. Set via Upload.Dragger. */
  type?: "drag" | "select";
  /** Called when files are dropped onto the drag zone. */
  onDrop?: (event: React.DragEvent<HTMLDivElement>) => void;
}

// ── Constants ─────────────────────────────────────────────────────────

/** Sentinel returned from beforeUpload to exclude a file from the list. */
const LIST_IGNORE = "__LIST_IGNORE__" as unknown as boolean;

// ── Styles ────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    display: "inline-flex",
    flexDirection: "column",
    gap: "8px",
    width: "100%",
    boxSizing: "border-box",
  },

  // ── Trigger (select mode) ───────────────────────────────────────────
  trigger: {
    display: "inline-flex",
    cursor: "pointer",
  },
  triggerDisabled: {
    cursor: "not-allowed",
    opacity: 0.5,
    pointerEvents: "none",
  },

  // ── Drag zone ───────────────────────────────────────────────────────
  drag: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    padding: "32px",
    border: `1px dashed ${breeze.color.stroke}`,
    borderRadius: breeze.radius.md,
    backgroundColor: breeze.color.surface2,
    cursor: "pointer",
    transitionProperty: "border-color, background-color",
    transitionDuration: breeze.duration.fast,
    transitionTimingFunction: breeze.ease.standard,
    textAlign: "center",
    ":hover": { border: `1px dashed ${breeze.color.brand}` },
  },
  dragActive: {
    border: `1px dashed ${breeze.color.brand}`,
    backgroundColor: breeze.color.brandSoft,
  },
  dragDisabled: {
    cursor: "not-allowed",
    opacity: 0.5,
  },
  dragIcon: {
    color: breeze.color.text3,
    fontSize: "40px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  dragText: {
    fontSize: breeze.text.sm,
    color: breeze.color.text,
    fontWeight: breeze.weight.medium,
    margin: 0,
  },
  dragHint: {
    fontSize: breeze.text.xs,
    color: breeze.color.text3,
    margin: 0,
  },

  // ── File list (text / picture) ──────────────────────────────────────
  list: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    marginTop: "8px",
  },
  listItem: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "6px 8px",
    borderRadius: breeze.radius.sm,
    backgroundColor: breeze.color.surface2,
    fontSize: breeze.text.sm,
    color: breeze.color.text,
    transitionProperty: "background-color",
    transitionDuration: breeze.duration.fast,
    ":hover": { backgroundColor: breeze.color.cardHover },
  },
  listItemIcon: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: "20px",
    height: "20px",
    color: breeze.color.text3,
  },
  listItemThumb: {
    width: "32px",
    height: "32px",
    borderRadius: breeze.radius.sm,
    objectFit: "cover" as const,
    flexShrink: 0,
  },
  listItemName: {
    flex: "1",
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  listItemStatus: {
    display: "flex",
    alignItems: "center",
    gap: "4px",
    flexShrink: 0,
    fontSize: breeze.text.xs,
  },
  listItemActions: {
    display: "flex",
    alignItems: "center",
    gap: "4px",
    flexShrink: 0,
  },
  actionBtn: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "20px",
    height: "20px",
    border: "none",
    backgroundColor: "transparent",
    color: breeze.color.text3,
    cursor: "pointer",
    padding: 0,
    borderRadius: breeze.radius.sm,
    ":hover": { color: breeze.color.text, backgroundColor: breeze.color.cardHover },
  },
  statusDone: { color: breeze.color.success },
  statusError: { color: breeze.color.danger },
  statusUploading: { color: breeze.color.brand },

  // ── Progress bar ────────────────────────────────────────────────────
  progress: {
    flex: "1",
    minWidth: "40px",
    height: "4px",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.surface2,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.brand,
    transitionProperty: "width",
    transitionDuration: breeze.duration.fast,
  },

  // ── Picture card / circle grid ──────────────────────────────────────
  cardGrid: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
  },
  card: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "104px",
    height: "104px",
    borderRadius: breeze.radius.md,
    border: `1px solid ${breeze.color.stroke}`,
    backgroundColor: breeze.color.surface2,
    overflow: "hidden",
    cursor: "pointer",
    transitionProperty: "border-color",
    transitionDuration: breeze.duration.fast,
    ":hover": { border: `1px solid ${breeze.color.brand}` },
  },
  cardCircle: {
    borderRadius: breeze.radius.full,
  },
  cardImg: {
    width: "100%",
    height: "100%",
    objectFit: "cover" as const,
  },
  cardPlaceholder: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "4px",
    color: breeze.color.text3,
    fontSize: breeze.text.xs,
    padding: "8px",
    textAlign: "center",
  },
  cardOverlay: {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    opacity: 0,
    transitionProperty: "opacity",
    transitionDuration: breeze.duration.fast,
    ":hover": { opacity: 1 },
  },
  cardOverlayIcon: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "24px",
    height: "24px",
    border: "none",
    backgroundColor: "transparent",
    color: "#fff",
    cursor: "pointer",
    padding: 0,
    // Hovering an overlay action tints it with the theme color instead of
    // dimming it to grey. The tint is lightened because the mask is always
    // dark, so raw brand would read as near-invisible on it.
    ":hover": { color: `color-mix(in srgb, ${breeze.color.brand} 65%, #fff)` },
  },
  cardProgress: {
    position: "absolute",
    inset: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "4px",
    backgroundColor: breeze.color.surface2,
    color: breeze.color.text3,
    fontSize: breeze.text.xs,
  },
  cardProgressBar: {
    width: "80%",
    height: "4px",
    borderRadius: breeze.radius.full,
    backgroundColor: breeze.color.stroke,
    overflow: "hidden",
  },
  cardError: {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: breeze.color.dangerSoft,
    color: breeze.color.danger,
    fontSize: breeze.text.xs,
    padding: "8px",
    textAlign: "center",
  },

  // ── Upload trigger card (picture-card / picture-circle) ─────────────
  triggerCard: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "4px",
    width: "104px",
    height: "104px",
    borderRadius: breeze.radius.md,
    border: `1px dashed ${breeze.color.stroke}`,
    backgroundColor: breeze.color.surface2,
    color: breeze.color.text3,
    cursor: "pointer",
    transitionProperty: "border-color, color",
    transitionDuration: breeze.duration.fast,
    ":hover": { border: `1px dashed ${breeze.color.brand}`, color: breeze.color.brand },
  },
  triggerCardCircle: {
    borderRadius: breeze.radius.full,
  },
  triggerCardText: {
    fontSize: breeze.text.xs,
  },
  // Once the tile holds an image it becomes a solid-bordered thumbnail.
  triggerCardFilled: {
    padding: 0,
    overflow: "hidden",
    border: `1px solid ${breeze.color.stroke}`,
    ":hover": { border: `1px solid ${breeze.color.brand}` },
  },

  // ── Preview modal ───────────────────────────────────────────────────
  previewMask: {
    position: "fixed",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    zIndex: 1000003,
  },
  previewImg: {
    maxWidth: "90vw",
    maxHeight: "90vh",
    objectFit: "contain" as const,
    borderRadius: breeze.radius.md,
  },
  previewClose: {
    position: "fixed",
    top: "16px",
    right: "16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "36px",
    height: "36px",
    border: "none",
    borderRadius: breeze.radius.full,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    color: "#fff",
    cursor: "pointer",
    fontSize: "18px",
    ":hover": { backgroundColor: "rgba(255, 255, 255, 0.25)" },
  },

  // ── Hidden input ────────────────────────────────────────────────────
  input: {
    display: "none",
  },
});

// ── Helpers ───────────────────────────────────────────────────────────

let uidCounter = 0;
function genUid(): string {
  uidCounter += 1;
  return `breeze-upload-${Date.now()}-${uidCounter}`;
}

/** Default image type check: based on MIME type or file extension. */
function defaultIsImageUrl(file: UploadFile): boolean {
  if (file.type && file.type.startsWith("image/")) return true;
  if (file.url && /\.(png|jpe?g|gif|webp|bmp|svg|avif)$/i.test(file.url)) return true;
  if (file.name && /\.(png|jpe?g|gif|webp|bmp|svg|avif)$/i.test(file.name)) return true;
  return false;
}

/** Generate a thumbnail data URL for an image file. */
function defaultPreviewFile(file: File | Blob): PromiseLike<string> {
  return new Promise((resolve) => {
    if (!file.type || !file.type.startsWith("image/")) {
      resolve("");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

/** Format file size to human-readable string. */
function formatSize(bytes?: number): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Default file icon (a simple document shape). */
function DefaultFileIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
      <path d="M6 2a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7.5L10.5 2H6zm4 1.5L14.5 8H10V3.5z" />
    </svg>
  );
}

// ── Upload (XHR) ──────────────────────────────────────────────────────

function uploadFile(
  file: File,
  options: {
    action?: string;
    method?: string;
    headers?: Record<string, string>;
    data?: Record<string, unknown>;
    withCredentials?: boolean;
    onProgress?: (percent: number) => void;
    onSuccess?: (response: any) => void;
    onError?: (error: any) => void;
  },
) {
  const { action, method = "POST", headers, data, withCredentials, onProgress, onSuccess, onError } = options;
  if (!action) {
    // No action — mark as done immediately (caller manages upload).
    onSuccess?.({});
    return;
  }
  const xhr = new XMLHttpRequest();
  xhr.open(method.toUpperCase(), action, true);
  xhr.withCredentials = !!withCredentials;
  if (headers) {
    for (const key of Object.keys(headers)) {
      xhr.setRequestHeader(key, headers[key]);
    }
  }
  xhr.upload.onprogress = (e) => {
    if (e.lengthComputable && onProgress) {
      onProgress(Math.round((e.loaded / e.total) * 100));
    }
  };
  xhr.onload = () => {
    if (xhr.status >= 200 && xhr.status < 300) {
      let response: any;
      try { response = JSON.parse(xhr.responseText); }
      catch { response = xhr.responseText; }
      onSuccess?.(response);
    } else {
      onError?.(new Error(`HTTP ${xhr.status}`));
    }
  };
  xhr.onerror = () => onError?.(new Error("Network error"));
  const formData = new FormData();
  if (data) {
    for (const key of Object.keys(data)) {
      formData.append(key, String(data[key]));
    }
  }
  formData.append("file", file);
  xhr.send(formData);
}

// ── Component ─────────────────────────────────────────────────────────

const Upload = forwardRef<HTMLDivElement, UploadProps>(
  function Upload(props, ref) {
    const {
      name = "file",
      action,
      method = "POST",
      headers,
      data,
      withCredentials,
      fileList: fileListProp,
      defaultFileList = [],
      onChange,
      onProgress,
      onSuccess,
      onError,
      beforeUpload,
      customRequest,
      accept,
      multiple = false,
      directory = false,
      pastable = false,
      disabled = false,
      maxCount,
      listType = "text",
      showUploadList = true,
      onPreview,
      onDownload,
      onRemove,
      iconRender,
      itemRender,
      previewFile = defaultPreviewFile,
      isImageUrl = defaultIsImageUrl,
      children,
      style,
      className,
      type = "select",
      onDrop,
    } = props;

    const styles = useStyles();
    const inputRef = useRef<HTMLInputElement | null>(null);
    const dragRef = useRef<HTMLDivElement | null>(null);
    const [dragActive, setDragActive] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    // ── File list state ──────────────────────────────────────────────
    const isControlled = fileListProp !== undefined;
    const [internalFileList, setInternalFileList] = useState<UploadFile[]>(defaultFileList);
    const fileList = isControlled ? fileListProp! : internalFileList;

    const updateFileList = useCallback(
      (updater: (prev: UploadFile[]) => UploadFile[]) => {
        if (isControlled) {
          // For controlled mode, still call onChange with the new list.
          const next = updater(fileList);
          onChange?.({ file: next[next.length - 1] ?? ({} as UploadFile), fileList: next });
        } else {
          setInternalFileList((prev) => {
            const next = updater(prev);
            return next;
          });
        }
      },
      [isControlled, fileList, onChange],
    );

    const updateFile = useCallback(
      (uid: string, patch: Partial<UploadFile>) => {
        setInternalFileList((prev) => {
          const next = prev.map((f) => (f.uid === uid ? { ...f, ...patch } : f));
          const updated = next.find((f) => f.uid === uid);
          if (updated) {
            onChange?.({ file: updated, fileList: next });
          }
          return next;
        });
      },
      [onChange],
    );

    // ── Process files ────────────────────────────────────────────────
    const processFiles = useCallback(
      async (rawFiles: File[]) => {
        if (disabled || rawFiles.length === 0) return;

        // Apply maxCount: if maxCount=1, replace; otherwise truncate.
        let filesToProcess = rawFiles;
        if (maxCount === 1) {
          filesToProcess = rawFiles.slice(0, 1);
          // Clear existing list.
          if (!isControlled) setInternalFileList([]);
        } else if (maxCount !== undefined) {
          const remaining = maxCount - fileList.length;
          if (remaining <= 0) return;
          filesToProcess = rawFiles.slice(0, remaining);
        }

        for (const file of filesToProcess) {
          // beforeUpload hook
          let shouldUpload: boolean | string | Blob | File = true;
          if (beforeUpload) {
            try {
              shouldUpload = await beforeUpload(file, filesToProcess);
            } catch {
              shouldUpload = false;
            }
          }
          if (shouldUpload === LIST_IGNORE) continue;
          if (shouldUpload === false) continue;

          // If beforeUpload returns a File/Blob, use that.
          const actualFile = shouldUpload instanceof Blob && shouldUpload instanceof File
            ? shouldUpload
            : shouldUpload instanceof Blob
              ? new File([shouldUpload], file.name, { type: shouldUpload.type })
              : file;

          const uid = genUid();
          const uploadFileEntry: UploadFile = {
            uid,
            name: actualFile.name,
            size: actualFile.size,
            type: actualFile.type,
            status: "uploading",
            percent: 0,
            originFileObj: actualFile,
          };

          // Add to list
          setInternalFileList((prev) => [...prev, uploadFileEntry]);
          onChange?.({ file: uploadFileEntry, fileList: [...fileList, uploadFileEntry] });

          // Generate thumbnail for images
          if (isImageUrl(uploadFileEntry)) {
            previewFile(actualFile).then((thumbUrl) => {
              if (thumbUrl) updateFile(uid, { thumbUrl });
            });
          }

          // Upload
          const handleProgress = (percent: number) => {
            updateFile(uid, { percent, status: "uploading" });
            onProgress?.({ percent }, uploadFileEntry);
          };
          const handleSuccess = (response: any) => {
            updateFile(uid, { status: "done", percent: 100, response });
            onSuccess?.(response, { ...uploadFileEntry, status: "done", percent: 100, response });
          };
          const handleError = (error: any) => {
            updateFile(uid, { status: "error", error });
            onError?.(error, uploadFileEntry);
          };

          if (customRequest) {
            const resolvedData = typeof data === "function" ? await data(uploadFileEntry) : data;
            const resolvedAction = typeof action === "function" ? await action(actualFile) : action;
            customRequest({
              file: actualFile,
              data: resolvedData,
              headers,
              action: resolvedAction,
              method,
              withCredentials,
              onProgress: (e: { percent: number }) => handleProgress(e.percent),
              onSuccess: handleSuccess,
              onError: handleError,
            });
          } else {
            const actionUrl = typeof action === "function" ? await action(actualFile) : action;
            const dataObj = typeof data === "function" ? await data(uploadFileEntry) : data;
            uploadFile(actualFile, {
              action: actionUrl,
              method,
              headers,
              data: dataObj,
              withCredentials,
              onProgress: handleProgress,
              onSuccess: handleSuccess,
              onError: handleError,
            });
          }
        }
      },
      [disabled, maxCount, beforeUpload, isControlled, fileList, onChange, isImageUrl, previewFile, updateFile, customRequest, data, headers, action, method, withCredentials, onProgress, onSuccess, onError],
    );

    // ── Input change ─────────────────────────────────────────────────
    const handleInputChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        processFiles(Array.from(files));
        // Reset input so the same file can be selected again.
        e.target.value = "";
      },
      [processFiles],
    );

    // ── Trigger click ────────────────────────────────────────────────
    const handleTriggerClick = useCallback(() => {
      if (disabled) return;
      inputRef.current?.click();
    }, [disabled]);

    // ── Drag and drop ────────────────────────────────────────────────
    const handleDragEnter = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (disabled) return;
      setDragActive(true);
    }, [disabled]);

    const handleDragOver = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      // Only deactivate when leaving the container (not entering a child).
      if (e.currentTarget === e.target) {
        setDragActive(false);
      }
    }, []);

    const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (disabled) return;
      setDragActive(false);
      const files = e.dataTransfer.files;
      if (files && files.length > 0) {
        processFiles(Array.from(files));
      }
      onDrop?.(e);
    }, [disabled, processFiles, onDrop]);

    // ── Paste ────────────────────────────────────────────────────────
    useEffect(() => {
      if (!pastable || disabled) return;
      const onPaste = (e: ClipboardEvent) => {
        const items = e.clipboardData?.items;
        if (!items) return;
        const files: File[] = [];
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          if (item.kind === "file") {
            const file = item.getAsFile();
            if (file) files.push(file);
          }
        }
        if (files.length > 0) {
          processFiles(files);
        }
      };
      document.addEventListener("paste", onPaste);
      return () => document.removeEventListener("paste", onPaste);
    }, [pastable, disabled, processFiles]);

    // ── Remove file ──────────────────────────────────────────────────
    const handleRemove = useCallback(
      async (file: UploadFile) => {
        if (disabled) return;
        if (onRemove) {
          const result = await onRemove(file);
          if (result === false) return;
        }
        setInternalFileList((prev) => {
          const next = prev.filter((f) => f.uid !== file.uid);
          onChange?.({ file: { ...file, status: "removed" }, fileList: next });
          return next;
        });
      },
      [disabled, onRemove, onChange],
    );

    // ── Preview ──────────────────────────────────────────────────────
    const handlePreview = useCallback(
      (file: UploadFile) => {
        if (onPreview) {
          onPreview(file);
          return;
        }
        // Built-in preview: show image in a modal.
        const url = file.thumbUrl || file.url;
        if (url) {
          setPreviewUrl(url);
        }
      },
      [onPreview],
    );

    // ── Download ─────────────────────────────────────────────────────
    const handleDownload = useCallback(
      (file: UploadFile) => {
        if (onDownload) {
          onDownload(file);
          return;
        }
        const url = file.url || file.thumbUrl;
        if (url) {
          const a = document.createElement("a");
          a.href = url;
          a.download = file.name;
          a.click();
        }
      },
      [onDownload],
    );

    // ── Render file icon ─────────────────────────────────────────────
    const renderFileIcon = useCallback(
      (file: UploadFile): ReactNode => {
        if (iconRender) return iconRender(file, listType);
        if (file.status === "uploading") return <SpinnerRegular fontSize={16} />;
        if (file.status === "error") return <DismissRegular fontSize={16} />;
        if (file.status === "done") return <CheckmarkRegular fontSize={16} />;
        return <DefaultFileIcon />;
      },
      [iconRender, listType],
    );

    // ── Show upload list config ──────────────────────────────────────
    const listConfig: ShowUploadListInterface = useMemo(() => {
      if (typeof showUploadList === "boolean") {
        return showUploadList
          ? { showRemoveIcon: true, showPreviewIcon: true, showDownloadIcon: false }
          : { showRemoveIcon: false, showPreviewIcon: false, showDownloadIcon: false };
      }
      return {
        showRemoveIcon: true,
        showPreviewIcon: true,
        showDownloadIcon: false,
        ...showUploadList,
      };
    }, [showUploadList]);

    const showList = showUploadList !== false;

    // ── Render list item (text / picture) ────────────────────────────
    const renderListItem = useCallback(
      (file: UploadFile): ReactNode => {
        const isImg = isImageUrl(file);
        const thumbUrl = file.thumbUrl || file.url;
        const showThumb = listType === "picture" && isImg && thumbUrl;

        const removeIcon = typeof listConfig.showRemoveIcon === "function"
          ? listConfig.showRemoveIcon(file)
          : listConfig.showRemoveIcon;
        const previewIcon = typeof listConfig.showPreviewIcon === "function"
          ? listConfig.showPreviewIcon(file)
          : listConfig.showPreviewIcon;
        const downloadIcon = typeof listConfig.showDownloadIcon === "function"
          ? listConfig.showDownloadIcon(file)
          : listConfig.showDownloadIcon;

        const node = (
          <div className={styles.listItem} key={file.uid}>
            {showThumb ? (
              <img className={styles.listItemThumb} src={thumbUrl} alt={file.name} />
            ) : (
              <span className={styles.listItemIcon}>{renderFileIcon(file)}</span>
            )}
            <span
              className={[
                styles.listItemName,
                file.status === "error" ? styles.statusError : undefined,
              ].filter(Boolean).join(" ")}
              title={file.name}
              onClick={() => previewIcon && handlePreview(file)}
              style={{ cursor: previewIcon ? "pointer" : "default" }}
            >
              {file.name}
              {file.size ? ` (${formatSize(file.size)})` : ""}
            </span>
            {file.status === "uploading" && typeof file.percent === "number" && (
              <div className={styles.progress}>
                <div className={styles.progressFill} style={{ width: `${file.percent}%` }} />
              </div>
            )}
            {file.status === "done" && (
              <span className={[styles.listItemStatus, styles.statusDone].filter(Boolean).join(" ")}>
                <CheckmarkRegular fontSize={12} />
              </span>
            )}
            {file.status === "error" && (
              <span className={[styles.listItemStatus, styles.statusError].filter(Boolean).join(" ")}>
                <DismissRegular fontSize={12} />
              </span>
            )}
            <span className={styles.listItemActions}>
              {previewIcon && isImg && (
                <button
                  type="button"
                  className={styles.actionBtn}
                  onClick={() => handlePreview(file)}
                  aria-label="Preview"
                >
                  {typeof listConfig.previewIcon === "function"
                    ? listConfig.previewIcon(file)
                    : listConfig.previewIcon ?? <EyeIcon />}
                </button>
              )}
              {downloadIcon && (file.url || file.thumbUrl) && (
                <button
                  type="button"
                  className={styles.actionBtn}
                  onClick={() => handleDownload(file)}
                  aria-label="Download"
                >
                  {typeof listConfig.downloadIcon === "function"
                    ? listConfig.downloadIcon(file)
                    : listConfig.downloadIcon ?? <DownloadIcon />}
                </button>
              )}
              {removeIcon && !disabled && (
                <button
                  type="button"
                  className={styles.actionBtn}
                  onClick={() => handleRemove(file)}
                  aria-label="Remove"
                >
                  {typeof listConfig.removeIcon === "function"
                    ? listConfig.removeIcon(file)
                    : listConfig.removeIcon ?? <DismissRegular fontSize={12} />}
                </button>
              )}
            </span>
          </div>
        );

        if (itemRender) {
          return itemRender(
            <>{node}</>,
            file,
            fileList,
            { download: () => handleDownload(file), preview: () => handlePreview(file), remove: () => handleRemove(file) },
          );
        }
        return node;
      },
      [styles, listType, isImageUrl, listConfig, renderFileIcon, handlePreview, handleDownload, handleRemove, disabled, itemRender, fileList],
    );

    // ── Render picture card ──────────────────────────────────────────
    const renderPictureCard = useCallback(
      (file: UploadFile): ReactNode => {
        const isImg = isImageUrl(file);
        const thumbUrl = file.thumbUrl || file.url;
        const isCircle = listType === "picture-circle";

        const removeIcon = typeof listConfig.showRemoveIcon === "function"
          ? listConfig.showRemoveIcon(file)
          : listConfig.showRemoveIcon;
        const previewIcon = typeof listConfig.showPreviewIcon === "function"
          ? listConfig.showPreviewIcon(file)
          : listConfig.showPreviewIcon;

        let content: ReactNode;
        if (file.status === "uploading") {
          content = (
            <div className={styles.cardProgress}>
              <SpinnerRegular fontSize={20} />
              <div className={styles.cardProgressBar}>
                <div className={styles.progressFill} style={{ width: `${file.percent ?? 0}%` }} />
              </div>
              <span>{file.percent ?? 0}%</span>
            </div>
          );
        } else if (file.status === "error") {
          content = <div className={styles.cardError}>{file.name}</div>;
        } else if (isImg && thumbUrl) {
          content = <img className={styles.cardImg} src={thumbUrl} alt={file.name} />;
        } else {
          content = (
            <div className={styles.cardPlaceholder}>
              {renderFileIcon(file)}
              <span>{file.name}</span>
            </div>
          );
        }

        const node = (
          <div
            key={file.uid}
            className={[styles.card, isCircle ? styles.cardCircle : undefined].filter(Boolean).join(" ")}
            onClick={() => previewIcon && handlePreview(file)}
          >
            {content}
            {file.status === "done" && (
              <div className={styles.cardOverlay}>
                {previewIcon && (
                  <button
                    type="button"
                    className={styles.cardOverlayIcon}
                    onClick={(e) => { e.stopPropagation(); handlePreview(file); }}
                    aria-label="Preview"
                  >
                    {typeof listConfig.previewIcon === "function"
                      ? listConfig.previewIcon(file)
                      : listConfig.previewIcon ?? <EyeIcon />}
                  </button>
                )}
                {removeIcon && !disabled && (
                  <button
                    type="button"
                    className={styles.cardOverlayIcon}
                    onClick={(e) => { e.stopPropagation(); handleRemove(file); }}
                    aria-label="Remove"
                  >
                    {typeof listConfig.removeIcon === "function"
                      ? listConfig.removeIcon(file)
                      : listConfig.removeIcon ?? <DismissRegular fontSize={14} />}
                  </button>
                )}
              </div>
            )}
          </div>
        );

        if (itemRender) {
          return itemRender(
            <>{node}</>,
            file,
            fileList,
            { download: () => handleDownload(file), preview: () => handlePreview(file), remove: () => handleRemove(file) },
          );
        }
        return node;
      },
      [styles, listType, isImageUrl, listConfig, renderFileIcon, handlePreview, handleRemove, disabled, itemRender, fileList, handleDownload],
    );

    // ── Render trigger ───────────────────────────────────────────────
    const isCardType = listType === "picture-card" || listType === "picture-circle";
    const isDragType = type === "drag";
    const reachedMax = maxCount !== undefined && fileList.length >= maxCount;

    const renderTrigger = useCallback(() => {
      if (isDragType) {
        return (
          <div
            ref={dragRef}
            className={[
              styles.drag,
              dragActive ? styles.dragActive : undefined,
              disabled ? styles.dragDisabled : undefined,
            ].filter(Boolean).join(" ")}
            onClick={handleTriggerClick}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div className={styles.dragIcon}>
              <InboxIcon />
            </div>
            {children ?? (
              <>
                <p className={styles.dragText}>Click or drag file to this area to upload</p>
                <p className={styles.dragHint}>Support single or bulk upload</p>
              </>
            )}
          </div>
        );
      }

      if (isCardType) {
        // Avatar-style usage hides the list (showUploadList={false}) and
        // caps maxCount at 1. In that case the uploaded image *is* the
        // tile — otherwise the trigger disappears at maxCount and leaves
        // an empty spot behind.
        const filled = !showList ? fileList[fileList.length - 1] : undefined;
        const filledUrl = filled ? filled.thumbUrl || filled.url : undefined;
        if (reachedMax && !filledUrl) return null;
        return (
          <div
            className={[
              styles.triggerCard,
              listType === "picture-circle" ? styles.triggerCardCircle : undefined,
              filledUrl ? styles.triggerCardFilled : undefined,
              disabled ? styles.triggerDisabled : undefined,
            ].filter(Boolean).join(" ")}
            onClick={handleTriggerClick}
          >
            {filledUrl ? (
              <img className={styles.cardImg} src={filledUrl} alt={filled?.name ?? ""} />
            ) : (
              children ?? (
                <>
                  <PlusIcon />
                  <span className={styles.triggerCardText}>Upload</span>
                </>
              )
            )}
          </div>
        );
      }

      return (
        <div
          className={[styles.trigger, disabled ? styles.triggerDisabled : undefined].filter(Boolean).join(" ")}
          onClick={handleTriggerClick}
        >
          {children}
        </div>
      );
    }, [
      isDragType, isCardType, reachedMax, disabled, listType, dragActive,
      styles, dragRef, handleTriggerClick, handleDragEnter, handleDragOver,
      handleDragLeave, handleDrop, children, showList, fileList,
    ]);

    // ── Render ───────────────────────────────────────────────────────
    return (
      <div ref={ref} className={[styles.root, className].filter(Boolean).join(" ")} style={style}>
        <input
          ref={inputRef}
          type="file"
          className={styles.input}
          name={name}
          accept={accept}
          multiple={multiple}
          {...(directory ? { webkitdirectory: "" } : {})}
          onChange={handleInputChange}
          disabled={disabled}
        />
        {renderTrigger()}
        {showList && fileList.length > 0 && (
          isCardType ? (
            <div className={styles.cardGrid}>
              {fileList.map(renderPictureCard)}
            </div>
          ) : (
            <div className={styles.list}>
              {fileList.map(renderListItem)}
            </div>
          )
        )}
        {previewUrl && createPortal(
          <div className={styles.previewMask} onClick={() => setPreviewUrl(null)}>
            <button className={styles.previewClose} onClick={() => setPreviewUrl(null)}>
              <DismissRegular fontSize={18} />
            </button>
            <img className={styles.previewImg} src={previewUrl} alt="Preview" />
          </div>,
          document.body,
        )}
      </div>
    );
  },
);

// ── Dragger sub-component ─────────────────────────────────────────────

type DraggerProps = Omit<UploadProps, "type"> & { type?: never };

const Dragger = forwardRef<HTMLDivElement, DraggerProps>(
  function Dragger(props, ref) {
    return <Upload ref={ref} type="drag" {...props} />;
  },
);

// Attach Dragger and LIST_IGNORE as static properties
const CompoundedUpload = Object.assign(Upload, {
  Dragger,
  LIST_IGNORE: LIST_IGNORE as unknown as false,
});

export { CompoundedUpload as Upload };

// ── Inline icons (avoid adding to icons.tsx for upload-specific ones) ─

function EyeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor">
      <path d="M10 4C5 4 1.73 7.11 0 10c1.73 2.89 5 6 10 6s8.27-3.11 10-6c-1.73-2.89-5-6-10-6zm0 10a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm0-2a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor">
      <path d="M10 2a1 1 0 0 1 1 1v7.59l2.3-2.3a1 1 0 1 1 1.4 1.42l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.42L9 10.6V3a1 1 0 0 1 1-1zM3 15a1 1 0 0 1 1 1v1h12v-1a1 1 0 1 1 2 0v2a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1z" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 20 20" fill="currentColor">
      <path d="M10 4a1 1 0 0 1 1 1v4h4a1 1 0 1 1 0 2h-4v4a1 1 0 1 1-2 0v-4H5a1 1 0 1 1 0-2h4V5a1 1 0 0 1 1-1z" />
    </svg>
  );
}

function InboxIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 20 20" fill="currentColor">
      <path d="M4.5 3a1.5 1.5 0 0 0-1.42 1.02L1.5 9.5V15a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2V9.5l-1.58-5.48A1.5 1.5 0 0 0 15.5 3h-11zm0 2h11l1.27 4.5H13a1 1 0 0 0-.94.66l-.4 1.2a.5.5 0 0 1-.47.34H9.8a.5.5 0 0 1-.47-.34l-.4-1.2A1 1 0 0 0 8 9.5H3.23L4.5 5z" />
    </svg>
  );
}
