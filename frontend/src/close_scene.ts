import type { SceneRevisionElement } from "./scene_export_state";
import type { SceneExportState } from "./scene_export_state";

interface CloseSceneWindowOptions {
  elements: readonly SceneRevisionElement[];
  exportState: SceneExportState;
  hideWindow(): Promise<void>;
  clearDraft(): void;
  resetScene(): void;
}

export async function closeSceneWindow({
  elements,
  exportState,
  hideWindow,
  clearDraft,
  resetScene,
}: CloseSceneWindowOptions): Promise<void> {
  const shouldDiscard = exportState.hasUnsavedChanges(elements);

  await hideWindow();

  if (shouldDiscard) {
    clearDraft();
    resetScene();
  }
}
