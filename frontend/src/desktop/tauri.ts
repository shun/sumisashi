import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { availableMonitors, getCurrentWindow } from "@tauri-apps/api/window";
import { save } from "@tauri-apps/plugin-dialog";

export function ensurePngFileName(fileName: string): string {
  return fileName.toLowerCase().endsWith(".png") ? fileName : `${fileName}.png`;
}

export async function hideAppWindow(): Promise<void> {
  await invoke("hide_main_window");
}

export async function getDisplayScaleFactor(): Promise<number> {
  return await getCurrentWindow().scaleFactor();
}

export async function getMonitorPixelSizes(): Promise<
  Array<{ width: number; height: number; scaleFactor: number }>
> {
  return (await availableMonitors()).map((monitor) => ({
    width: monitor.size.width,
    height: monitor.size.height,
    scaleFactor: monitor.scaleFactor,
  }));
}

export async function onNativeCloseRequested(
  callback: () => void,
): Promise<() => void> {
  return await listen("sumisashi://close-requested", callback);
}

export async function savePngBlob(
  suggestedName: string,
  blob: Blob,
): Promise<string | null> {
  const path = await save({
    title: "PNGを保存",
    defaultPath: ensurePngFileName(suggestedName),
    filters: [{ name: "PNG画像", extensions: ["png"] }],
  });
  if (!path) return null;

  return await invoke<string>("save_png", {
    path,
    bytes: Array.from(new Uint8Array(await blob.arrayBuffer())),
  });
}
