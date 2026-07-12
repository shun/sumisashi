import { cpSync, existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const rootDirectory = import.meta.dirname;
const excalidrawAssetsDirectory = resolve(
  rootDirectory,
  "node_modules/@excalidraw/excalidraw/dist/excalidraw-assets",
);

const requiredOfflineAssets = [
  "Assistant-Regular.woff2",
  "Cascadia.woff2",
  "Virgil.woff2",
] as const;

function copyExcalidrawAssets(): void {
  const outputDirectory = resolve(rootDirectory, "public");
  for (const relativeDirectory of [
    "dist/excalidraw-assets",
    "excalidraw-assets",
  ]) {
    cpSync(
      excalidrawAssetsDirectory,
      resolve(outputDirectory, relativeDirectory),
      { recursive: true },
    );
  }

  for (const asset of requiredOfflineAssets) {
    if (!existsSync(resolve(outputDirectory, "excalidraw-assets", asset))) {
      throw new Error(`Offline Excalidraw asset is missing: ${asset}`);
    }
  }

  const localesDirectory = resolve(
    outputDirectory,
    "excalidraw-assets/locales",
  );
  if (
    !existsSync(localesDirectory) ||
    !readdirSync(localesDirectory).some((file) =>
      file.startsWith("ja-JP-json-") && file.endsWith(".js")
    )
  ) {
    throw new Error("Offline Excalidraw asset is missing: ja-JP locale");
  }
}

export default defineConfig({
  root: "frontend",
  publicDir: false,
  clearScreen: false,
  define: {
    "process.env.IS_PREACT": JSON.stringify("false"),
  },
  plugins: [
    react(),
    {
      name: "copy-excalidraw-fonts",
      closeBundle() {
        copyExcalidrawAssets();
      },
    },
  ],
  build: {
    outDir: "../public",
    emptyOutDir: true,
  },
  server: {
    port: 1420,
    strictPort: true,
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
