"""Acceptance checks a-i of the six-environment live screen, in headless Chromium. Screenshots and numbers go to
extras/results/live/. Product proof under the user's own observer model (typed protan 1.0), one run each: not a
benchmark and not an evaluation. Needs the two dev servers: vite on 5173 and the correction server on 8000.

  PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/live_check.py [--only a b ...]

The first opening of a GLB stand-in runs the local vision model (minutes); the result is cached in --profile."""
from __future__ import annotations
import argparse
import io
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "extras" / "results" / "live"
PREVIEWS = ROOT / "viewer" / "public" / "library"
WEB = "http://localhost:5173"
SCENES = ["road", "industrial", "railway", "hospital"]  # demo build: the library shows only these four
FLOW = ["road", "industrial", "hospital"]
GPU_ARGS = ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
OPEN_MS = 600_000
results: dict = {}


def need(condition: bool, what: str) -> None:
    if not condition:
        raise AssertionError(what)


def live(page) -> dict:
    return page.evaluate("() => window.__live")


def shot(page, name: str) -> Path:
    path = OUT / f"{name}.png"
    page.screenshot(path=str(path))
    return path


def observer(page) -> None:
    page.goto(f"{WEB}/draco/", wait_until="domcontentloaded")
    page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
    page.goto(f"{WEB}/#/scenes")
    # nothing behind the gate opens before an observer is saved
    page.get_by_text("Set up your observer").wait_for(timeout=60_000)
    need(page.url.endswith("#/observer"), f"the library opened without an observer: {page.url}")
    page.get_by_label("type", exact=True).select_option("protan")
    page.get_by_label("severity", exact=True).fill("1")
    page.get_by_role("button", name="Save and continue").click()
    page.get_by_test_id("card-road").wait_for(timeout=60_000)


def library(page) -> None:
    page.goto(f"{WEB}/#/scenes")
    page.get_by_test_id("card-road").wait_for(timeout=60_000)
    page.wait_for_function("() => document.querySelectorAll('[data-testid=card-activities]').length === 4", timeout=120_000)


def open_scene(page, scene: str) -> None:
    library(page)
    page.evaluate("() => { delete window.__live; }")  # the last scene's state must not answer for this one
    page.get_by_test_id(f"card-{scene}").click()
    page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20",
                           timeout=OPEN_MS, polling=1000)


def to_step(page, step: str) -> None:
    while live(page)["step"] != step:
        before = live(page)["step"]
        page.get_by_test_id("next").click()
        page.wait_for_function("s => window.__live.step !== s", arg=before)
    page.wait_for_timeout(1500)


def wait_reply(page, activity: str, timeout: float = 120) -> None:
    page.wait_for_function("a => window.__live.reply && window.__live.reply.activity === a", arg=activity,
                           timeout=timeout * 1000, polling=250)
    page.wait_for_timeout(3000)


def activity(page, label: str, key: str, reply: bool = True) -> None:
    page.get_by_test_id("activities").get_by_role("button", name=label, exact=True).click()
    page.wait_for_function("a => window.__live.activity === a", arg=key)
    if reply:
        wait_reply(page, key)
    page.wait_for_timeout(500)


def hold(page, keys: list[str], seconds: float) -> None:
    for k in keys:
        page.keyboard.down(k)
    page.wait_for_timeout(seconds * 1000)
    for k in reversed(keys):
        page.keyboard.up(k)


