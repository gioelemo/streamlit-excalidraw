"""Minimal example demonstrating the Excalidraw whiteboard component."""

import streamlit as st

from streamlit_excalidraw import excalidraw_whiteboard

st.set_page_config(page_title="Excalidraw Demo", layout="wide")
st.title("Excalidraw Whiteboard")

trigger = st.button("Export canvas as PNG")

export_data = excalidraw_whiteboard(
    height=600, key="excalidraw_demo", trigger_export=trigger
)

if export_data:
    st.image(export_data, caption="Exported canvas")
