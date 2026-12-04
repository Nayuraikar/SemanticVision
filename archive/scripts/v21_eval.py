"""docs/CORRECTION_V2_1.md 5: per scene, v1 vs v2.1 on one paused view, rendered Corrected picture. Simulated, not human.
Needs vite on 5173 and extras.profile_app on 8000.

  PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/v21_eval.py KIND SEVERITY SCENE... [--shots]"""
from __future__ import annotations
import json
import sys

import live_check as lc
from rendered_eval import PATHS


def settle(page, path: str) -> dict:
    """a reply of this path, then until the solve is finished (not 'update cap') and two readings 3 s apart agree (at most 120 s)"""
    key = "v2" if path == "v2" else "new"
    page.wait_for_function("k => window.__live.path === k && window.__live.reply && window.__live.reply.path === k",
                           arg=key, timeout=90_000, polling=250)
    page.wait_for_timeout(5000)
    last = None
    for _ in range(40):
        page.wait_for_timeout(3000)
        state = lc.live(page)
        now = [state["pairs"]["counts"], state["pairs"]["worsened"], state["pairs"]["changed"], state["reply"]["n"], state["rollbacks"], state["retry"]]
        if now == last and state["reply"]["status"] != "update cap":
            return {**state, "stable": True}
        last = now
    return {**lc.live(page), "stable": False}

OUT = lc.ROOT / "extras" / "results" / "v21"
COLS = ["robust", "model-dependent", "cue", "unresolved", "clear"]


def floor(before: float) -> float:
    return min(before, 12.0)


def table(rows: list[dict]) -> dict:
    clear = [r for r in rows if r["category"] == "clear"]
    count = lambda c: sum(r["category"] == c for r in rows)
    pal = sum(r["palette"]["after"] < floor(r["palette"]["before"]) - 1e-6 for r in clear)
    ren = sum(bool(r["rendered"]) and r["rendered"]["after"] < floor(r["rendered"]["before"]) - 1 - 1e-6 for r in clear)
    return {"robust": count("robust"), "model-dependent": count("model-dependent"), "cue": count("cue"),
            "unresolved": count("unresolved"), "already clear": len(clear), "clear worsened PALETTE": pal,
            "clear worsened RENDERED": ren, "key pairs total": len(rows)}


def main() -> int:
    from playwright.sync_api import sync_playwright
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    kind, severity, scenes = args[0], args[1], args[2:]
    OUT.mkdir(parents=True, exist_ok=True)
    results: dict = {}
    with sync_playwright() as pw:
        context = pw.chromium.launch_persistent_context(str(lc.ROOT / ".e2e-cache" / "live"), args=lc.GPU_ARGS,
                                                        headless=True, viewport={"width": 1500, "height": 950})
        page = context.new_page()
        errors: list[str] = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(f"{lc.WEB}/draco/", wait_until="domcontentloaded")
        page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
        page.goto(f"{lc.WEB}/#/scenes")
        page.get_by_text("Set up your observer").wait_for(timeout=60_000)
        page.get_by_label("type", exact=True).select_option(kind)
        page.get_by_label("severity", exact=True).fill(severity)
        page.get_by_role("button", name="Save and continue").click()
        page.get_by_test_id("card-road").wait_for(timeout=60_000)
        for scene in scenes:
            lc.open_scene(page, scene)
            lc.to_step(page, "experience")
            page.wait_for_timeout(3000)
            page.evaluate("() => { window.__sim.worldPaused = true; }")
            results[scene] = {}
            for path, name in PATHS:
                page.get_by_test_id("correct-path").get_by_label(name).check()
                page.evaluate("() => document.activeElement && document.activeElement.blur()")
                state = settle(page, path)
                rows = [{k: p[k] for k in ("a", "b", "names", "lamp", "category", "target", "palette", "rendered")} for p in state["pairs"]["rows"]]
                results[scene][path] = {**table(rows), "stable": state["stable"], "retry": state.get("retry"), "rollbacks": state["rollbacks"],
                                        "status": state["reply"] and state["reply"]["status"], "cues": len(state["cues"]), "rows": rows,
                                        "protection worsened (palette/rendered)": [state["pairs"]["worsenedPalette"], state["pairs"]["worsenedRendered"]]}
                print(scene, path, json.dumps({k: v for k, v in results[scene][path].items() if k != "rows"}), flush=True)
            if "--shots" in sys.argv:
                stage, pane = page.locator(".lv-canvas").bounding_box(), lc.live(page)["panes"][2]
                bar, bottom = page.get_by_test_id("cue-bar"), pane["y"] + pane["h"]
                if bar.count():
                    b = bar.bounding_box()
                    bottom = max(bottom, b["y"] + b["height"] - stage["y"])
                page.screenshot(path=str(OUT / f"{scene}_{kind}_corrected.png"), clip={
                    "x": stage["x"] + pane["x"], "y": stage["y"] + pane["y"], "width": pane["w"], "height": bottom - pane["y"]})
        context.close()
    heads = ["robust", "model-dependent", "cue", "unresolved", "already clear", "clear worsened PALETTE", "clear worsened RENDERED", "key pairs total"]
    for scene, by in results.items():
        print(f"\n{scene} {kind} {severity}\npath | " + " | ".join(heads))
        for path, r in by.items():
            print(f"{'v2.1' if path == 'v2' else 'v1'} | " + " | ".join(str(r[h]) for h in heads) + f" | retried/recovered {r['retry']} rollbacks {r['rollbacks'] if isinstance(r['rollbacks'], int) else len(r['rollbacks'])}")
    (OUT / f"{kind}_{severity}_{'_'.join(scenes)}.json").write_text(json.dumps(results, indent=1))
    if errors:
        print("page errors:", errors[:5])
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
