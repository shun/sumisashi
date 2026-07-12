import { describe, expect, it } from "vitest";

import { localExcalidrawAssetPath } from "./excalidraw_assets";

describe("localExcalidrawAssetPath", () => {
  it.each([
    ["tauri://localhost/index.html", "tauri://localhost/"],
    ["https://example.test/app/index.html", "https://example.test/app/"],
    ["file:///Applications/Deno%20Shot/index.html", "file:///Applications/Deno%20Shot/"],
  ])("resolves assets beside %s", (locationHref, expected) => {
    expect(localExcalidrawAssetPath(locationHref)).toBe(expected);
  });
});
