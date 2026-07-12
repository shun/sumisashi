import { describe, expect, it } from "vitest";

import { ensurePngFileName } from "./tauri";

describe("Tauri desktop boundary", () => {
  it("normalizes PNG file names", () => {
    expect(ensurePngFileName("drawing")).toBe("drawing.png");
    expect(ensurePngFileName("drawing.PNG")).toBe("drawing.PNG");
  });

});
