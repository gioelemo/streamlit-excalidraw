"""Excalidraw whiteboard component for Streamlit."""

from pathlib import Path
from typing import Any

import streamlit.components.v1 as components

__version__ = "0.2.0"

_RELEASE = True

if not _RELEASE:
    _component = components.declare_component(
        "excalidraw_whiteboard",
        url="http://localhost:3001",
    )
else:
    _FRONTEND_BUILD_DIR = Path(__file__).parent / "frontend" / "build"
    _component = components.declare_component(
        "excalidraw_whiteboard",
        path=str(_FRONTEND_BUILD_DIR),
    )


def excalidraw_whiteboard(
    height: int = 650,
    key: str | None = None,
    trigger_export: bool = False,
    elements: str | None = None,
    scene_version: str | None = None,
) -> dict[str, Any] | None:
    """
    Render an Excalidraw whiteboard component.

    Parameters
    ----------
    height : int
        Height of the whiteboard in pixels. Default is 650.
    key : str or None
        An optional key that uniquely identifies this component.
    trigger_export : bool
        If True, triggers the export of the canvas. Default is False.
    elements : str or None
        A JSON array string of Excalidraw elements to draw into the canvas.
        Loose skeletons are fine -- ``{"type": "rectangle", "x": 0, "y": 0,
        "width": 100, "height": 50}`` -- the component fills in the rest.
        ``None`` leaves the canvas untouched.
    scene_version : str or None
        Opaque token deciding *when* ``elements`` is written. The scene is
        replaced only when this value changes, so ordinary Streamlit reruns
        (and anything else that re-sends identical arguments) leave whatever
        the user is currently drawing alone. Change it to push a new scene;
        keep it stable and the canvas is never touched.

        Prefer a counter-like token (``f"{chat_id}:{seq}"``) over a hash of
        the content: with a content-derived value, a user erasing back to a
        previously pushed scene re-triggers the write. When omitted, the
        ``elements`` payload itself is used as the token.

    Returns
    -------
    dict or None
        ``None`` until an export is triggered, then a dict with:

        ``png``
            Base64-encoded PNG data URL, or ``None`` if the canvas was empty
            or rendering failed.
        ``elements``
            JSON array string of the current scene elements (``"[]"`` when
            empty).
        ``exported_at``
            ISO-8601 timestamp of the export. Unique per export, which makes
            it a reliable key for de-duplicating repeat exports of an
            unchanged drawing.

        .. versionchanged:: 0.2.0
           Was a bare base64 PNG string; is now a dict. An empty canvas used
           to return ``None`` and now returns a dict with ``png=None``, so
           test truthiness on ``result["png"]`` rather than on ``result``.
    """
    return _component(
        height=height,
        key=key,
        trigger_export=trigger_export,
        elements=elements,
        scene_version=scene_version,
        default=None,
    )
