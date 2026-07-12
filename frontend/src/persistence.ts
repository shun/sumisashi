import { loadFromBlob, serializeAsJSON } from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/types/element/types";
import type {
  AppState,
  BinaryFiles,
  ExcalidrawInitialDataState,
} from "@excalidraw/excalidraw/types/types";

const STORAGE_KEY = "sumisashi.scene.v1";
const EXPORTED_FINGERPRINT_KEY = "sumisashi.exported-fingerprint.v1";
const SOURCE_PIXEL_RATIOS_KEY = "sumisashi.source-pixel-ratios.v1";

export function loadExportedSceneFingerprint(): string | null {
  return localStorage.getItem(EXPORTED_FINGERPRINT_KEY);
}

export function persistExportedSceneFingerprint(fingerprint: string): void {
  localStorage.setItem(EXPORTED_FINGERPRINT_KEY, fingerprint);
}

export function clearPersistedScene(): void {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(EXPORTED_FINGERPRINT_KEY);
  localStorage.removeItem(SOURCE_PIXEL_RATIOS_KEY);
}

export function loadPersistedSourcePixelRatios(): number[] {
  try {
    const value = JSON.parse(localStorage.getItem(SOURCE_PIXEL_RATIOS_KEY) ?? "[]");
    return Array.isArray(value)
      ? value.filter((ratio): ratio is number =>
        typeof ratio === "number" && Number.isFinite(ratio) && ratio > 0
      )
      : [];
  } catch {
    return [];
  }
}

export function persistSourcePixelRatios(ratios: readonly number[]): void {
  localStorage.setItem(SOURCE_PIXEL_RATIOS_KEY, JSON.stringify(ratios));
}

export async function loadPersistedScene(): Promise<
  ExcalidrawInitialDataState
> {
  const serialized = localStorage.getItem(STORAGE_KEY);
  if (!serialized) {
    return { appState: { viewBackgroundColor: "#ffffff" } };
  }

  try {
    return await loadFromBlob(
      new Blob([serialized], { type: "application/json" }),
      null,
      null,
    );
  } catch (error: unknown) {
    console.warn("保存済みシーンを復元できませんでした", error);
    localStorage.removeItem(STORAGE_KEY);
    return { appState: { viewBackgroundColor: "#ffffff" } };
  }
}

export function persistScene(
  elements: readonly ExcalidrawElement[],
  appState: AppState,
  files: BinaryFiles,
): void {
  const serialized = serializeAsJSON(
    elements,
    {
      viewBackgroundColor: appState.viewBackgroundColor,
      exportBackground: appState.exportBackground,
      exportScale: appState.exportScale,
      theme: appState.theme,
    },
    files,
    "local",
  );
  localStorage.setItem(STORAGE_KEY, serialized);
}
