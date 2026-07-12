import {
  Excalidraw,
  exportToBlob,
  WelcomeScreen,
} from "@excalidraw/excalidraw";
import type {
  ExcalidrawElement,
  ExcalidrawImageElement,
} from "@excalidraw/excalidraw/types/element/types";
import type {
  AppState,
  BinaryFiles,
  ExcalidrawImperativeAPI,
} from "@excalidraw/excalidraw/types/types";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  activateAnnotationRectangle,
  ImageInsertionTracker,
} from "./annotation_tool";
import {
  readClipboardPixels,
  rgbaToPngDataUrl,
  writePngBlob,
} from "./clipboard/tauri_clipboard";
import { closeSceneWindow } from "./close_scene";
import {
  getDisplayScaleFactor,
  getMonitorPixelSizes,
  hideAppWindow,
  onNativeCloseRequested,
  savePngBlob,
} from "./desktop/tauri";
import {
  commitClipboardImageInsertion,
  createClipboardImageInsertion,
} from "./excalidraw/image_insertion";
import { scaledExportDimensions } from "./excalidraw/png_export";
import {
  clearPersistedScene,
  loadExportedSceneFingerprint,
  loadPersistedScene,
  loadPersistedSourcePixelRatios,
  persistExportedSceneFingerprint,
  persistScene,
  persistSourcePixelRatios,
} from "./persistence";
import { isPasteShortcut } from "./paste_shortcut";
import { SceneExportState } from "./scene_export_state";
import { exportScaleForPixelRatio, inferSourcePixelRatio } from "./retina";

const AUTOSAVE_DELAY_MS = 500;

function defaultPngName(): string {
  return `sumisashi-${new Date().toISOString().replace(/[:.]/g, "-")}.png`;
}

