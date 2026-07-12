import type { FileId } from "@excalidraw/excalidraw/types/element/types";
import type { BinaryFileData, DataURL } from "@excalidraw/excalidraw/types/types";

import type { ClipboardPixels } from "../clipboard/tauri_clipboard";
import { placeImageAtViewportCenter } from "../retina";
import type { Viewport } from "../retina";

export interface PreparedClipboardImage {
  file: BinaryFileData;
  element: {
    type: "image";
    x: number;
    y: number;
    width: number;
    height: number;
    fileId: FileId;
    status: "saved";
    scale: [number, number];
  };
  fitViewport: boolean;
}

export function prepareClipboardImage(
  pixels: ClipboardPixels,
  dataUrl: DataURL,
  sourcePixelRatio: number,
  viewport: Viewport,
  fileId: FileId,
  now: number,
): PreparedClipboardImage {
  const placement = placeImageAtViewportCenter(
    pixels,
    sourcePixelRatio,
    viewport,
  );
  return {
    file: {
      id: fileId,
      dataURL: dataUrl,
      mimeType: "image/png",
      created: now,
      lastRetrieved: now,
    },
    element: {
      type: "image",
      x: placement.x,
      y: placement.y,
      width: placement.width,
      height: placement.height,
      fileId,
      status: "saved",
      scale: [1, 1],
    },
    fitViewport: placement.fitViewport,
  };
}
