import React, { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Excalidraw,
  exportToBlob,
  convertToExcalidrawElements,
  CaptureUpdateAction,
} from "@excalidraw/excalidraw";
import { Streamlit, RenderData } from "streamlit-component-lib";

/* eslint-disable @typescript-eslint/no-explicit-any */
type ExcalidrawApi = any;

interface ExcalidrawAppProps {
  height: number;
  triggerExport: boolean;
  /** JSON array string of Excalidraw elements to push into the canvas. */
  elements: string | null;
  /**
   * Opaque token. The scene is written only when this CHANGES, so ordinary
   * Streamlit reruns leave whatever the user is drawing alone.
   */
  sceneVersion: string | null;
}

const ExcalidrawApp: React.FC<ExcalidrawAppProps> = ({
  height,
  triggerExport,
  elements,
  sceneVersion,
}) => {
  const excalidrawApiRef = useRef<ExcalidrawApi>(null);
  const lastTriggerRef = useRef(false);
  const appliedVersionRef = useRef<string | null>(null);

  // Held in state, not only in the ref, so that a render (and therefore the
  // scene effect below) happens once Excalidraw hands the API over. Writing the
  // scene straight from the excalidrawAPI callback does NOT stick -- the
  // elements land in the scene and are then dropped again during Excalidraw's
  // own initialization.
  const [api, setApi] = useState<ExcalidrawApi>(null);

  // Notify Streamlit that we're ready
  useEffect(() => {
    Streamlit.setFrameHeight(height);
  }, [height]);

  // Push a scene supplied from Python into the canvas.
  useEffect(() => {
    if (!api || elements == null) {
      return;
    }

    // Falling back to the payload itself keeps the component usable without a
    // caller-supplied version. Callers that can should pass an explicit
    // scene_version: a content-derived one re-applies if the user erases back
    // to a scene that was pushed before.
    const version = sceneVersion ?? elements;
    if (appliedVersionRef.current === version) {
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(elements);
    } catch (error) {
      // Never throw from the render path: a malformed payload must not take
      // the whole component down.
      console.error("Invalid elements JSON, ignoring:", error);
      return;
    }
    if (!Array.isArray(parsed)) {
      console.error("elements must be a JSON array, got:", typeof parsed);
      return;
    }

    appliedVersionRef.current = version;

    try {
      // convertToExcalidrawElements, not restoreElements: callers send loose
      // skeletons ({type, x, y, width, height}) and this fills in the seed,
      // versionNonce, roundness and bindings that make them renderable.
      const scene = convertToExcalidrawElements(parsed as never);
      api.updateScene({
        elements: scene,
        // IMMEDIATELY, never NEVER: this keeps the write in Excalidraw's undo
        // history, so the user can Ctrl-Z a scene they did not ask for.
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
      if (scene.length > 0) {
        api.scrollToContent(scene, { fitToContent: true, animate: true });
      }
    } catch (error) {
      console.error("Failed to apply scene:", error);
    }
  }, [api, elements, sceneVersion]);

  const handleExport = useCallback(async () => {
    const currentApi = excalidrawApiRef.current;
    if (!currentApi) {
      console.error("Excalidraw not ready yet!");
      return;
    }

    // Streamlit keeps one value per component, so everything the caller needs
    // has to go out in a single setComponentValue call.
    const exportedAt = new Date().toISOString();
    const sceneElements = currentApi.getSceneElements();

    if (!sceneElements || sceneElements.length === 0) {
      // An explicit empty payload rather than null, so Python can tell "the
      // user exported an empty canvas" from "no export has happened".
      Streamlit.setComponentValue({
        png: null,
        elements: "[]",
        exported_at: exportedAt,
      });
      return;
    }

    try {
      const blob = await exportToBlob({
        elements: sceneElements,
        appState: currentApi.getAppState(),
        files: currentApi.getFiles(),
        mimeType: "image/png",
        quality: 0.95,
      });

      // Convert blob to base64
      const reader = new FileReader();
      reader.onloadend = () => {
        Streamlit.setComponentValue({
          png: reader.result as string,
          // Stringified, not the raw array: keeps the payload one scalar and
          // sidesteps Streamlit's JSON/Arrow marshalling of nested structures.
          // getSceneElements() is plain data; getAppState() is NOT
          // serializable (it holds a Map), so it is deliberately not sent.
          elements: JSON.stringify(sceneElements),
          exported_at: exportedAt,
        });
      };
      reader.readAsDataURL(blob);
    } catch (error) {
      console.error("Export failed:", error);
      Streamlit.setComponentValue({
        png: null,
        elements: JSON.stringify(sceneElements),
        exported_at: exportedAt,
      });
    }
  }, []);

  // Watch for trigger_export prop changes
  useEffect(() => {
    if (triggerExport && !lastTriggerRef.current) {
      handleExport();
    }
    lastTriggerRef.current = triggerExport;
  }, [triggerExport, handleExport]);

  return (
    <div style={{ height: `${height}px`, width: "100%", position: "relative" }}>
      <Excalidraw
        excalidrawAPI={(instance: ExcalidrawApi) => {
          excalidrawApiRef.current = instance;
          setApi(instance);
        }}
      />
    </div>
  );
};

// Main app that listens for Streamlit render events
const App: React.FC = () => {
  const [height, setHeight] = React.useState(650);
  const [triggerExport, setTriggerExport] = React.useState(false);
  const [elements, setElements] = React.useState<string | null>(null);
  const [sceneVersion, setSceneVersion] = React.useState<string | null>(null);

  useEffect(() => {
    const onRender = (event: CustomEvent<RenderData>) => {
      const data = event.detail;
      if (data.args.height) {
        setHeight(data.args.height);
      }
      if (data.args.trigger_export !== undefined) {
        setTriggerExport(data.args.trigger_export);
      }
      // Python kwargs arrive verbatim, so these stay snake_case.
      if (data.args.elements !== undefined) {
        setElements(data.args.elements);
      }
      if (data.args.scene_version !== undefined) {
        setSceneVersion(data.args.scene_version);
      }
      Streamlit.setFrameHeight(data.args.height || 650);
    };

    Streamlit.events.addEventListener(
      Streamlit.RENDER_EVENT,
      onRender as EventListener
    );
    Streamlit.setComponentReady();

    return () => {
      Streamlit.events.removeEventListener(
        Streamlit.RENDER_EVENT,
        onRender as EventListener
      );
    };
  }, []);

  return (
    <ExcalidrawApp
      height={height}
      triggerExport={triggerExport}
      elements={elements}
      sceneVersion={sceneVersion}
    />
  );
};

// Mount the app
const container = document.getElementById("root");
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}
