import { describe, expect, it } from "vitest";

import { SceneExportState } from "./scene_export_state";

type SceneElement = {
  id: string;
  version: number;
  isDeleted: boolean;
};

const element = (version: number): SceneElement => ({
  id: "shape-1",
  version,
  isDeleted: false,
});

describe("SceneExportState", () => {
  it("treats an empty scene as clean", () => {
    const state = new SceneExportState(null);

    expect(state.hasUnsavedChanges([])).toBe(false);
  });

  it("detects a scene that has never been exported", () => {
    const state = new SceneExportState(null);

    expect(state.hasUnsavedChanges([element(1)])).toBe(true);
  });

  it("treats the exported revision as clean", () => {
    const state = new SceneExportState(null);
    const fingerprint = state.markExported([element(1)]);
    const restored = new SceneExportState(fingerprint);

    expect(restored.hasUnsavedChanges([element(1)])).toBe(false);
  });

  it("detects edits made after export", () => {
    const state = new SceneExportState(null);
    state.markExported([element(1)]);

    expect(state.hasUnsavedChanges([element(2)])).toBe(true);
  });

  it("ignores deleted elements", () => {
    const state = new SceneExportState(null);

    expect(
      state.hasUnsavedChanges([{ ...element(1), isDeleted: true }]),
    ).toBe(false);
  });
});
