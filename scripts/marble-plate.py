# /// script
# requires-python = ">=3.13,<3.14"
# dependencies = [
#     "numpy>=2.5.5",
#     "opencv-python-headless>=5.1.0.95",
#     "torch==2.12.0",
# ]
#
# [tool.uv.sources]
# torch = { index = "cu130" }
#
# [[tool.uv.index]]
# name = "cu130"
# url = "https://download.pytorch.org/whl/cu130"
# explicit = true
# ///
"""Clean and enlarge the marble room, and cut a round window from it.

Run in a-time-of-gifts, which holds the Real-ESRGAN network and weights:
uv run ../garden/scripts/marble-plate.py
"""

import sys
from pathlib import Path
from types import SimpleNamespace

import cv2
import numpy as np

GARDEN = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path.cwd() / "scripts/relief"))
# enlarge.py needs only the cache folder from the film's renderer.
sys.modules["render"] = SimpleNamespace(CACHE=Path(".dusk/relief"))
import enlarge

SCALE = 2
# Mostly the denoising weights: the photograph has JPEG blocks, not paint grain.
CLEAN = 0.8


def clean(photo):
    import torch

    smooth, faithful = map(enlarge.weights, enlarge.WEIGHTS)
    network = enlarge.Compact()
    network.load_state_dict(
        {k: CLEAN * smooth[k] + (1 - CLEAN) * faithful[k] for k in smooth}
    )
    network = network.cuda().eval()
    with torch.inference_mode():
        x = torch.from_numpy(photo[..., ::-1].copy()).cuda().float()
        y = network(x.permute(2, 0, 1)[None] / 255)[0].clamp(0, 1)
    large = (y.permute(1, 2, 0).cpu().numpy() * 255)[..., ::-1]
    size = photo.shape[1] * SCALE, photo.shape[0] * SCALE
    return cv2.resize(large, size, interpolation=cv2.INTER_AREA).round().astype("u1")


# The round window: centre and radius in pixels of the 1280 x 595 photograph.
X, Y, RADIUS = 322, 232, 230


def window(room):
    """A circle around the cube, its laser and the lamp, clear outside."""
    x, y, r = (n * SCALE for n in (X, Y, RADIUS))
    mask = np.zeros((2 * r, 2 * r), "u1")
    cv2.circle(mask, (r * 16 - 8, r * 16 - 8), (r - 1) * 16, 255, -1, cv2.LINE_AA, 4)
    return np.dstack([room[y - r : y + r, x - r : x + r], mask])


if __name__ == "__main__":
    room = clean(cv2.imread(str(GARDEN / "originals/marble-room.jpg")))
    path = GARDEN / "src/assets/marble/window.webp"
    cv2.imwrite(str(path), window(room), [cv2.IMWRITE_WEBP_QUALITY, 86])
    print(path.name, path.stat().st_size // 1024, "KB")
