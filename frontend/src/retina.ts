export interface PixelSize {
  width: number;
  height: number;
}

export interface MonitorPixelSize extends PixelSize {
  scaleFactor: number;
}

export interface Viewport {
  width: number;
  height: number;
  zoom: number;
  scrollX: number;
  scrollY: number;
}

export interface ImagePlacement extends PixelSize {
  x: number;
  y: number;
  fitViewport: boolean;
}

function positive(value: number, name: string): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name}は正の有限値である必要があります`);
  }
  return value;
}

export function logicalImageSize(
  physical: PixelSize,
  sourcePixelRatio: number,
): PixelSize {
  const ratio = positive(sourcePixelRatio, "sourcePixelRatio");
  return {
    width: positive(physical.width, "physical.width") / ratio,
    height: positive(physical.height, "physical.height") / ratio,
  };
}

export function inferSourcePixelRatio(
  physical: PixelSize,
  monitors: readonly MonitorPixelSize[],
  fallbackScaleFactor: number,
): number {
  const matchingMonitor = monitors.find(
    (monitor) =>
      monitor.width === physical.width && monitor.height === physical.height,
  );
  return matchingMonitor?.scaleFactor ?? fallbackScaleFactor;
}

export function placeImageAtViewportCenter(
  physical: PixelSize,
  sourcePixelRatio: number,
  viewport: Viewport,
  fitThreshold = 0.95,
): ImagePlacement {
  const logical = logicalImageSize(physical, sourcePixelRatio);
  const zoom = positive(viewport.zoom, "viewport.zoom");
  const visibleWidth = positive(viewport.width, "viewport.width") / zoom;
  const visibleHeight = positive(viewport.height, "viewport.height") / zoom;
  const centerX = visibleWidth / 2 - viewport.scrollX;
  const centerY = visibleHeight / 2 - viewport.scrollY;

  return {
    ...logical,
    x: centerX - logical.width / 2,
    y: centerY - logical.height / 2,
    fitViewport:
      logical.width > visibleWidth * fitThreshold ||
      logical.height > visibleHeight * fitThreshold,
  };
}

export function exportScaleForPixelRatio(
  devicePixelRatio: number,
  sourcePixelRatios: readonly number[],
): number {
  return Math.max(
    1,
    positive(devicePixelRatio || 1, "devicePixelRatio"),
    ...sourcePixelRatios.map((ratio) => positive(ratio, "sourcePixelRatio")),
  );
}