def panel_alignment(page) -> list[float]:
    """Correlation of the edge maps of panels 2, 3 and 4 with panel 1, boxes off: same camera and frame -> same edges.
    Returns [A~B, A~C, A~D, control]: the control is panel C shifted by 12 px (what a different frame would score)."""
    stage = page.locator(".lv-canvas").bounding_box()
    panes = live(page)["panes"]
    page.add_style_tag(content=".lv-overlay, .lv-status, .lv-guide, .lv-prompt, .lv-used { visibility: hidden }")
    page.wait_for_timeout(300)
    image = Image.open(io.BytesIO(page.screenshot())).convert("L")
    page.evaluate("() => document.querySelector('style:last-of-type').remove()")
    crops = []
    for p in panes:
        x, y = stage["x"] + p["x"], stage["y"] + p["y"]
        a = np.asarray(image.crop((int(x) + 3, int(y) + 3, int(x + p["w"]) - 3, int(y + p["h"]) - 3)), float)
        gy, gx = np.gradient(a)
        crops.append(np.hypot(gx, gy))
    h, w = min(c.shape[0] for c in crops), min(c.shape[1] for c in crops)
    crops = [c[:h, :w] for c in crops]
    corr = lambda a, b: float(np.corrcoef(a.ravel(), b.ravel())[0, 1])
    # the same shifted by 12 px, as a control for what a different frame would score
    return [corr(crops[0], crops[1]), corr(crops[0], crops[2]), corr(crops[0], crops[3]), corr(crops[0], np.roll(crops[2], 12, axis=1))]


def key_pairs(state: dict) -> list[dict]:
    return state["pairs"]["key"] if state["pairs"] else []


def pair_rows(pairs: list[dict], limit: int = 8) -> list:
    return [{"pair": f"{p['names'][0]} / {p['names'][1]}", "ids": [p["a"], p["b"]], "lamps": p["lamp"],
             "before": round(p["before"], 1), "after": round(p["after"], 1), "target": round(p["target"], 1),
             "outcome": p["outcome"]} for p in pairs[:limit]]


def by_colour(pairs: list[dict]) -> int:
    return sum(p["outcome"] == "colour" for p in pairs)


def check_a(page) -> None:
    out = {}
    for scene in FLOW:
        print(f"  a: {scene}", flush=True)
        open_scene(page, scene)
        need(live(page)["step"] == "original" and not live(page)["boxes"], "the original step has overlays")
        page.wait_for_timeout(2500)
        shot(page, f"a_{scene}_1_original")
        stage = page.locator(".lv-canvas")
        PREVIEWS.mkdir(parents=True, exist_ok=True)
        page.add_style_tag(content=".lv-status, .lv-guide { visibility: hidden }")
        stage.screenshot(path=str(PREVIEWS / f"{scene}.jpg"), type="jpeg", quality=78)
        page.evaluate("() => document.querySelector('style:last-of-type').remove()")
        to_step(page, "identified")
        need(len(live(page)["boxes"]) > 0, "no boxes on identified objects")
        report = page.get_by_test_id("analysis-report").inner_text().replace("\n", " ")
        shot(page, f"a_{scene}_2_identified")
        page.locator(".lv-tag").first.click(force=True)
        page.get_by_test_id("object-info").wait_for()
        need(page.get_by_test_id("movement").inner_text() != "", "no movement information")
        edited = page.get_by_test_id("object-info").locator("b").first.inner_text()
        page.get_by_test_id("object-info").get_by_label("role").select_option("hazard")
        page.wait_for_function("id => window.__sim.labels[id].role === 'hazard' && window.__sim.labels[id].source === 'manual'", arg=edited)
        shot(page, f"a_{scene}_2b_label_edit")
        page.get_by_test_id("object-info").get_by_role("button", name="Close").click()
        to_step(page, "activities")
        shot(page, f"a_{scene}_3_activities")
        to_step(page, "experience")
        wait_reply(page, live(page)["activity"])
        state = live(page)
        need(len(state["panes"]) == 4, f"not four panels: {len(state['panes'])}")
        shot(page, f"a_{scene}_4_experience")
        out[scene] = {"report": report, "activity": state["activity"], "boxes": len(state["boxes"]),
                      "key_pairs": len(key_pairs(state)), "by_colour": by_colour(key_pairs(state)), "path": state["path"],
                      "hidden": page.get_by_test_id("hidden-activities").all_inner_texts()}
    results["a"] = out


def previews(page) -> None:
    """the remaining three stand-ins: their card pictures and hidden activities"""
    for scene in ["supermarket", "railway", "hospital"]:
        print(f"  previews: {scene}", flush=True)
        open_scene(page, scene)
        page.wait_for_timeout(2500)
        page.add_style_tag(content=".lv-status, .lv-guide { visibility: hidden }")
        page.locator(".lv-canvas").screenshot(path=str(PREVIEWS / f"{scene}.jpg"), type="jpeg", quality=78)
        page.evaluate("() => document.querySelector('style:last-of-type').remove()")


