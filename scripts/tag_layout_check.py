"""Real-browser layout check of the tags in the live screen (Road, Industrial, Railway, Hospital) at two window widths.
Measures the DOM: no two tags overlap, none leaves its panel, none covers the panel-name chip, the key box or the controls
hint, the key box and the hint do not overlap, no tag text is clipped, and the share of tags with an ellipsis is small.
Screenshots and numbers go to artifacts/final-validation/e1/. Needs vite on 5173 and the backend on 8000 (scripts/start.sh).
Uses an EXISTING saved profile as the observer (--observer, default a deutan 0.5 one) and creates none.

  PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/tag_layout_check.py --profile <dir> [--only road ...]

The first opening of a GLB scene runs the local vision model (minutes); --profile keeps its cache between runs."""
from __future__ import annotations
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "artifacts" / "final-validation" / "e1"
WEB = "http://localhost:5173"
SCENES = ["road", "industrial", "railway", "hospital"]
VIEWPORTS = [(1440, 900), (1060, 800)]
GPU_ARGS = ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
MAX_ELLIPSIS_SHARE = 0.05

MEASURE = """() => {
  const rect = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  const stage = rect(document.querySelector('.lv-stage'));
  const rel = (r) => ({ x: r.x - stage.x, y: r.y - stage.y, w: r.w, h: r.h });
  const panes = [...document.querySelectorAll('.lv-pane')].map((p) => ({ name: p.querySelector('.lv-panelname')?.textContent ?? '', r: rel(rect(p)), el: p }));
  const tags = [...document.querySelectorAll('.lv-tag')].map((e) => { const t = e.querySelector('.lv-tagtext'); return { id: e.getAttribute('aria-label'), text: t ? t.textContent : '', r: rel(rect(e)),
    clipped: !!t && t.scrollWidth > t.clientWidth + 1, ellipsis: !!t && t.textContent.endsWith('…') }; });
  const cues = [...document.querySelectorAll('.lv-cue')].map((e) => ({ id: e.getAttribute('data-id'), text: e.textContent, full: e.getAttribute('aria-label'), r: rel(rect(e)),
    clipped: e.scrollWidth > e.clientWidth + 1, ellipsis: e.textContent.endsWith('…') }));
  const one = (s) => { const e = document.querySelector(s); return e ? rel(rect(e)) : null; };
  return { stage, panes: panes.map((p) => ({ name: p.name, r: p.r })), tags, cues, key: one('.lv-cuebar'), guide: one('.lv-guide'),
    chips: panes.map((p) => { const c = p.el.querySelector('.lv-panelname'); return c ? rel(rect(c)) : null; }),
    hidden: document.querySelector('[data-testid=hidden-tags]')?.textContent ?? '', live: { cues: window.__live?.cues ?? null, omitted: window.__live?.cuesOmitted ?? null } };
}"""


def hit(a, b):
    return a["x"] < b["x"] + b["w"] - 0.5 and b["x"] < a["x"] + a["w"] - 0.5 and a["y"] < b["y"] + b["h"] - 0.5 and b["y"] < a["y"] + a["h"] - 0.5


def within(a, o):
    return a["x"] >= o["x"] - 0.5 and a["y"] >= o["y"] - 0.5 and a["x"] + a["w"] <= o["x"] + o["w"] + 0.5 and a["y"] + a["h"] <= o["y"] + o["h"] + 0.5


