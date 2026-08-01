#!/usr/bin/env python3
"""
Reproducible Hush screenshot path.

`test/gallery.py` walks `chapters[*].bosses`, and Hush is *not* in that pool
(it is a hidden/event boss). This standalone script warps directly to the
Hush room on its native floor so BOSS-hush.png can be regenerated on demand.
"""
import os
import sys

from playwright.sync_api import sync_playwright

URL = "http://localhost:5006/?mute"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "screenshots")
os.makedirs(SHOTS, exist_ok=True)

# Hush lives on the blue-womb floor (L09). Kept as a constant so the path is
# explicit and easy to audit.
HUSH_FLOOR = 9

errors = []


def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch(headless=True)
        ctx = b.new_context(viewport={"width": 900, "height": 540}, device_scale_factor=2)
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        page.goto(URL)
        page.wait_for_timeout(800)
        page.evaluate("() => window.__game.start(20260730)")
        page.wait_for_timeout(400)

        page.evaluate("() => { window.__game.raw.bossesSeen = []; }")
        page.evaluate(f"() => window.__game.raw.loadFloor({HUSH_FLOOR})")
        page.wait_for_timeout(200)
        page.evaluate("() => window.__game.warpToBoss('hush')")
        page.evaluate("() => window.__game.god(true)")
        page.wait_for_timeout(2200)
        page.evaluate("() => window.__game.clearBanner()")
        page.wait_for_timeout(60)
        page.screenshot(path=os.path.join(SHOTS, "BOSS-hush.png"))
        print("BOSS-hush.png")

        b.close()

    if errors:
        print("CONSOLE ERRORS:", errors[:5])
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
