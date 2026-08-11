# streamlit-excalidraw

A [Streamlit](https://streamlit.io) custom component that embeds the [Excalidraw](https://excalidraw.com) whiteboard editor.

## Installation

```bash
pip install git+https://github.com/gioelemo/streamlit-excalidraw.git
```

## Usage

```python
import streamlit as st
from streamlit_excalidraw import excalidraw_whiteboard

trigger = st.button("Export canvas")
export_data = excalidraw_whiteboard(height=600, key="my_canvas", trigger_export=trigger)

if export_data:
    st.image(export_data, caption="Exported canvas")
```

## API

### `excalidraw_whiteboard(height=650, key=None, trigger_export=False)`

| Parameter | Type | Default | Description |
|---|---|---|---|
| `height` | `int` | `650` | Height of the whiteboard in pixels |
| `key` | `str \| None` | `None` | Unique key for the component instance |
| `trigger_export` | `bool` | `False` | When `True`, exports the canvas as a base64 PNG |

**Returns:** `str | None` — base64-encoded PNG data URL when export is triggered, `None` otherwise.

## Development

### The compiled bundle is committed on purpose

`streamlit_excalidraw/frontend/build/` holds the Vite output and is **tracked in
git**. That is deliberate: consumers install with
`pip install git+https://...`, which runs no Node, so the compiled asset has to
be in the repo or the component renders nothing.

The cost is that staleness is invisible — edit `src/index.tsx`, commit without
rebuilding, and every consumer keeps the *old* component with no error anywhere.
A `check-bundle-rebuilt` pre-commit hook guards against this; run
`pre-commit install` once so it is armed.

### Rebuilding the bundle

```bash
cd streamlit_excalidraw/frontend
npm ci                 # `ci`, not `install` -- package-lock.json is committed
npm run build          # rimraf build -> tsc --noEmit -> vite build (~10 min)
cd ../..
git add -A streamlit_excalidraw/frontend/build
```

Use `git add -A`: Vite content-hashes the bundle into its filename
(`index-<hash>.js`), so a rebuild *adds* a new asset and the old one must be
removed in the same commit.

Two things that make the bundle hard to inspect by hand:

- It is minified with `minifyIdentifiers`, so imported bindings are renamed.
  Grepping it for a symbol like `convertToExcalidrawElements` returns 0 whether
  or not the import is present — that is not evidence of tree-shaking. Only
  *property* names (`updateScene`, `scrollToContent`) survive verbatim.
- `npm run build` runs `tsc --noEmit` first, so a bad import fails the build
  rather than shipping quietly. That typecheck is the real guard.

### Iterating on the frontend

`npm run dev` is `vite build --watch` — it rebuilds into `build/`, it is **not**
a dev server. Hard-refresh the Streamlit page to pick up each rebuild, and run
Streamlit against this checkout (`pip install -e .`) rather than an installed
copy.

For a true HMR loop, set `_RELEASE = False` in `streamlit_excalidraw/__init__.py`
and start Vite manually — there is no npm script for it and no `server` block in
`vite.config.ts`, so the port must be given explicitly to match the URL that
`_RELEASE = False` points at:

```bash
cd streamlit_excalidraw/frontend && npx vite --port 3001 --strictPort
```

Remember to set `_RELEASE = True` again before committing; nothing checks it.

## License

MIT
