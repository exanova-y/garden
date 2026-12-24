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
"""Clean and enlarge the marble room, then separate its smoke, light and glass cube.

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
import marble_light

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


# Outlines in pixels of the 1280 x 595 photograph.
CUBE = """130,134 145,114 145,108 205,98.5 210,101 209,109 219,109 222,126 219,129
223,150 223,160 212,181.5 190,181.5 183,172 187,162 176,160 153,165 146,171 133,170
138,165 133,152"""
PROBE = "94,173 99,166.5 134,161.5 141,163 141,166 128,171.5 101,179"
STRIP = "794,0 796,140 803,300 806,420 810,470 838,470 838,300 836,140 826,0"
BEAM = "218,150 430,116 430,130 218,162"


def cutout(*outlines):
    mask = np.zeros((595 * SCALE, 1280 * SCALE), "u1")
    for outline in outlines:
        points = np.array([p.split(",") for p in outline.split()], "f") * SCALE
        cv2.fillPoly(mask, [(points * 16).round().astype("i4")], 255, cv2.LINE_AA, 4)
    return mask


def bulb():
    mask = cutout()
    centre, axes = (796 * SCALE, 441 * SCALE), (8 * SCALE, 10 * SCALE)
    return cv2.ellipse(mask, centre, axes, -12, 0, 360, 255, -1, cv2.LINE_AA)


def feather(over, under, mask, radius):
    share = cv2.GaussianBlur(mask, (0, 0), radius * SCALE)[..., None] / 255
    return (over * share + under * (1 - share)).round().astype("u1")


def without_strip(room):
    """Borrow the smoke 40 pixels to the right, matched to the tone at the edges."""
    pad, mask = 60, cutout(STRIP)
    beside = np.roll(room, -40 * SCALE, axis=1)
    beside, base = (
        cv2.copyMakeBorder(i, pad, pad, 0, 0, cv2.BORDER_REFLECT)
        for i in (beside, room)
    )
    tall = cv2.copyMakeBorder(mask, pad, pad, 0, 0, cv2.BORDER_REPLICATE)
    tall[:4] = tall[-4:] = 0
    x, y, w, h = cv2.boundingRect(tall)
    centre = x + w // 2, y + h // 2
    filled = cv2.seamlessClone(beside, base, tall, centre, cv2.NORMAL_CLONE)
    return feather(filled[pad:-pad], room, mask, 3)


def without_objects(room, objects):
    """The gas behind the cube, probe, beam and lamp reflection."""
    mask = cv2.dilate(objects | cutout(BEAM), np.ones((6 * SCALE + 1,) * 2, "u1"))
    filled = cv2.inpaint(room, mask, 9 * SCALE, cv2.INPAINT_TELEA)
    return feather(cv2.GaussianBlur(filled, (0, 0), 5 * SCALE), filled, mask, 3)


def relight(image, light):
    light = cv2.resize(light.astype("f"), image.shape[1::-1])
    light = light if light.ndim == 3 else light[..., None]
    return np.clip(image * light, 0, 255).round().astype("u1")


if __name__ == "__main__":
    room = without_strip(clean(cv2.imread(str(GARDEN / "originals/marble-room.jpg"))))
    objects = cutout(CUBE, PROBE) | bulb()
    alpha = cv2.GaussianBlur(objects, (0, 0), 0.6 * SCALE)
    light = marble_light.designed()
    recorded, seams = marble_light.recorded(room)
    gas = relight(without_objects(room, objects), 1 / recorded)
    seams = cv2.resize(seams, gas.shape[1::-1], interpolation=cv2.INTER_NEAREST)
    gas = feather(cv2.inpaint(gas, seams, 8, cv2.INPAINT_TELEA), gas, seams, 1)
    layers = {
        "room": feather(room, relight(gas, light), objects | cutout(BEAM), 1),
        "smoke": gas,
        "light": (light * 255).round().astype("u1"),
        "objects": np.dstack([room, alpha]),
    }
    for name, image in layers.items():
        path = GARDEN / f"src/assets/marble/{name}.webp"
        cv2.imwrite(str(path), image, [cv2.IMWRITE_WEBP_QUALITY, 86])
        print(path.name, image.shape, path.stat().st_size // 1024, "KB")
