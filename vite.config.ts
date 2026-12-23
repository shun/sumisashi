import { cpSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

import react from "@vitejs/plugin-react";
import { normalizePath } from "vite";
import { defineConfig } from "vitest/config";

const fontsDirectory = resolve(
  import.meta.dirname,
  "node_modules/@excalidraw/excalidraw/dist/prod/fonts",
);

export default defineConfig({
  root: "frontend",
  publicDir: false,
  clearScreen: false,
  plugins: [
    react(),
    {
      name: "excalidraw-offline-assets",
      // Excalidraw constructs font URLs at runtime, outside Vite's asset graph.
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url && /^\/fonts\/[a-z]+\/[a-z0-9-]+\.woff2$/i.test(req.url)) {
            req.url = `/@fs/${normalizePath(fontsDirectory)}${req.url.slice("/fonts".length)}`;
          }
          next();
        });
      },
      writeBundle({ dir }, bundle) {
        if (!dir) throw new Error("Missing build output directory");
        const fonts = resolve(dir, "fonts");
        cpSync(fontsDirectory, fonts, { recursive: true });
        for (const family of ["Assistant", "Cascadia", "Virgil", "Excalifont", "Xiaolai"]) {
          if (!readdirSync(resolve(fonts, family)).some((file) => file.endsWith(".woff2"))) {
            throw new Error(`Missing offline font: ${family}`);
          }
        }
        // Since 0.18 the Japanese locale is loaded via a dynamic import.
        if (!Object.keys(bundle).some((file) => file.includes("/ja-JP-"))) {
          throw new Error("Missing offline Excalidraw locale: ja-JP");
        }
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
