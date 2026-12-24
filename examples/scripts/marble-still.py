# /// script
# requires-python = ">=3.13"
# dependencies = ["pillow>=13.0.0", "playwright>=1.56"]
# ///
"""Save the smoke's first moments as the homepage's still background.

Start the site with `pnpm start`, then run `uv run scripts/marble-still.py`.
"""

import io
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

STILL = Path(__file__).resolve().parents[1] / "src/assets/marble/room.webp"
GPU = ["--enable-gpu", "--use-angle=vulkan", "--ignore-gpu-blocklist"]

with sync_playwright() as p:
    # An installed browser can be named as the only argument.
    browser = p.chromium.launch(executable_path=(sys.argv[1:] or [None])[0], args=GPU)
    page = browser.new_page(
        viewport={"width": 1280, "height": 595},
        device_scale_factor=1.5,
    )
    page.goto("http://localhost:3000/")
    page.add_style_tag(content="main { visibility: hidden }")
    page.evaluate("document.querySelector('#flow').click()")
    page.wait_for_timeout(2500)
    if page.evaluate("!document.querySelector('#smoke.ready')"):
        raise SystemExit("The smoke did not start, so the still was not saved.")
    image = Image.open(io.BytesIO(page.screenshot())).convert("RGB")
    image.save(STILL, quality=88, method=6)
    print(STILL.name, image.size, STILL.stat().st_size // 1024, "KB")
