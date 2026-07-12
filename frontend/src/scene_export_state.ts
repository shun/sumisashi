export interface SceneRevisionElement {
  id: string;
  version: number;
  isDeleted?: boolean;
}

function fingerprint(
  elements: readonly SceneRevisionElement[],
): string {
  return JSON.stringify(
    elements
      .filter((element) => !element.isDeleted)
      .map(({ id, version }) => [id, version]),
  );
}

const EMPTY_SCENE_FINGERPRINT = fingerprint([]);

export class SceneExportState {
  #exportedFingerprint: string | null;

  constructor(exportedFingerprint: string | null) {
    this.#exportedFingerprint = exportedFingerprint;
  }

  hasUnsavedChanges(elements: readonly SceneRevisionElement[]): boolean {
    const currentFingerprint = fingerprint(elements);
    return currentFingerprint !== EMPTY_SCENE_FINGERPRINT &&
      currentFingerprint !== this.#exportedFingerprint;
  }

  markExported(elements: readonly SceneRevisionElement[]): string {
    const exportedFingerprint = fingerprint(elements);
    this.#exportedFingerprint = exportedFingerprint;
    return exportedFingerprint;
  }
}
