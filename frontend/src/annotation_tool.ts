export interface SceneElementLike {
  id: string;
  type: string;
  isDeleted?: boolean;
  width: number;
  height: number;
  fileId?: string | null;
}

interface PositionableSceneElement extends SceneElementLike {
  x: number;
  y: number;
}

interface ViewportTransform {
  width: number;
  height: number;
  zoom: number;
  scrollX: number;
  scrollY: number;
}

interface AnnotationToolApi {
  updateScene(scene: {
    appState: {
      currentItemStrokeColor: string;
      currentItemStrokeWidth: number;
      currentItemStrokeStyle: "dashed";
      currentItemRoughness: number;
      currentItemRoundness: "round";
    };
  }): void;
  setActiveTool(tool: { type: "rectangle" }): void;
}

function imageElementIds(
  elements: readonly SceneElementLike[],
): Set<string> {
  return new Set(
    elements
      .filter((element) => element.type === "image" && !element.isDeleted)
      .map((element) => element.id),
  );
}

export class ImageInsertionTracker {
  #previousImageIds: ReadonlySet<string> | null = null;
  #pendingImageIds = new Set<string>();

  observe(
    elements: readonly SceneElementLike[],
    availableFileIds: ReadonlySet<string> = new Set(),
  ): string | null {
    const currentImageIds = imageElementIds(elements);
    if (this.#previousImageIds === null) {
      this.#previousImageIds = currentImageIds;
      return null;
    }

    for (const id of currentImageIds) {
      if (!this.#previousImageIds.has(id)) this.#pendingImageIds.add(id);
    }
    this.#previousImageIds = currentImageIds;

    for (const id of this.#pendingImageIds) {
      const image = elements.find((element) =>
        element.id === id && element.type === "image" && !element.isDeleted
      );
      if (!image) {
        this.#pendingImageIds.delete(id);
        continue;
      }
      if (
        image.width > 0 && image.height > 0 && image.fileId &&
        availableFileIds.has(image.fileId)
      ) {
        this.#pendingImageIds.delete(id);
        return id;
      }
    }

    return null;
  }
}

export function centerImageInViewport<T extends PositionableSceneElement>(
  elements: readonly T[],
  imageId: string,
  viewport: ViewportTransform,
): T[] {
  const centerX = viewport.width / (2 * viewport.zoom) - viewport.scrollX;
  const centerY = viewport.height / (2 * viewport.zoom) - viewport.scrollY;

  return elements.map((element) =>
    element.id === imageId
      ? {
        ...element,
        x: centerX - element.width / 2,
        y: centerY - element.height / 2,
      }
      : element
  );
}

export function activateAnnotationRectangle(api: AnnotationToolApi): void {
  api.updateScene({
    appState: {
      currentItemStrokeColor: "#fa5252",
      currentItemStrokeWidth: 4,
      currentItemStrokeStyle: "dashed",
      currentItemRoughness: 2,
      currentItemRoundness: "round",
    },
  });
  api.setActiveTool({ type: "rectangle" });
}
