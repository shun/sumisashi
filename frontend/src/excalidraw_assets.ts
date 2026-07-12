export function localExcalidrawAssetPath(locationHref: string): string {
  return new URL("./", locationHref).href;
}