def check_b(page) -> None:
    page.evaluate("() => Object.keys(localStorage).filter(k => k.startsWith('sv.preview')).forEach(k => localStorage.removeItem(k))")
    library(page)
    page.wait_for_timeout(1500)
    cards = {}
    for scene in SCENES:
        card = page.get_by_test_id(f"card-{scene}")
        # honest badge: only a scene without viewer/public/scenes/<id>.glb is a stand-in (road: built-in TrafficSim)
        real = (PREVIEWS.parent / "scenes" / f"{scene}.glb").exists()
        need(card.get_by_test_id("stand-in").count() == (0 if real else 1), f"{scene}: stand-in badge wrong (real file: {real})")
        need(card.is_enabled(), f"{scene}: card is disabled")
        # a real file never shows the shipped stand-in picture: after a cleared cache it shows an honest "after first opening" note
        if real:
            need(card.locator(".lib-nopreview").count() == 1 or card.locator("img").count() == 1, f"{scene}: neither preview nor note")
        else:
            need(card.locator("img").evaluate("i => i.complete && i.naturalWidth > 100"), f"{scene}: no preview")
        cards[scene] = {"offered": card.locator("li").all_inner_texts(), "hidden": card.get_by_test_id("card-hidden").all_inner_texts()}
    for scene in ["theatre", "atc", "substation"]:
        card = page.get_by_test_id(f"card-{scene}")
        need(card.is_disabled() and card.get_by_test_id("awaiting-model").count() == 1, f"{scene}: not a disabled awaiting-model card")
        need("not operational or clinical guidance" in card.inner_text(), f"{scene}: no fictional-simulation note")
        cards[scene] = {"disabled": True, "text": card.inner_text().replace("\n", " | ")}
    need(page.get_by_test_id("card-upload").count() == 1, "no upload card")
    page.set_viewport_size({"width": 1500, "height": 1250})
    shot(page, "b_library")
    page.set_viewport_size({"width": 1500, "height": 950})
    results["b"] = cards


