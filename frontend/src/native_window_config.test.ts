import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const workspaceRoot = resolve(import.meta.dirname, "../..");

describe("native macOS window chrome", () => {
  it("uses native decorations without a custom dragging capability", () => {
    const config = JSON.parse(
      readFileSync(resolve(workspaceRoot, "src-tauri/tauri.conf.json"), "utf8"),
    );
    const capability = JSON.parse(
      readFileSync(
        resolve(workspaceRoot, "src-tauri/capabilities/main.json"),
        "utf8",
      ),
    );

    expect(config.app.windows[0].decorations).toBe(true);
    expect(capability.permissions).not.toContain(
      "core:window:allow-start-dragging",
    );
  });
});
