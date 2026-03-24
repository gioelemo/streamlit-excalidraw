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

```bash
# Install frontend dependencies
cd streamlit_excalidraw/frontend
npm install

# Development mode (watch)
npm run dev

# Production build
npm run build
```

Set `_RELEASE = False` in `streamlit_excalidraw/__init__.py` during development to use the Vite dev server.

## License

MIT
