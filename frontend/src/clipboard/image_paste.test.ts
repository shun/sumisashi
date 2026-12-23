import { Image } from "@tauri-apps/api/image";
import { readImage } from "@tauri-apps/plugin-clipboard-manager";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { readPastedImage } from "./image_paste";

vi.mock("@tauri-apps/plugin-clipboard-manager", () => ({ readImage: vi.fn() }));

class PasteTarget {
  constructor(
    readonly tagName: string,
    readonly isContentEditable = false,
  ) {}
}

function pasteEvent(
  data: {
    items?: { kind: string; type: string }[];
    files?: { type: string }[];
    types?: string[];
    getData?: (type: string) => string;
  } | null,
  target = new PasteTarget("CANVAS"),
) {
  const event = new Event("paste", { cancelable: true }) as ClipboardEvent;
  Object.defineProperties(event, {
    clipboardData: {
      value: data && { items: [], files: [], types: [], getData: () => "", ...data },
    },
    target: { value: target },
  });
  vi.spyOn(event, "stopPropagation");
  return event;
}

const pixels = { width: 1, height: 1, rgba: new Uint8Array([255, 0, 0, 255]) };

function mockImage() {
  const image = new Image(1);
  vi.spyOn(image, "size").mockResolvedValue({ width: 1, height: 1 });
  vi.spyOn(image, "rgba").mockResolvedValue(pixels.rgba);
  vi.spyOn(image, "close").mockResolvedValue(undefined);
  vi.mocked(readImage).mockResolvedValueOnce(image);
  return image;
}

async function expectStandardPaste(event: ClipboardEvent) {
  expect(await readPastedImage(event)).toBeNull();
  expect(readImage).not.toHaveBeenCalled();
  expect(event.defaultPrevented).toBe(false);
  expect(event.stopPropagation).not.toHaveBeenCalled();
}

describe("readPastedImage", () => {
  beforeEach(() => {
    vi.stubGlobal("HTMLElement", PasteTarget);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.mocked(readImage).mockReset();
  });

  it.each([
    { items: [{ kind: "file", type: "image/png" }], types: ["Files", "text/html"] },
    { files: [{ type: "image/jpeg" }] },
    { types: ["image/tiff"] },
  ])("claims image data synchronously and reads it only once", async (data) => {
    const image = mockImage();
    const event = pasteEvent(data);
    const result = readPastedImage(event);
    expect(event.defaultPrevented).toBe(true);
    expect(event.stopPropagation).toHaveBeenCalledOnce();
    expect(await result).toEqual(pixels);
    expect(readImage).toHaveBeenCalledOnce();
    expect(image.close).toHaveBeenCalledOnce();
  });

  it.each([
    { items: [{ kind: "string", type: "text/plain" }], types: ["text/plain"] },
    { types: ["text/html", "text/plain"] },
    { files: [{ type: "application/pdf" }], types: ["Files"] },
    { types: ["Files"] },
    null,
  ])("leaves non-image paste events untouched", async (data) => {
    await expectStandardPaste(pasteEvent(data));
  });

  it.each([
    ["text/plain", '{"type":"excalidraw/clipboard","elements":[{"type":"rectangle"}]}'],
    ["text/html", "<b>墨さし</b>"],
    ["text/uri-list", "https://example.org/"],
  ])("preserves %s even when WebKit lists no types", async (type, value) => {
    await expectStandardPaste(pasteEvent({
      getData: (format) => format === type ? value : "",
    }));
  });

  it.each([
    new PasteTarget("TEXTAREA"),
    new PasteTarget("INPUT"),
    new PasteTarget("SPAN", true),
  ])("leaves paste in editable fields alone", async (target) => {
    await expectStandardPaste(pasteEvent({ types: ["image/png", "text/plain"] }, target));
  });

  it("ignores a paste already handled by another listener", async () => {
    const event = pasteEvent({ types: ["image/png"] });
    event.preventDefault();
    expect(await readPastedImage(event)).toBeNull();
    expect(readImage).not.toHaveBeenCalled();
    expect(event.stopPropagation).not.toHaveBeenCalled();
  });

  it("reads an image hidden by WebKitGTK without cancelling the event", async () => {
    mockImage();
    const event = pasteEvent({});
    expect(await readPastedImage(event)).toEqual(pixels);
    expect(readImage).toHaveBeenCalledOnce();
    expect(event.defaultPrevented).toBe(false);
    expect(event.stopPropagation).not.toHaveBeenCalled();
  });

  it("silently skips an empty clipboard", async () => {
    vi.mocked(readImage).mockRejectedValueOnce(new Error("No image"));
    const event = pasteEvent({});
    expect(await readPastedImage(event)).toBeNull();
    expect(event.defaultPrevented).toBe(false);
    expect(event.stopPropagation).not.toHaveBeenCalled();
  });

  it("still validates and closes an image found through the fallback", async () => {
    const image = mockImage();
    vi.mocked(image.rgba).mockResolvedValue(new Uint8Array(0));
    await expect(readPastedImage(pasteEvent({}))).rejects.toThrow("RGBA");
    expect(image.close).toHaveBeenCalledOnce();
  });

  it("surfaces a read failure for an explicitly advertised image", async () => {
    vi.mocked(readImage).mockRejectedValueOnce(new Error("Read failed"));
    await expect(readPastedImage(pasteEvent({ types: ["image/png"] })))
      .rejects.toThrow("Read failed");
  });
});
