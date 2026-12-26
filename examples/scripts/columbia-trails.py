# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "pillow", "scikit-image", "scipy", "tifffile"]
# ///
"""Traces the gravel ways round Columbia Lake from half-metre lidar into src/js/grove/trails.js.

uv run examples/scripts/columbia-trails.py [folder for the download and check picture]

A track shows in the lidar as a low crown. Each way below is a few points read off the
relief; near them the trace takes the cheapest line, where running along a crown is cheap.
"""
import json
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np
import tifffile
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d
from skimage.graph import route_through_array
from skimage.measure import approximate_polygon

SERVICE = (
    "https://ws.geoservices.lrc.gov.on.ca/arcgis5/rest/services/Elevation"
    "/Ontario_DTM_LidarDerived/ImageServer/exportImage?"
)
EAST, NORTH = 536042, 4813770  # the garden's origin, NAD83 / UTM 17N (columbia.js)
SQUEEZE = 2.5  # real metres to one of the garden's
REACH = 200  # garden metres traced each way from the origin
FINE = 5  # lidar points to a garden metre
CORRIDOR = 0.8  # metres the trace may stray from the points before banks and ditches stop tempting it

# Points as (x north, z east) in garden metres; `half` is half the width, at life size.
# `drawn` ways are not there: they join real ends the squeezed, repeating land leaves loose.
WAYS = [
    dict(name="Laurel Trail and the east bank", half=1.0, points=[
        (192, -109), (181, -100), (171, -96), (160, -96), (144, -96), (135, -99), (127, -105), (117, -114),
        (110, -119), (100, -121), (80, -121), (60, -122), (44, -124), (33, -131), (26, -130), (18, -123),
        (4, -88), (-9, -38), (-9, -20), (-16, -2), (-35, 15), (-48, 24), (-63, 32), (-75, 33.5), (-88, 30.5),
        (-108, 25), (-125, 18.5), (-136, 20), (-158, 28)]),
    dict(name="South shore", half=1.0, drawn=True, points=[
        (-158, 28), (-162, 11), (-155, -20), (-151, -48), (-142, -74), (-125, -95)]),
    dict(name="Causeway", half=1.0, points=[
        (-125, -95), (-105, -98), (-77, -106), (-69, -109), (-65, -124), (-49, -142), (-35, -152), (-27, -159)]),
    dict(name="Creek path", half=0.7, points=[
        (-27, -159), (-13, -158), (10, -156), (22, -162), (42, -145), (60, -138), (87, -131), (85, -122)]),
    dict(name="Farm road", half=1.7, points=[
        (-125, -95), (-126, -108), (-136, -132), (-147, -144), (-164, -157), (-172, -162)]),
    dict(name="Seam", half=1.7, drawn=True, points=[
        (-172, -162), (-178, -155), (-179, -140), (-180, -126), (-185, -115), (-192, -109)]),
    dict(name="Embankment and pond", half=1.2, points=[
        (154, -96), (156, -80), (149, -75), (136, -73.5), (120, -71.5), (105, -67.5), (82, -60), (68, -56),
        (62, -55), (59, -66), (44, -72), (30, -71), (20, -65.5), (17, -56), (19, -44), (19, -32), (13, -22),
        (11, -12), (3, -14), (-9, -20)]),
]


def lidar(folder):
    path = folder / "columbia.tif"
    if not path.exists():
        r = REACH * SQUEEZE
        box = f"{EAST - r},{NORTH - r},{EAST + r},{NORTH + r}"
        size = 2 * REACH * FINE
        query = dict(bbox=box, bboxSR=26917, imageSR=26917, size=f"{size},{size}", format="tiff",
                     pixelType="F32", interpolation="RSP_BilinearInterpolation", f="image")
        urllib.request.urlretrieve(SERVICE + urllib.parse.urlencode(query), path)
    # Rows run south and columns east; turn them to x (north) and z (east).
    return tifffile.imread(path).astype(float)[::-1]