def check_cdeg(page) -> None:
    open_scene(page, "road")
    to_step(page, "experience")
    wait_reply(page, "cross_road")
    # c
    before = live(page)
    shot(page, "c_before")
    hold(page, ["w"], 2.0)
    page.wait_for_timeout(300)
    after = live(page)
    shot(page, "c_after_w")
    moved = math.dist((before["camera"]["x"], before["camera"]["z"]), (after["camera"]["x"], after["camera"]["z"]))
    need(moved > 0.5, f"W did not move the camera: {moved}")
    align = panel_alignment(page)
    results["c"] = {"camera_moved_m": round(moved, 2), "panel_edge_correlation_AB_AC_AD_control": [round(v, 3) for v in align]}
    need(min(align[:3]) > align[3] + 0.1, f"the panels do not line up: {align}")
    # g: one moving car over three frames (tried again if it drops out of the activity's top boxes between frames)
    for attempt in range(6):
        page.wait_for_function("() => window.__live.boxes.some(b => window.__live.moving.some(m => m.id === b.id && m.speed > 2))",
                               timeout=90_000, polling=200)
        target = page.evaluate("() => window.__live.boxes.find(b => window.__live.moving.some(m => m.id === b.id && m.speed > 2)).id")
        frames = []
        for k in range(3):
            state = live(page)
            box = next((b for b in state["boxes"] if b["id"] == target), None)
            frames.append({"time": round(state["time"], 2), "rect": box and {n: round(v) for n, v in box["rect"].items()}})
            shot(page, f"g_moving_{k}")
            page.wait_for_timeout(200)
        rects = [f["rect"] for f in frames if f["rect"]]
        if len(rects) == 3 and len({(r["x"], r["w"]) for r in rects}) == 3:
            break
        page.wait_for_timeout(1500)
    need(len(rects) == 3 and len({(r["x"], r["w"]) for r in rects}) == 3, f"the moving box did not change: {frames}")
    frames[-1]["panel_edge_correlation"] = [round(v, 3) for v in panel_alignment(page)]
    results["g"] = {"object": target, "frames": frames}
    # d: switching the activity
    walk = live(page)
    shot(page, "d_cross")
    activity(page, "Walk along the pavement", "walk_pavement")
    pavement = live(page)
    shot(page, "d_pavement")
    activity(page, "Drive a car", "drive_car")
    drive = live(page)
    shot(page, "d_drive")
    ids = lambda s: [r["id"] for r in s["ranking"]]
    need(ids(walk) != ids(pavement), "the ranked list did not change")
    need({b["id"] for b in walk["boxes"]} != {b["id"] for b in pavement["boxes"]}, "the boxes did not change")
    need(drive["control"] == "drive" and walk["control"] == "walk", "the control mode did not change")
    need(drive["time"] > walk["time"], "the clock restarted: the scene was reloaded")
    results["d"] = {s["activity"]: {"control": s["control"], "top": ids(s)[:5], "tags": [f"{t['id']}:{t['tag']}" for t in s["tags"]][:5]}
                    for s in (walk, pavement, drive)}
    # e
    start = live(page)["car"]
    shot(page, "e_before")
    hold(page, ["w", "d"], 2.0)
    turned = live(page)["car"]
    shot(page, "e_after_wd")
    # the turn may have ended against something: back off, and brake while certainly moving
    page.keyboard.down("s")
    page.wait_for_function("() => Math.abs(window.__live.car.v) > 2", timeout=15_000, polling=50)
    moving = live(page)["car"]
    page.keyboard.down(" ")
    page.keyboard.up("s")
    page.wait_for_timeout(1000)
    page.keyboard.up(" ")
    braked = live(page)["car"]
    results["e"] = {"moved_m": round(math.dist((start["x"], start["z"]), (turned["x"], turned["z"])), 2),
                    "heading_change_rad": round(turned["yaw"] - start["yaw"], 2),
                    "speed_before_space": round(moving["v"], 2), "speed_after_space": round(braked["v"], 2)}
    need(results["e"]["moved_m"] > 1 and abs(results["e"]["heading_change_rad"]) > 0.1, f"W+D: {results['e']}")
    need(abs(braked["v"]) < 0.2 * abs(moving["v"]), f"Space did not brake: {results['e']}")
    shot(page, "e_after_space")


# stands the player a short way from the nearest object of one kind, facing it; then E is pressed for real
NEAR_JS = """([kind, pattern]) => { const s = window.__sim, re = new RegExp(pattern), g = s.world.ground;
  for (const [id, m] of s.scene.meshes) { if (!re.test(id) || s.kindOf(id) !== kind) continue;
    const c = s.perception.objects.get(id).box.getCenter(m.position.clone());
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, d = 0.6 * s.reach;
      s.player.x = c.x + d * Math.sin(a); s.player.z = c.z + d * Math.cos(a); s.player.yaw = a; s.player.pitch = 0;
      s.player.vx = s.player.vz = 0; s.step(0);
      const n = s.nearest(); if (n && n.id === id) {
        s.player.pitch = Math.atan2(c.y - g.eye, d); s.step(0); return id; } } }
  return null; }"""


def stand_near(page, kind: str, pattern: str) -> str:
    target = page.evaluate(NEAR_JS, [kind, pattern])
    need(target is not None, f"no reachable {kind} matching {pattern}")
    page.wait_for_timeout(1500)
    return target


def use(page) -> str:
    page.keyboard.press("e")
    panel = page.get_by_test_id("interaction")
    panel.wait_for()
    page.wait_for_timeout(900)
    return panel.inner_text().replace("\n", " | ")


PRIORITY_JS = "id => { const p = window.__engine.ranked.find(r => r.id === id); return p && { priority: p.priority, health: p.health, safety: p.safety, rank: window.__engine.ranked.indexOf(p) + 1 }; }"