export function App() {
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const [status, setStatus] = useState("準備中…");
  const [busy, setBusy] = useState(false);
  const initialData = useMemo(() => loadPersistedScene(), []);
  const exportState = useRef(
    new SceneExportState(loadExportedSceneFingerprint()),
  );
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const imagePlacementTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const annotationActivationFrame = useRef<number | null>(null);
  const imageInsertionTracker = useRef(new ImageInsertionTracker());
  const sourcePixelRatios = useRef<number[]>(loadPersistedSourcePixelRatios());
  const latestScene = useRef<
    {
      elements: readonly ExcalidrawElement[];
      appState: AppState;
      files: BinaryFiles;
    } | null
  >(null);

  const handleChange = useCallback(
    (
      elements: readonly ExcalidrawElement[],
      appState: AppState,
      files: BinaryFiles,
    ) => {
      latestScene.current = { elements, appState, files };
      const insertedImageId = imageInsertionTracker.current.observe(
        elements,
        new Set(Object.keys(files)),
      );
      if (insertedImageId && api) {
        const insertedImage = elements.find(
          (element): element is ExcalidrawImageElement =>
            element.id === insertedImageId && element.type === "image",
        );
        const insertedFile = insertedImage?.fileId
          ? files[insertedImage.fileId]
          : undefined;
        if (!insertedFile) return;

        if (annotationActivationFrame.current !== null) {
          cancelAnimationFrame(annotationActivationFrame.current);
        }
        if (imagePlacementTimer.current !== null) {
          clearTimeout(imagePlacementTimer.current);
        }
        imagePlacementTimer.current = setTimeout(() => {
          const currentImage = api.getSceneElements().find((element) =>
            element.id === insertedImageId
          );
          if (currentImage) {
            api.scrollToContent(currentImage, {
              fitToContent: false,
              animate: false,
            });
          }

          // Excalidrawの貼り付け完了処理がツール選択を上書きするため、
          // 中央配置のさらに次のフレームで矩形ツールへ切り替える。
          annotationActivationFrame.current = requestAnimationFrame(() => {
            activateAnnotationRectangle(api);
            annotationActivationFrame.current = null;
          });
          imagePlacementTimer.current = null;
        }, 1000);
      }

      if (saveTimer.current !== null) {
        clearTimeout(saveTimer.current);
      }
      saveTimer.current = setTimeout(() => {
        try {
          persistScene(elements, appState, files);
          setStatus("自動保存済み");
        } catch (error: unknown) {
          console.error(error);
          setStatus("自動保存に失敗しました");
        }
      }, AUTOSAVE_DELAY_MS);
    },
    [api],
  );

  useEffect(() => {
    return () => {
      if (annotationActivationFrame.current !== null) {
        cancelAnimationFrame(annotationActivationFrame.current);
      }
      if (imagePlacementTimer.current !== null) {
        clearTimeout(imagePlacementTimer.current);
      }
      if (saveTimer.current !== null) {
        clearTimeout(saveTimer.current);
      }
      const scene = latestScene.current;
      if (scene) {
        try {
          persistScene(scene.elements, scene.appState, scene.files);
        } catch (error: unknown) {
          console.error("終了時の自動保存に失敗しました", error);
        }
      }
    };
  }, []);

  const createPngBlob = useCallback(async (): Promise<Blob> => {
    if (!api) throw new Error("エディターを初期化中です");
    const elements = api.getSceneElements();
    if (elements.length === 0) throw new Error("保存する要素がありません");

    const exportScale = exportScaleForPixelRatio(
      await getDisplayScaleFactor(),
      sourcePixelRatios.current,
    );
    return await exportToBlob({
      elements,
      appState: {
        ...api.getAppState(),
        exportBackground: true,
        exportScale,
      },
      files: api.getFiles(),
      mimeType: "image/png",
      getDimensions: (width, height) =>
        scaledExportDimensions(width, height, exportScale),
    });
  }, [api]);

  const run = useCallback(async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error: unknown) {
      console.error(error);
      setStatus(error instanceof Error ? error.message : "操作に失敗しました");
    } finally {
      setBusy(false);
    }
  }, []);

  const savePng = useCallback(() => {
    void run(async () => {
      const elements = api?.getSceneElements() ?? [];
      const path = await savePngBlob(defaultPngName(), await createPngBlob());
      if (!path) {
        setStatus("保存をキャンセルしました");
        return;
      }
      persistExportedSceneFingerprint(
        exportState.current.markExported(elements),
      );
      setStatus(`保存しました: ${path}`);
    });
  }, [api, createPngBlob, run]);

  const copyPng = useCallback(() => {
    void run(async () => {
      const blob = await createPngBlob();
      await writePngBlob(blob);
      const elements = api?.getSceneElements() ?? [];
      persistExportedSceneFingerprint(
        exportState.current.markExported(elements),
      );
      setStatus("PNGをクリップボードへコピーしました");
    });
  }, [api, createPngBlob, run]);

  const pasteImage = useCallback(async () => {
    if (!api) return;
    const pixels = await readClipboardPixels();
    const sourcePixelRatio = inferSourcePixelRatio(
      pixels,
      await getMonitorPixelSizes(),
      await getDisplayScaleFactor(),
    );
    const insertion = createClipboardImageInsertion({
      api,
      pixels,
      dataUrl: await rgbaToPngDataUrl(pixels) as never,
      sourcePixelRatio,
    });
    sourcePixelRatios.current.push(sourcePixelRatio);
    persistSourcePixelRatios(sourcePixelRatios.current);
    commitClipboardImageInsertion(api, insertion);
    setStatus(
      `画像を貼り付けました: ${pixels.width}×${pixels.height}px / ` +
      `${insertion.element.width}×${insertion.element.height} logical`,
    );
  }, [api]);

  const handlePasteShortcut = useCallback((event: globalThis.KeyboardEvent) => {
    if (!isPasteShortcut(event)) return;

    event.preventDefault();
    event.stopPropagation();
    void pasteImage().catch((error: unknown) => {
      console.error(error);
      setStatus(error instanceof Error ? error.message : "画像を貼り付けられませんでした");
    });
  }, [pasteImage]);

  useEffect(() => {
    globalThis.addEventListener("keydown", handlePasteShortcut, true);
    return () => globalThis.removeEventListener("keydown", handlePasteShortcut, true);
  }, [handlePasteShortcut]);

  const closeWindow = useCallback(() => {
    if (!api) return;

    void closeSceneWindow({
      elements: api.getSceneElements(),
      exportState: exportState.current,
      hideWindow: hideAppWindow,
      clearDraft: clearPersistedScene,
      resetScene: () => {
        if (saveTimer.current !== null) {
          clearTimeout(saveTimer.current);
          saveTimer.current = null;
        }
        latestScene.current = null;
        api.resetScene();
      },
    }).catch((error: unknown) => {
      console.error(error);
      const message = error && typeof error === "object" && "message" in error
        ? String(error.message)
        : String(error);
      setStatus(`ウィンドウを閉じられませんでした: ${message}`);
    });
  }, [api]);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    void onNativeCloseRequested(closeWindow).then((dispose) => {
      unlisten = dispose;
    });
    return () => unlisten?.();
  }, [closeWindow]);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-title">
          <div className="brand">
            <strong>Sumisashi</strong>
            <span>画像を貼り付けて、すぐ注釈</span>
          </div>
        </div>
        <div className="app-actions">
          <span className="status" role="status" aria-live="polite">
            {status}
          </span>
          <button type="button" onClick={copyPng} disabled={busy || !api}>
            PNGをコピー
          </button>
          <button
            type="button"
            className="primary"
            onClick={savePng}
            disabled={busy || !api}
          >
            PNG保存
          </button>
        </div>
      </header>
      <main
        className="editor"
        aria-label="Sumisashi エディター"
      >
        <Excalidraw
          excalidrawAPI={setApi}
          initialData={initialData}
          langCode="ja-JP"
          name="sumisashi"
          onChange={handleChange}
          theme="light"
        >
          <WelcomeScreen>
            <WelcomeScreen.Center>
              <WelcomeScreen.Center.Logo>Sumisashi</WelcomeScreen.Center.Logo>
              <WelcomeScreen.Center.Heading>
                画像を貼り付けて注釈を追加
              </WelcomeScreen.Center.Heading>
              <WelcomeScreen.Center.Menu>
                <WelcomeScreen.Center.MenuItemLoadScene />
                <WelcomeScreen.Center.MenuItemHelp />
              </WelcomeScreen.Center.Menu>
            </WelcomeScreen.Center>
            <WelcomeScreen.Hints.MenuHint />
            <WelcomeScreen.Hints.ToolbarHint />
            <WelcomeScreen.Hints.HelpHint />
          </WelcomeScreen>
        </Excalidraw>
      </main>
    </div>
  );
}
