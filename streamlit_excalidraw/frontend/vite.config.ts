import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const isProduction = process.env.NODE_ENV === "production";

// index.html loads Excalidraw's CSS and fonts from esm.sh, which must be the
// same version as the bundled JS. Read it from the installed package (its
// `exports` does not expose package.json) so a dependency bump moves both.
const excalidrawVersion: string = JSON.parse(
  readFileSync(
    new URL(
      "./node_modules/@excalidraw/excalidraw/package.json",
      import.meta.url,
    ),
    "utf8",
  ),
).version;

const excalidrawVersionInHtml: Plugin = {
  name: "excalidraw-version-in-html",
  transformIndexHtml: (html) =>
    html.replaceAll("%EXCALIDRAW_VERSION%", excalidrawVersion),
};

export default defineConfig({
  plugins: [react(), excalidrawVersionInHtml],
  base: "./",
  build: {
    outDir: "build",
    // Oxc's defaults drop `debugger` statements, mangle identifiers and
    // compress syntax, which is what the esbuild options did before Vite 8.
    minify: isProduction ? "oxc" : false,
    sourcemap: !isProduction,
    rolldownOptions: {
      output: {
        // A single bundle: Streamlit serves the component from one directory
        // and the committed build stays one file per release.
        codeSplitting: false,
      },
    },
  },
  define: {
    "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV),
  },
});
