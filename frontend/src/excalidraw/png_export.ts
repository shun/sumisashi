export function scaledExportDimensions(
  width: number,
  height: number,
  scale: number,
): { width: number; height: number; scale: number } {
  return {
    width: Math.ceil(width * scale),
    height: Math.ceil(height * scale),
    scale,
  };
}
