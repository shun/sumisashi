import { describe, expect, it, vi } from "vitest";

import {
  activateAnnotationRectangle,
  centerImageInViewport,
  ImageInsertionTracker,
} from "./annotation_tool";

describe("annotation rectangle tool", () => {
  it("uses the first scene observation as a baseline", () => {
    const tracker = new ImageInsertionTracker();

    expect(
      tracker.observe([
        {
          id: "restored-image",
          type: "image",
          isDeleted: false,
          width: 100,
          height: 100,
        },
      ]),
    ).toBeNull();
  });

  it("detects an image inserted after the baseline", () => {
    const tracker = new ImageInsertionTracker();
    tracker.observe([
      {
        id: "existing-image",
        type: "image",
        isDeleted: false,
        width: 100,
        height: 100,
      },
    ]);

    expect(
      tracker.observe([
        {
          id: "existing-image",
          type: "image",
          isDeleted: false,
          width: 100,
          height: 100,
        },
        {
          id: "new-image",
          type: "image",
          fileId: "new-file",
          isDeleted: false,
          width: 200,
          height: 100,
        },
      ], new Set(["new-file"])),
    ).toBe("new-image");
  });

  it("waits until the inserted image dimensions are known", () => {
    const tracker = new ImageInsertionTracker();
    tracker.observe([]);

    expect(
      tracker.observe([
        {
          id: "new-image",
          type: "image",
          fileId: "file",
          width: 0,
          height: 0,
        },
      ], new Set(["file"])),
    ).toBeNull();
    expect(
      tracker.observe([
        {
          id: "new-image",
          type: "image",
          fileId: "file",
          width: 200,
          height: 100,
        },
      ], new Set(["file"])),
    ).toBe("new-image");
  });

  it("waits until the inserted image binary is available", () => {
    const tracker = new ImageInsertionTracker();
    tracker.observe([]);

    const image = {
      id: "new-image",
      type: "image",
      fileId: "file",
      width: 200,
      height: 100,
    };
    expect(tracker.observe([image], new Set())).toBeNull();
    expect(tracker.observe([image], new Set(["file"]))).toBe("new-image");
  });

  it("does not treat text or deleted images as an insertion", () => {
    const tracker = new ImageInsertionTracker();
    tracker.observe([]);

    expect(
      tracker.observe([
        {
          id: "text",
          type: "text",
          isDeleted: false,
          width: 10,
          height: 10,
        },
        {
          id: "deleted-image",
          type: "image",
          isDeleted: true,
          width: 100,
          height: 100,
        },
      ]),
    ).toBeNull();
  });

  it("centers the image in the visible scene at the current zoom and scroll", () => {
    const elements = [
      {
        id: "image",
        type: "image",
        isDeleted: false,
        x: 0,
        y: 0,
        width: 200,
        height: 100,
      },
    ];

    expect(
      centerImageInViewport(elements, "image", {
        width: 1000,
        height: 800,
        zoom: 2,
        scrollX: -50,
        scrollY: 20,
      }),
    ).toEqual([
      {
        ...elements[0],
        x: 200,
        y: 130,
      },
    ]);
  });

  it("activates a rounded red annotation rectangle with the requested style", () => {
    const updateScene = vi.fn();
    const setActiveTool = vi.fn();

    activateAnnotationRectangle({ updateScene, setActiveTool });

    expect(updateScene).toHaveBeenCalledWith({
      appState: {
        currentItemStrokeColor: "#fa5252",
        currentItemStrokeWidth: 4,
        currentItemStrokeStyle: "dashed",
        currentItemRoughness: 2,
        currentItemRoundness: "round",
      },
    });
    expect(setActiveTool).toHaveBeenCalledWith({ type: "rectangle" });
  });
});
