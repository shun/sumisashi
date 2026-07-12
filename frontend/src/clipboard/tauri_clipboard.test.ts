import { describe, expect, it } from "vitest";

import { validateClipboardPixels } from "./tauri_clipboard";

describe("Tauri clipboard image boundary", () => {
  it("accepts row-major RGBA matching the physical dimensions", () => {
    expect(() => validateClipboardPixels({
      width: 2,
      height: 1,
      rgba: new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255]),
    })).not.toThrow();
  });

  it("rejects truncated RGBA data", () => {
    expect(() => validateClipboardPixels({
      width: 2,
      height: 1,
      rgba: new Uint8Array(4),
    })).toThrow("RGBA");
  });
});
