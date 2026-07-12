import { convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type {
  ExcalidrawElement,
  ExcalidrawImageElement,
  FileId,
} from "@excalidraw/excalidraw/types/element/types";
import type {
  BinaryFileData,
  DataURL,
  ExcalidrawImperativeAPI,
} from "@excalidraw/excalidraw/types/types";

import { activateAnnotationRectangle } from "../annotation_tool";
import type { ClipboardPixels } from "../clipboard/tauri_clipboard";
import { prepareClipboardImage } from "./image_insertion_model";

interface InsertClipboardImageOptions {
  api: ExcalidrawImperativeAPI;
  pixels: ClipboardPixels;
  dataUrl: DataURL;
  sourcePixelRatio: number;
  fileId?: FileId;
  now?: number;
}

export interface InsertedImage {
  element: ExcalidrawImageElement;
  file: BinaryFileData;
  sourcePixelRatio: number;
}

export function createClipboardImageInsertion({
  api,
  pixels,
  dataUrl,
  sourcePixelRatio,
  fileId = crypto.randomUUID() as FileId,
  now = Date.now(),
}: InsertClipboardImageOptions): InsertedImage {
  const appState = api.getAppState();
  const prepared = prepareClipboardImage(
    pixels,
    dataUrl,
    sourcePixelRatio,
    {
      width: appState.width,
      height: appState.height,
      zoom: appState.zoom.value,
      scrollX: appState.scrollX,
      scrollY: appState.scrollY,
    },
    fileId,
    now,
  );
  const [element] = convertToExcalidrawElements([prepared.element]);
  if (element?.type !== "image") {
    throw new Error("Excalidraw画像要素を作成できませんでした");
  }

  return {
    element,
    file: prepared.file,
    sourcePixelRatio,
  };
}

export function commitClipboardImageInsertion(
  api: ExcalidrawImperativeAPI,
  insertion: InsertedImage,
): void {
  api.addFiles([insertion.file]);
  api.updateScene({
    elements: [
      ...api.getSceneElements(),
      insertion.element,
    ] as readonly ExcalidrawElement[],
  });

  const appState = api.getAppState();
  const visibleWidth = appState.width / appState.zoom.value;
  const visibleHeight = appState.height / appState.zoom.value;
  if (
    insertion.element.width > visibleWidth * 0.95 ||
    insertion.element.height > visibleHeight * 0.95
  ) {
    api.scrollToContent(insertion.element, {
      fitToViewport: true,
      viewportZoomFactor: 0.9,
      animate: false,
    });
  } else {
    api.scrollToContent(insertion.element, {
      fitToContent: false,
      animate: false,
    });
  }

  requestAnimationFrame(() => activateAnnotationRectangle(api));
}
