import { describe, expect, it } from "vitest";

import { scaledExportDimensions } from "./png_export";

describe("PNG export dimensions", () => {
  it("renders a 2x logical scene at physical-pixel resolution", () => {
    expect(scaledExportDimensions(1820, 1189, 2)).toEqual({
      width: 3640,
      height: 2378,
      scale: 2,
    });
  });
});