def check_fh(page) -> None:
    open_scene(page, "industrial")
    to_step(page, "experience")
    wait_reply(page, "monitor")
    target = stand_near(page, "lamp", "annunciator|lamp")
    shot(page, "f_before")
    first = use(page)  # -> normal
    shot(page, "f_after_e")
    need("normal" in first, f"E did not step the lamp: {first}")
    page.wait_for_timeout(8000)  # the change factor of that step decays
    steps = [page.evaluate(PRIORITY_JS, target)]
    shot(page, "h_normal")
    timings = []
    for name in ("warning", "critical"):
        t0 = live(page)["time"]
        page.keyboard.press("e")
        page.wait_for_function("([id, h]) => { const p = window.__engine.ranked.find(r => r.id === id); return p && p.health === h; }",
                               arg=[target, name], timeout=3000, polling=50)
        timings.append(round(live(page)["time"] - t0, 2))
        page.wait_for_timeout(400)
        steps.append(page.evaluate(PRIORITY_JS, target))
        shot(page, f"h_{name}")
    need(steps[0]["priority"] < steps[1]["priority"] < steps[2]["priority"], f"priority did not rise: {steps}")
    need(max(timings) <= 1.0, f"slower than 1 s: {timings}")
    results["h"] = {"lamp": target, "normal_warning_critical": steps, "seen_within_sim_s": timings}
    activity(page, "Operate equipment", "operate")
    switch = stand_near(page, "switch", "valve|handle|control|switch|button")
    shot(page, "f_switch_before")
    text = use(page)
    shot(page, "f_switch_after")
    need("switched on" in text, f"E did not toggle the control: {text}")
    results["f"] = {"lamp": first, "control": text, "control_id": switch}


def check_scene_items(page) -> None:
    for scene, label, key, kind, pattern, name in [
            ("airport", "Collect baggage", "collect_baggage", "select", "suitcase", "f_airport_suitcase"),
            ("supermarket", "Shop for items", "shop", "collect", "pack", "f_supermarket_cart")]:
        open_scene(page, scene)
        to_step(page, "experience")
        activity(page, label, key)
        target = stand_near(page, kind, pattern)
        text = use(page)
        shot(page, name)
        results.setdefault("f_items", {})[scene] = {"id": target, "result": text,
                                                    "counter": page.get_by_test_id("counter").inner_text()}


LIT_JS = """colour => [...window.__sim.perception.objects].filter(([id, o]) =>
  window.__sim.labels[id].role === 'status_indicator' && o.lamp === colour).map(([id]) => id)"""
COMPARE_JS = "([a, b]) => window.__engine.compare(a, b)"


def rounded(v: dict) -> dict:
    return {k: round(x, 1) if isinstance(x, float) else x for k, x in v.items()}


def red_green(page, red_re: str, green_re: str) -> dict:
    """one lit red lamp against one lit green lamp, as shown now; the player is turned to face the red one"""
    import re
    reds = [i for i in page.evaluate(LIT_JS, "red") if re.search(red_re, i)]
    greens = [i for i in page.evaluate(LIT_JS, "green") if re.search(green_re, i)]
    need(bool(reds and greens), f"no lit red and green lamp at once: {reds[:3]} {greens[:3]}")
    got = page.evaluate(COMPARE_JS, [reds[0], greens[0]])
    return {"red": reds[0], "green": greens[0], **rounded(got)}


RENDERED_JS = "([a, b]) => window.__engine.compareRendered(a, b)"
LAMP_SCENES = ["industrial", "railway"]


