"""docs/CORRECTION_V2.md E on the live screen: road, industrial and railway stand-ins, typed protan 1.0, one run each,
v2 and v1 on one paused view. Numbers are read from the rendered Corrected picture. Simulated differences, not a human
test. Needs vite on 5173 and extras.profile_app on 8000.

  PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/rendered_eval.py"""
from __future__ import annotations
import json
import sys

import live_check as lc

OUT = lc.ROOT / "extras" / "results" / "v2"
SCENES = ["road", "industrial", "railway"]
PATHS = [("v2", "v2 constrained (default)"), ("v1", "v1 palette corrector")]
KEYS = ["robust", "unchecked", "model-dependent", "cue", "unresolved", "clear"]


def settle(page, path: str) -> dict:
    """a reply of this path, then until two readings 3 s apart agree (at most 60 s)"""
    key = "v2" if path == "v2" else "new"
    page.wait_for_function("k => window.__live.path === k && window.__live.reply && window.__live.reply.path === k",
                           arg=key, timeout=90_000, polling=250)
    page.wait_for_timeout(5000)
    last = None
    for _ in range(20):
        page.wait_for_timeout(3000)
        state = lc.live(page)
        now = [state["pairs"]["counts"], state["pairs"]["worsened"], state["pairs"]["changed"], len(state["cues"])]
        if now == last:
            return {**state, "stable": True}
        last = now
    return {**lc.live(page), "stable": False}


def row(state: dict) -> dict:
    e = state["pairs"]
    return {"m": len(e["rows"]), **{k: e["counts"][k] for k in KEYS}, "worsened_palette": e["worsenedPalette"],
            "worsened_rendered": e["worsenedRendered"], "changed": e["changed"], "shift_mean": round(e["shift"]["mean"], 1),
            "shift_max": round(e["shift"]["max"], 1), "lit_y": e["litY"] and round(e["litY"], 3),
            "proxy": e["proxy"] and [round(e["proxy"]["before"], 2), round(e["proxy"]["after"], 2)],
            "flagged": e["flagged"], "worst": e["renderedWorst"], "measured": e["measured"], "lamp_pairs": len(e["lamps"]), "cues": len(state["cues"]),
            "cues_omitted": state["cuesOmitted"], "rollbacks": state["rollbacks"], "stable": state["stable"],
            "reply": state["reply"], "coverage": state["coverage"]}


def main() -> int:
    from playwright.sync_api import sync_playwright
    OUT.mkdir(parents=True, exist_ok=True)
    results: dict = {}
    with sync_playwright() as pw:
        context = pw.chromium.launch_persistent_context(str(lc.ROOT / ".e2e-cache" / "live"), args=lc.GPU_ARGS,
                                                        headless=True, viewport={"width": 1500, "height": 950})
        page = context.new_page()
        errors: list[str] = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        lc.observer(page)
        for scene in (sys.argv[1:] or SCENES):
            lc.open_scene(page, scene)
            lc.to_step(page, "experience")
            page.wait_for_timeout(3000)
            page.evaluate("() => { window.__sim.worldPaused = true; }")
            results[scene] = {}
            for path, name in PATHS + [PATHS[0]]:
                page.get_by_test_id("correct-path").get_by_label(name).check()
                page.evaluate("() => document.activeElement && document.activeElement.blur()")
                state = settle(page, path)
                if path in results[scene]:
                    break  # back on v2 for the picture
                results[scene][path] = {**row(state), "pairs": [
                    {k: p[k] for k in ("a", "b", "names", "lamp", "states", "category", "target", "before", "after", "palette", "rendered", "second")}
                    for p in state["pairs"]["rows"]]}
                print(scene, path, json.dumps({k: v for k, v in results[scene][path].items() if k not in ("pairs", "reply")}), flush=True)
            stage, pane = page.locator(".lv-canvas").bounding_box(), lc.live(page)["panes"][2]
            bar = page.get_by_test_id("cue-bar")
            bottom = pane["y"] + pane["h"]
            if bar.count():
                b = bar.bounding_box()
                bottom = max(bottom, b["y"] + b["height"] - stage["y"])
            page.screenshot(path=str(OUT / f"{scene}_corrected.png"), clip={
                "x": stage["x"] + pane["x"], "y": stage["y"] + pane["y"], "width": pane["w"], "height": bottom - pane["y"]})
            print(scene, "legend visible:", bar.count(), "tags:", page.get_by_test_id("cue").count(), flush=True)
        context.close()
    print("\nscene path | m | robust | model-dep | cue | unresolved | clear | worsened pal/rend | changed | shift mean/max | lit Y | proxy before->after | flagged")
    for scene, by in results.items():
        for path, r in by.items():
            proxy = f"{r['proxy'][0]}->{r['proxy'][1]}" if r["proxy"] else "-"
            print(f"{scene} {path} | {r['m']} | {r['robust']} | {r['model-dependent']} | {r['cue']} | {r['unresolved']} | {r['clear']} | "
                  f"{r['worsened_palette']}/{r['worsened_rendered']} | {r['changed']} | {r['shift_mean']}/{r['shift_max']} | {r['lit_y']} | {proxy} | {r['flagged']}")
    (OUT / "rendered_eval.json").write_text(json.dumps(results, indent=1))
    if errors:
        print("page errors:", errors[:5])
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
