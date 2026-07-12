import { describe, expect, it, vi } from "vitest";

import { closeSceneWindow } from "./close_scene";
import { SceneExportState } from "./scene_export_state";

const changedElement = {
  id: "shape-1",
  version: 1,
  isDeleted: false,
};

describe("closeSceneWindow", () => {
  it("clears and resets an unsaved scene after hiding succeeds", async () => {
    const hideWindow = vi.fn().mockResolvedValue(undefined);
    const clearDraft = vi.fn();
    const resetScene = vi.fn();

    await closeSceneWindow({
      elements: [changedElement],
      exportState: new SceneExportState(null),
      hideWindow,
      clearDraft,
      resetScene,
    });

    expect(hideWindow).toHaveBeenCalledOnce();
    expect(clearDraft).toHaveBeenCalledOnce();
    expect(resetScene).toHaveBeenCalledOnce();
  });

  it("keeps an exported scene", async () => {
    const exportState = new SceneExportState(null);
    exportState.markExported([changedElement]);
    const clearDraft = vi.fn();
    const resetScene = vi.fn();

    await closeSceneWindow({
      elements: [changedElement],
      exportState,
      hideWindow: vi.fn().mockResolvedValue(undefined),
      clearDraft,
      resetScene,
    });

    expect(clearDraft).not.toHaveBeenCalled();
    expect(resetScene).not.toHaveBeenCalled();
  });

  it("does not discard the scene when hiding fails", async () => {
    const clearDraft = vi.fn();
    const resetScene = vi.fn();

    await expect(
      closeSceneWindow({
        elements: [changedElement],
        exportState: new SceneExportState(null),
        hideWindow: vi.fn().mockRejectedValue(new Error("hide failed")),
        clearDraft,
        resetScene,
      }),
    ).rejects.toThrow("hide failed");

    expect(clearDraft).not.toHaveBeenCalled();
    expect(resetScene).not.toHaveBeenCalled();
  });
});
