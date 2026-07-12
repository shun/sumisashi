import { describe, expect, it } from "vitest";

import {
  exportScaleForPixelRatio,
  inferSourcePixelRatio,
  logicalImageSize,
  placeImageAtViewportCenter,
} from "./retina";

describe("Retina image dimensions", () => {
  it("keeps 1x physical pixels as the logical size", () => {
    expect(logicalImageSize({ width: 1920, height: 1080 }, 1)).toEqual({
      width: 1920,
      height: 1080,
    });
  });

  it("maps a 2x screenshot to half-sized logical coordinates", () => {
    expect(logicalImageSize({ width: 3840, height: 2160 }, 2)).toEqual({
      width: 1920,
      height: 1080,
    });
  });

  it("infers a full-screen Retina screenshot from monitor pixels", () => {
    expect(inferSourcePixelRatio(
      { width: 3600, height: 2338 },
      [
        { width: 3840, height: 2160, scaleFactor: 1 },
        { width: 3600, height: 2338, scaleFactor: 2 },
      ],
      1,
    )).toBe(2);
  });

  it("falls back to the window scale for a cropped image", () => {
    expect(inferSourcePixelRatio(
      { width: 1200, height: 800 },
      [{ width: 3600, height: 2338, scaleFactor: 2 }],
      1,
    )).toBe(1);
  });

  it("centers the image without shrinking its element", () => {
    expect(
      placeImageAtViewportCenter(
        { width: 2400, height: 1600 },
        2,
        { width: 1000, height: 800, zoom: 2, scrollX: -50, scrollY: 20 },
      ),
    ).toEqual({
      width: 1200,
      height: 800,
      x: -300,
      y: -220,
      fitViewport: true,
    });
  });

  it("uses display zoom, not element resizing, for a large image", () => {
    const placement = placeImageAtViewportCenter(
      { width: 4000, height: 3000 },
      2,
      { width: 1200, height: 800, zoom: 1, scrollX: 0, scrollY: 0 },
    );

    expect(placement).toMatchObject({ width: 2000, height: 1500 });
    expect(placement.fitViewport).toBe(true);
  });

  it("exports at least at the source physical-pixel ratio", () => {
    expect(exportScaleForPixelRatio(1, [2])).toBe(2);
    expect(exportScaleForPixelRatio(2, [1])).toBe(2);
  });
});
