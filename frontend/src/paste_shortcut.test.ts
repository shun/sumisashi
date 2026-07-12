import { describe, expect, it } from "vitest";

import { isPasteShortcut } from "./paste_shortcut";

describe("isPasteShortcut", () => {
  it("accepts the macOS Command+V shortcut", () => {
    expect(isPasteShortcut({ key: "v", metaKey: true, ctrlKey: false }))
      .toBe(true);
  });

  it("accepts the Windows and Linux Ctrl+V shortcut", () => {
    expect(isPasteShortcut({ key: "V", metaKey: false, ctrlKey: true }))
      .toBe(true);
  });

  it("rejects V without a platform modifier", () => {
    expect(isPasteShortcut({ key: "v", metaKey: false, ctrlKey: false }))
      .toBe(false);
  });
});