def standing():
    """Trunks, tree-house posts and the clearing: (x, z, metres to keep off)."""
    code = """
      const at = (f) => import(process.cwd() + '/src/js/woodland/' + f)
      const { HOME_TREES } = await at('home.js'), { TRUNKS, LADDER, placed } = await at('homestead.js')
      const trunks = Object.values(HOME_TREES).filter(Boolean).map(({ x, z }) => [x, z, 1])
      const posts = TRUNKS.map(placed).map(({ x, z }) => [x, z, 1])
      const foot = placed(LADDER)
      console.log(JSON.stringify([...trunks, ...posts, [foot.x, foot.z, 1.5], [0, -1.5, 6]]))"""
    return json.loads(subprocess.run(["node", "--input-type=module", "-e", code], check=True,
                                     capture_output=True, text=True).stdout)


def trace(way, crown, things):
    points = np.array(way["points"], float)
    cell = lambda p: tuple(np.clip(np.round((p + REACH) * FINE).astype(int), 0, len(crown) - 1))
    guide = Image.new("L", crown.shape, 1)
    ImageDraw.Draw(guide).line([cell(p)[::-1] for p in points], fill=0, width=2)
    off = distance_transform_edt(np.array(guide)) / FINE
    cost = 1 + 6 * (1 - crown) + 4 * np.maximum(0, off - CORRIDOR) ** 2
    axis = np.arange(len(crown)) / FINE - REACH
    for x, z, keep in things:
        cost += 400 * (np.hypot(axis[:, None] - x, axis[None] - z) < keep + way["half"] + 0.6)
    line = route_through_array(cost, cell(points[0]), cell(points[-1]), geometric=True)[0]
    return np.array(line) / FINE - REACH


def main():
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(tempfile.mkdtemp())
    folder.mkdir(parents=True, exist_ok=True)
    land = lidar(folder)
    # A crown stands above the ground a few metres to either side of it.
    local = gaussian_filter(land, 1.5) - gaussian_filter(land, 9)
    crown = np.clip(local / 0.15, 0, 1)
    things = standing()
    rows = []
    for way in WAYS:
        line = np.array(way["points"], float) if way.get("drawn") else trace(way, crown, things)
        if way.get("drawn"):
            t = np.linspace(0, len(line) - 1, 400)
            line = np.stack([np.interp(t, range(len(line)), line[:, k]) for k in (0, 1)], 1)
        spread = 12 if not way.get("drawn") else 25
        soft = gaussian_filter1d(line, spread, axis=0, mode="nearest")
        soft[[0, -1]] = way["points"][0], way["points"][-1]
        rows.append((way, np.round(approximate_polygon(soft, 0.12), 1)))
    image = Image.fromarray(np.uint8(np.clip(128 + local * 300, 0, 255))[::-1]).convert("RGB")
    draw = ImageDraw.Draw(image)
    for way, line in rows:
        at = [((z + REACH) * FINE, len(land) - 1 - (x + REACH) * FINE) for x, z in line]
        draw.line(at, fill="orange" if not way.get("drawn") else "cyan", width=2)
    image.save(folder / "trails.png")
    out = ["// Built by examples/scripts/columbia-trails.py from half-metre lidar (Ontario DTM, Open",
           "// Government Licence – Ontario): edit the ways there, not here. Each is half its width in",
           "// metres, then its centre line as x, z, x, z.", "export const TRAILS = ["]
    for way, line in rows:
        note = ", drawn to join real ends" if way.get("drawn") else ""
        numbers = [f"{n:g}" for n in line.ravel()]
        out += [f"  // {way['name']}{note}", f"  [{way['half']:g}, ["]
        out += ["    " + ", ".join(numbers[i:i + 20]) + "," for i in range(0, len(numbers), 20)]
        out += ["  ]],"]
        print(way["name"], len(line), "points", round(np.hypot(*np.diff(line, axis=0).T).sum()), "m")
    Path("src/js/grove/trails.js").write_text("\n".join([*out, "]", ""]))


main()
