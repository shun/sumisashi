import { type ClipboardPixels, readClipboardPixels } from "./tauri_clipboard";

function isImageType(type: string): boolean {
  return type.startsWith("image/");
}

export async function readPastedImage(
  event: ClipboardEvent,
): Promise<ClipboardPixels | null> {
  const { clipboardData, target } = event;
  if (event.defaultPrevented || !clipboardData) return null;
  if (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA")
  ) return null;

  const { items, files, types } = clipboardData;
  const hasImage =
    Array.from(items).some(
      (item) => item.kind === "file" && isImageType(item.type),
    ) ||
    Array.from(files).some((file) => isImageType(file.type)) ||
    types.some(isImageType);
  if (hasImage) {
    // Excalidraw inserts image files before its onPaste hook runs.
    event.preventDefault();
    event.stopPropagation();
    return readClipboardPixels();
  }

  // WebKitGTK can expose empty lists even for a PNG or readable text.
  // Probe for an image only when the WebView has no usable data.
  if (
    items.length || files.length || types.length ||
    clipboardData.getData("text/plain") ||
    clipboardData.getData("text/html") ||
    clipboardData.getData("text/uri-list")
  ) return null;

  return readClipboardPixels({ allowMissing: true });
}
