"""Minimal example demonstrating the Excalidraw whiteboard component.

Shows both directions: pushing a scene in, and exporting what is on the canvas.
"""

import json

import streamlit as st

from streamlit_excalidraw import excalidraw_whiteboard

st.set_page_config(page_title="Excalidraw Demo", layout="wide")
st.title("Excalidraw Whiteboard")

DEMO_SCENE = [
    {
        "type": "rectangle",
        "x": 100,
        "y": 100,
        "width": 220,
        "height": 90,
        "backgroundColor": "#a5d8ff",
        "fillStyle": "solid",
        "roundness": {"type": 3},
        "label": {"text": "Load", "fontSize": 20},
    },
    {
        "type": "arrow",
        "x": 330,
        "y": 145,
        "width": 90,
        "height": 0,
        "points": [[0, 0], [90, 0]],
        "endArrowhead": "arrow",
    },
    {
        "type": "ellipse",
        "x": 430,
        "y": 100,
        "width": 150,
        "height": 90,
        "backgroundColor": "#b2f2bb",
        "fillStyle": "solid",
        "label": {"text": "Beam", "fontSize": 20},
    },
]

col_draw, col_export = st.columns(2)
with col_draw:
    if st.button("Draw a scene", use_container_width=True):
        # Bumping the counter is what makes the component write the scene.
        # Without a change here, reruns leave the canvas alone.
        st.session_state.seq = st.session_state.get("seq", 0) + 1
with col_export:
    trigger = st.button("Export canvas as PNG", use_container_width=True)

seq = st.session_state.get("seq", 0)

result = excalidraw_whiteboard(
    height=600,
    key="excalidraw_demo",
    trigger_export=trigger,
    elements=json.dumps(DEMO_SCENE) if seq else None,
    scene_version=f"demo:{seq}",
)

if result:
    if result["png"]:
        st.image(result["png"], caption="Exported canvas")
    else:
        st.warning("Canvas is empty -- draw something first.")
    st.caption(f"Exported at {result['exported_at']}")
    with st.expander("Scene elements"):
        st.json(result["elements"])