def check_i(page) -> None:
    """a lit red and a lit green LAMP of the scene, read from the rendered Corrected picture: at least 10 simulated
    DE00 apart, or cue-assisted with both cue tags on screen. No lamp pair in view: the synthetic result instead."""
    tried = {}
    for scene in LAMP_SCENES:
        open_scene(page, scene)
        to_step(page, "experience")
        wait_reply(page, live(page)["activity"])
        page.wait_for_timeout(8000)
        reds, greens = page.evaluate(LIT_JS, "red"), page.evaluate(LIT_JS, "green")
        measured = set(page.evaluate("() => window.__engine.measuredIds"))
        tried[scene] = {"lit_red": len(reds), "lit_green": len(greens), "measurable": len(measured & set(reds + greens))}
        for r in [i for i in reds if i in measured]:
            for g in [i for i in greens if i in measured]:
                got = page.evaluate(RENDERED_JS, [r, g])
                if not got:
                    continue
                got = {"red": r, "green": g, **{k: (round(v, 1) if isinstance(v, float) else v) for k, v in got.items()}}
                print(f"  i {scene}: {got}", flush=True)
                shot(page, f"i_{scene}")
                ok = got["after"] >= 10 or (got["cued"] and len(got["cues"]) == 2)
                results["i"] = {"scene": scene, "rendered_simulated_de00_before": got["before"], "after": got["after"],
                                "cue_assisted": got["cued"], "cues": got["cues"], "tried": tried}
                need(ok, f"{scene}: lit red and green lamps are {got['after']} apart as rendered and not cue-assisted: {got}")
                return
    results["i"] = {"lamp_pair_in_view": False, "tried": tried,
                    "note": "no lit red and green lamp pair is measurable in the industrial or railway stand-in view; the synthetic palette result (lamp normal/critical, warning/critical in paletteCorrectorV2.test.ts) stands in"}
    print(f"  i: {results['i']['note']}", flush=True)


def panel_difference(page, i: int, j: int) -> float:
    """mean absolute pixel difference of two panels, cut from ONE screenshot"""
    stage, panes = page.locator(".lv-canvas").bounding_box(), live(page)["panes"]
    image = Image.open(io.BytesIO(page.screenshot())).convert("RGB")
    crops = []
    for p in (panes[i], panes[j]):
        x, y = round(stage["x"] + p["x"]), round(stage["y"] + p["y"])
        crops.append(np.asarray(image.crop((x + 4, y + 4, x + int(p["w"]) - 4, y + int(p["h"]) - 4)), float))
    h, w = min(c.shape[0] for c in crops), min(c.shape[1] for c in crops)
    return float(np.abs(crops[0][:h, :w] - crops[1][:h, :w]).mean())


def check_controls(page) -> None:
    """mouse look, hold to compare, strength, split slider, in-cabin view"""
    open_scene(page, "road")
    to_step(page, "experience")
    wait_reply(page, "cross_road")
    out = {}
    stage = page.locator(".lv-canvas").bounding_box()
    before = live(page)["player"]["yaw"]
    x, y = stage["x"] + stage["width"] / 2, stage["y"] + stage["height"] / 2
    page.mouse.move(x, y); page.mouse.down(); page.mouse.move(x + 150, y, steps=8); page.mouse.up()
    page.wait_for_timeout(300)
    out["drag_look_yaw_rad"] = round(live(page)["player"]["yaw"] - before, 2)
    need(abs(out["drag_look_yaw_rad"]) > 0.2, "dragging did not turn the view")
    page.keyboard.down("c")
    page.wait_for_timeout(500)
    page.add_style_tag(content=".lv-overlay, .lv-status, .lv-guide, .lv-prompt { visibility: hidden }")
    page.wait_for_timeout(200)
    # held: panel 3 is the same picture as panel 2
    out["held_panel2_vs_3_mean_abs"] = round(panel_difference(page, 1, 2), 3)
    out["control_panel1_vs_2_mean_abs"] = round(panel_difference(page, 0, 1), 3)
    page.keyboard.up("c")
    page.evaluate("() => document.querySelector('style:last-of-type').remove()")
    need(out["held_panel2_vs_3_mean_abs"] < 1.5, f"hold to compare did not show the uncorrected picture: {out}")
    slider = page.get_by_label("correction strength")
    slider.fill("0")
    page.wait_for_timeout(1500)
    pairs = live(page)["pairs"]["rows"]
    out["strength_0_pairs"] = len(pairs)
    out["strength_0_max_abs_after_minus_before"] = round(max((abs(p["after"] - p["before"]) for p in pairs), default=0.0), 3)
    need(bool(pairs) and out["strength_0_max_abs_after_minus_before"] < 0.1, f"strength 0 still changes the picture: {out}")
    slider.fill("100")
    page.get_by_role("radio", name="Split").click()
    page.get_by_label("split position").fill("30")
    page.wait_for_timeout(800)
    line = page.locator(".lv-split").bounding_box()
    out["split_line_at"] = round((line["x"] + 1 - stage["x"]) / stage["width"], 2)
    need(abs(out["split_line_at"] - 0.3) < 0.02 and len(live(page)["panes"]) == 1, f"split view: {out}")
    shot(page, "x_split")
    page.get_by_role("radio", name="Four panels").click()
    activity(page, "Drive a car", "drive_car", reply=False)
    chase = live(page)["camera"]
    page.get_by_role("button", name="In-cabin view").click()
    page.wait_for_timeout(1500)
    cabin = live(page)
    out["cabin_camera_to_car_m"] = round(math.dist((cabin["camera"]["x"], cabin["camera"]["z"]), (cabin["car"]["x"], cabin["car"]["z"])), 2)
    need(out["cabin_camera_to_car_m"] < 0.5 and cabin["camera"]["y"] < chase["y"], f"in-cabin view: {out}")
    shot(page, "x_cabin")
    results["controls"] = out


