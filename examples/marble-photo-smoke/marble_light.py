"""Separate the room's shadows and lamplight from the smoke they fall on.

The photograph records smoke x light. Dividing by the light leaves smoke that can
move, and the page multiplies a fixed light map back over it.
"""

import cv2
import numpy as np

HEIGHT, WIDTH = 595, 1280
LAMP = 482, 135
# The recorded edges, in photograph pixels: where each is visible, whether the
# shadow lies below (1) or above (-1) it, and points traced along it.
RECORDED = [
    ((0, 190), 1, [(0, 217), (170, 229)]),
    ((490, 1280), 1, [(500, 385), (700, 425), (850, 455), (1280, 492)]),
    ((0, 250), -1, [(0, 372), (230, 410)]),
    ((670, 910), -1, [(680, 545), (900, 580)]),
    ((840, 1280), -1, [(840, 93), (1280, 93)]),
]
# The shadow the page shows joins those pieces into one stripe.
TOP = [(0, 217), (500, 375), (1280, 492)]
BOTTOM = [(0, 372), (500, 497), (1280, 622)]
CEILING = [(0, 93), (640, 93), (1280, 93)]
SHADOW = np.array([0.80, 0.62, 0.60])  # Blue, green and red left in the shadow.
FALLOFF = 1.5  # 1 is the photograph's own falloff; higher makes a darker room.

y, x = np.mgrid[:HEIGHT, :WIDTH].astype("f")


def edge(points):
    """A parabola through three points."""
    return np.polyval(np.polyfit(*zip(*points, strict=True), 2), np.arange(WIDTH))


def below(curve, softness):
    return 1 / (1 + np.exp(-(y - curve) / softness))


def smooth(values, reach):
    padded = np.pad(values, reach, mode="edge")
    medians = [np.median(padded[i : i + 2 * reach + 1]) for i in range(len(values))]
    return cv2.GaussianBlur(np.array(medians, "f")[None], (0, 0), reach / 2)[0]


def step(luminance, curve, near, far):
    """Change in log brightness from above a curve to below it, at each x."""
    rows, columns = curve.round().astype(int), np.arange(WIDTH)
    above, under = (
        np.mean(
            [
                luminance[np.clip(rows + s * d, 0, HEIGHT - 1), columns]
                for d in range(near, far)
            ],
            0,
        )
        for s in (-1, 1)
    )
    return np.log(under + 6) - np.log(above + 6)


def snap(luminance, points, side):
    """Move a traced edge, by up to 8 pixels, onto the sharpest change."""
    curve = np.interp(np.arange(WIDTH), *zip(*points, strict=True))
    offsets = np.arange(-8, 9)
    drops = [
        cv2.blur(-side * step(luminance, curve + o, 1, 4)[None], (81, 1))[0]
        for o in offsets
    ]
    return curve + smooth(offsets[np.argmax(drops, 0)].astype("f"), 40)


def lamplight():
    distance = ((x - LAMP[0]) / 620) ** 2 + ((y - LAMP[1]) / 430) ** 2
    return 0.5 + 0.5 / (1 + distance)


def recorded(photo):
    """The light already in the photograph, and a mask of its shadows' edges."""
    small = cv2.resize(photo, (WIDTH, HEIGHT), interpolation=cv2.INTER_AREA)
    grey = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY).astype("f")
    dark, seams = np.zeros_like(grey), np.zeros((HEIGHT, WIDTH), "u1")
    for (left, right), side, points in RECORDED:
        curve = snap(grey, points, side)
        drop = np.minimum(0, side * smooth(step(grey, curve, 5, 12), 50))
        columns = np.arange(WIDTH)
        drop *= np.clip((columns - left) / 40 + (left == 0), 0, 1)
        drop *= np.clip((right - columns) / 40 + (right == WIDTH), 0, 1)
        # The correction fades out within the stripe, away from its edge.
        inward = side * (y - curve)
        dark += drop * (inward > 0) * np.exp(-((inward / 90) ** 2))
        seams[(abs(inward) < 5) & (drop < -0.02)] = 255
    return np.exp(dark) * lamplight(), seams


def designed():
    """The light the page shows, in blue, green and red."""
    top, bottom, ceiling = map(edge, (TOP, BOTTOM, CEILING))
    shadow = below(top, 3) * (1 - below(bottom, 5))
    shadow += 0.45 * (1 - below(ceiling, 4)) * np.clip((x - 700) / 400, 0, 1)
    lamp = lamplight()[..., None] ** (FALLOFF * np.array([0.8, 1.05, 1.1]))
    return lamp * (1 - np.clip(shadow, 0, 1)[..., None] * (1 - SHADOW))
