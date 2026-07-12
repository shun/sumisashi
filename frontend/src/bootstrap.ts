import { localExcalidrawAssetPath } from "./excalidraw_assets";

declare global {
  var EXCALIDRAW_ASSET_PATH: string;

  interface Window {
    EXCALIDRAW_ASSET_PATH: string;
  }
}

// Excalidraw falls back to its CDN when this is not set. Resolve from the
// document URL so packaged custom/file protocols also keep every asset local.
globalThis.EXCALIDRAW_ASSET_PATH = localExcalidrawAssetPath(
  globalThis.location.href,
);

void import("./main");