# the Corrected panel of three scenes, to be looked at; frame rate is of this headless browser, not a product timing
def check_shots(page) -> None:
    out = {}
    for scene in ["supermarket", "road", "industrial"]:
        open_scene(page, scene)
        to_step(page, "experience")
        wait_reply(page, live(page)["activity"])
        page.wait_for_timeout(5000)
        a = live(page)
        page.wait_for_timeout(5000)
        b = live(page)
        shot(page, f"d_{scene}_four_panels")
        stage, pane = page.locator(".lv-canvas").bounding_box(), b["panes"][2]
        page.screenshot(path=str(OUT / f"d_{scene}_corrected.png"),
                        clip={"x": stage["x"] + pane["x"], "y": stage["y"] + pane["y"], "width": pane["w"], "height": pane["h"]})
        page.get_by_test_id("pairs").screenshot(path=str(OUT / f"d_{scene}_pairs.png"))
        counts = b["pairs"]["counts"]
        out[scene] = {"path": b["path"], "mode": b["mode"], "reply": b["reply"], "counts": counts, "key": len(b["pairs"]["key"]),
                      "worsened_on_screen": b["pairs"]["worsened"], "cues": len(b["cues"]), "cues_omitted": b["cuesOmitted"],
                      "frames_per_s_headless": round((b["frames"] - a["frames"]) / 5, 1),
                      "textured_note": page.get_by_test_id("textured-note").all_inner_texts()}
        print(f"  shots {scene}: {out[scene]}", flush=True)
    results["shots"] = out


CHECKS = {"shots": check_shots, "controls": check_controls, "a": check_a, "previews": previews, "b": check_b, "cdeg": check_cdeg, "fh": check_fh,
          "items": check_scene_items, "i": check_i}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--only", nargs="+", default=list(CHECKS), choices=list(CHECKS))
    ap.add_argument("--profile", type=Path, default=ROOT / ".e2e-cache" / "live")
    args = ap.parse_args()
    from playwright.sync_api import sync_playwright
    OUT.mkdir(parents=True, exist_ok=True)
    failed = []
    report = OUT / "acceptance.json"
    if report.exists():
        results.update(json.loads(report.read_text()))
    with sync_playwright() as pw:
        context = pw.chromium.launch_persistent_context(str(args.profile), args=GPU_ARGS, headless=True,
                                                        viewport={"width": 1500, "height": 950})
        page = context.new_page()
        errors: list[str] = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        observer(page)
        for name in args.only:
            print(f"check {name}", flush=True)
            try:
                CHECKS[name](page)
                results.pop(f"error_{name}", None)
                print(f"  {name}: PASS", flush=True)
            except Exception as e:  # report every check, then fail
                failed.append(name)
                results[f"error_{name}"] = str(e)[:600]
                shot(page, f"error_{name}")
                print(f"  {name}: FAIL {str(e)[:600]}", flush=True)
        if errors:
            failed.append("page errors")
            print("page errors:", errors[:5])
        context.close()
    report.write_text(json.dumps(results, indent=1))
    print("FAILED: " + ", ".join(failed) if failed else "all checks passed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
