import { Image } from "@tauri-apps/api/image";
import {
  readImage,
  writeImage,
} from "@tauri-apps/plugin-clipboard-manager";

export interface ClipboardPixels {
  width: number;
  height: number;
  rgba: Uint8Array;
}

export function validateClipboardPixels(image: ClipboardPixels): void {
  const expectedLength = image.width * image.height * 4;
  if (
    !Number.isInteger(image.width) || image.width <= 0 ||
    !Number.isInteger(image.height) || image.height <= 0 ||
    image.rgba.length !== expectedLength
  ) {
    throw new Error("クリップボード画像のRGBAデータが不正です");
  }
}

export async function readClipboardPixels(
  { allowMissing = false } = {},
): Promise<ClipboardPixels | null> {
  const image = allowMissing
    ? await readImage().catch(() => null)
    : await readImage();
  if (!image) return null;
  try {
    const [size, rgba] = await Promise.all([image.size(), image.rgba()]);
    const pixels = { ...size, rgba };
    validateClipboardPixels(pixels);
    return pixels;
  } finally {
    await image.close();
  }
}

export async function rgbaToPngDataUrl(image: ClipboardPixels): Promise<string> {
  validateClipboardPixels(image);
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("画像変換用Canvasを初期化できませんでした");
  context.putImageData(
    new ImageData(new Uint8ClampedArray(image.rgba), image.width, image.height),
    0,
    0,
  );
  return canvas.toDataURL("image/png");
}

export async function writePngBlob(blob: Blob): Promise<void> {
  const image = await Image.fromBytes(new Uint8Array(await blob.arrayBuffer()));
  try {
    await writeImage(image);
  } finally {
    await image.close();
  }
}
