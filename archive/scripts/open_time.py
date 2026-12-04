"""First-open time of the six library scenes: click on the card until the live screen has drawn 20 frames. The saved
analysis in the browser (IndexedDB) is deleted before every opening; downloaded model weights stay in the browser
profile. One headless run each: not a benchmark. Needs vite on 5173 and extras.profile_app on 8000.

  PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/open_time.py --label before"""
from __future__ import annotations
import argparse
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from live_check import GPU_ARGS, OPEN_MS, OUT, ROOT, SCENES, library, observer  # noqa: E402

FORGET = """() => new Promise((done) => { const r = indexedDB.deleteDatabase('sv-guided-cache');
  r.onsuccess = r.onerror = r.onblocked = () => done(true); })"""


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--label", required=True)
    ap.add_argument("--no-shipped-cache", action="store_true", help="open as if viewer/public/analysis-cache were missing")
    ap.add_argument("--profile", type=Path, default=ROOT / ".e2e-cache" / "live")
    args = ap.parse_args()
    from playwright.sync_api import sync_playwright
    times: dict = {}
    with sync_playwright() as pw:
        context = pw.chromium.launch_persistent_context(str(args.profile), args=GPU_ARGS, headless=True,
                                                        viewport={"width": 1500, "height": 950})
        page = context.new_page()
        if args.no_shipped_cache:
            page.route("**/analysis-cache/*", lambda route: route.fulfill(status=404, body="missing"))
        observer(page)
        for scene in SCENES:
            library(page)
            page.goto(page.url)  # a fresh page: nothing of the last scene is kept in memory
            page.get_by_test_id(f"card-{scene}").wait_for(timeout=60_000)
            page.wait_for_timeout(1500)
            page.evaluate(FORGET)
            page.evaluate("() => { delete window.__live; }")
            started = time.perf_counter()
            page.get_by_test_id(f"card-{scene}").click()
            page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20",
                                   timeout=OPEN_MS, polling=100)
            times[scene] = round(time.perf_counter() - started, 1)
            print(f"{args.label} {scene}: {times[scene]} s", flush=True)
        context.close()
    OUT.mkdir(parents=True, exist_ok=True)
    report = OUT / "open_times.json"
    all_times = json.loads(report.read_text()) if report.exists() else {}
    all_times[args.label] = times
    report.write_text(json.dumps(all_times, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