def problems(m: dict) -> tuple[list[str], dict]:
    bad: list[str] = []
    panes = m["panes"]
    if len(panes) != 4:
        return [f"expected 4 panels, found {len(panes)}"], {}
    a, c = panes[0]["r"], panes[2]["r"]
    items = [("box", t["id"], t["r"], a, t) for t in m["tags"]] + [("cue", t["id"], t["r"], c, t) for t in m["cues"]]
    for kind, id_, r, pane, t in items:
        if not within(r, pane):
            bad.append(f"{kind} tag {id_} leaves its panel (tag {[round(v) for v in r.values()]}, panel {[round(v) for v in pane.values()]})")
        if t["clipped"]:
            bad.append(f"{kind} tag {id_} text is clipped ({t['text']!r})")
        for name, other in [("key box", m["key"]), ("controls hint", m["guide"])] + [(f"name chip {i}", ch) for i, ch in enumerate(m["chips"])]:
            if other and hit(r, other):
                bad.append(f"{kind} tag {id_} covers the {name}")
    for i in range(len(items)):
        for j in range(i + 1, len(items)):
            if hit(items[i][2], items[j][2]):
                bad.append(f"{items[i][0]} tag {items[i][1]} and {items[j][0]} tag {items[j][1]} overlap")
    if m["key"] and m["guide"] and hit(m["key"], m["guide"]):
        bad.append("the key box overlaps the controls hint")
    total = len(items)
    cut = sum(1 for it in items if it[4]["ellipsis"])
    short = sum(1 for k, _, _, _, t in items if k == "cue" and t["text"] != t["full"]) + sum(1 for k, _, _, _, t in items if k == "box" and not t["text"].strip() or False)
    if total and cut / total > MAX_ELLIPSIS_SHARE:
        bad.append(f"{cut} of {total} tags carry an ellipsis (limit {MAX_ELLIPSIS_SHARE:.0%})")
    return bad, {"tags": total, "ellipsis": cut, "shortened_or_dot": short, "hidden_cues": m["live"]["omitted"], "hidden_names": m["hidden"]}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--profile", required=True, type=Path, help="browser profile dir (keeps the scene analysis cache)")
    ap.add_argument("--observer", default="profile:9649038f91a2", help="an existing saved profile id (deutan 0.5)")
    ap.add_argument("--only", nargs="*", default=SCENES)
    args = ap.parse_args()
    from playwright.sync_api import sync_playwright
    OUT.mkdir(parents=True, exist_ok=True)
    report: dict = {}
    with sync_playwright() as pw:
        ctx = pw.chromium.launch_persistent_context(str(args.profile), args=GPU_ARGS, headless=True, viewport={"width": VIEWPORTS[0][0], "height": VIEWPORTS[0][1]})
        page = ctx.new_page()
        page.goto(f"{WEB}/draco/", wait_until="domcontentloaded")
        page.evaluate("(o) => { localStorage.setItem('sv.observer', o); sessionStorage.clear(); }", args.observer)
        for scene in args.only:
            page.set_viewport_size({"width": VIEWPORTS[0][0], "height": VIEWPORTS[0][1]})
            page.goto(f"{WEB}/#/scenes")
            try:
                page.wait_for_timeout(1500)
                gate = page.get_by_text("Set up your observer")
                if gate.count():
                    # the gate asks again: choose the EXISTING saved profile (creates nothing)
                    page.get_by_role("button", name=f"profile {args.observer.split(':')[1]}").first.click()
                page.get_by_test_id(f"card-{scene}").wait_for(timeout=60_000)
            except Exception:
                page.screenshot(path=str(OUT / f"{scene}-library-failed.png"))
                raise
            page.evaluate("() => { delete window.__live; }")
            page.get_by_test_id(f"card-{scene}").click()
            page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20", timeout=900_000, polling=1000)
            while page.evaluate("() => window.__live.step") != "experience":
                before = page.evaluate("() => window.__live.step")
                page.get_by_test_id("next").click()
                page.wait_for_function("s => window.__live.step !== s", arg=before)
            page.wait_for_function("() => window.__live.reply", timeout=180_000, polling=500)
            for (w, h) in VIEWPORTS:
                page.set_viewport_size({"width": w, "height": h})
                page.wait_for_timeout(4000)
                m = page.evaluate(MEASURE)
                bad, stats = problems(m)
                key = f"{scene}@{w}"
                report[key] = {"problems": bad, "stats": stats, "stage": m["stage"], "panes": [p["r"] for p in m["panes"]]}
                page.screenshot(path=str(OUT / f"{scene}-{w}.png"))
                print(f"{key}: {len(bad)} problems, {stats}", flush=True)
                for b in bad[:12]:
                    print("   ", b, flush=True)
        ctx.close()
    (OUT / "report.json").write_text(json.dumps(report, indent=1))
    return 1 if any(v["problems"] for v in report.values()) else 0


if __name__ == "__main__":
    sys.exit(main())
