import { describe, expect, it } from "vitest";

import { prepareClipboardImage } from "./image_insertion_model";

describe("clipboard image insertion", () => {
  it("binds the BinaryFile and image element to the same fileId", () => {
    const fileId = "clipboard-file" as never;
    const insertion = prepareClipboardImage(
      { width: 400, height: 200, rgba: new Uint8Array(400 * 200 * 4) },
      "data:image/png;base64,AA==" as never,
      2,
      { width: 1000, height: 800, zoom: 1, scrollX: 0, scrollY: 0 },
      fileId,
      123,
    );

    expect(insertion.file.id).toBe(fileId);
    expect(insertion.element.fileId).toBe(fileId);
    expect(insertion.element).toMatchObject({
      width: 200,
      height: 100,
      x: 400,
      y: 350,
    });
  });
});
