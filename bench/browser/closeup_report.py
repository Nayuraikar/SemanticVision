"""Check and summarise a `capture.mjs ... closeup` run. `python -m bench.browser.closeup_report <dir>`.
1) every pixel the card reports equals the SCREENSHOT at that position; 2) with the comparison switch on, tile C equals
tile B; 3) observers differ, and returning to an observer reproduces its pixels; then lamp and pair values."""
from __future__ import annotations
import csv
import json
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
from PIL import Image

GAP, STEP = 6, 0.5
INFORMATIVE = ("on vs off", "different lights")


def main(folder):
    d = Path(folder)
    data = json.loads((d / "closeup.json").read_text())
    if any("faces" not in p for r in data["runs"] for v in r["views"] if v["reading"] for p in v["reading"]["pairs"]):
        raise SystemExit("historical mixed-face capture: its summaries are kept as written, not re-summarised")
    view = data["view"]
    img = lambda name: np.asarray(Image.open(d / f"{name}.png").convert("RGB"), int)

    checked, bad, hidden = 0, [], 0
    for r in data["runs"]:
        for v in r["views"]:
            shot = img(v["shot"])
            samples = [(x["id"], x) for x in v["reading"]["lamps"]] if v["reading"] else []
            samples += [(f"{p[w]} {f['face']}", f[w]) for p in (v["reading"] or {}).get("pairs", [])
                        for f in p["faces"] for w in "ab"]
            for name, lamp in samples:
                for pane in "BC":
                    if lamp[pane] is None:
                        hidden += 1
                        continue
                    x, y = lamp["at"][pane]
                    px = shot[int(view["y"] + y), int(view["x"] + x)]
                    checked += 1
                    if np.abs(px - lamp[pane]).max() > 3:
                        bad.append((v["shot"], name, pane, lamp[pane], px.tolist()))
    print(f"card pixels vs screenshot: {checked} checked, {len(bad)} mismatched, {hidden} hidden from view")
    for row in bad[:8]:
        print("  mismatch", row)

    tw = (view["w"] - 2 * GAP) / 3
    rows = slice(int(view["y"] + 0.14 * view["h"]), int(view["y"] + 0.48 * view["h"]))   # between labels and card
    for i, r in enumerate(data["runs"]):
        shot = img(f"{i // 2}_{r['observer']}_{r['step']}_uncorrected")
        b, c = (shot[rows, int(round(k * (tw + GAP))) + 4:][:, :int(tw) - 8] for k in (1, 2))
        diff = (np.abs(b - c).max(-1) > 8).mean()
        print(f"uncorrected switch {r['observer']} step {r['step']}: pixels of C differing from B by >8 levels: {diff:.4%}")

    by = {}
    for i, r in enumerate(data["runs"]):
        for v in r["views"]:
            if v["reading"]:
                by[i // 2, r["step"], v["target"]] = v["reading"]
        print(f"run {i // 2} {r['observer']} step {r['step']}: shown={r['shownObserver']} sent={r['sentObserver']} "
              f"solver snapshot unchanged by close-up={r['sameSolveCamera']}")
    observers = [data["runs"][i]["observer"] for i in range(0, len(data["runs"]), 2)]
    px = lambda n, key: {(s, t, l["id"]): tuple(l[key]) for (m, s, t), rd in by.items() if m == n for l in rd["lamps"] if l[key]}
    for n in range(1, len(observers)):
        for key in "BC":
            a, b = px(0, key), px(n, key)
            common = a.keys() & b.keys()
            print(f"view {key}: {observers[n]} (run {n}) differs from {observers[0]} (run 0) on "
                  f"{sum(a[k] != b[k] for k in common)}/{len(common)} lamp samples")

    lamps, pairs = [], []
    for (n, step, target), rd in by.items():
        lit = {l["id"]: l["lit"] for l in rd["lamps"]}
        for l in rd["lamps"]:
            lamps.append(dict(run=n, observer=observers[n], step=step, target=target, lamp=l["id"], lit=l["lit"],
                              corrected=l["corrected"], B=l["B"], C=l["C"],
                              dE=None if l["dE"] is None else round(l["dE"], 1)))
        for p in rd["pairs"]:        # one row per shared face; a pair with none stays, as unavailable
            for f in p["faces"] or [dict(face="unavailable", model="", B=None, C=None)]:
                pairs.append(dict(run=n, observer=observers[n], step=step, target=target, a=p["a"], b=p["b"],
                                  type=p["type"], lit=f"{int(lit[p['a']])}{int(lit[p['b']])}", face=f["face"],
                                  model_face=f["model"], B=None if f["B"] is None else round(f["B"], 1),
                                  C=None if f["C"] is None else round(f["C"], 1)))
    for name, table in (("closeup_lamps", lamps), ("closeup_pairs_same_face", pairs)):
        with (d / f"{name}.csv").open("w", newline="") as f:
            w = csv.DictWriter(f, fieldnames=list(table[0]))
            w.writeheader()
            w.writerows(table)
    tally = defaultdict(list)
    for p in pairs:
        if p["type"] in INFORMATIVE and p["B"] is not None and p["C"] is not None:
            tally[p["run"], p["observer"]].append((p["C"] - p["B"], p))
    for key, v in sorted(tally.items()):
        delta = np.array([x for x, _ in v])
        print(f"informative same-face readings run {key[0]} {key[1]}: {len(v)} measured, easier {int((delta > STEP).sum())}, "
              f"unchanged {int((np.abs(delta) <= STEP).sum())}, harder {int((delta < -STEP).sum())}, "
              f"min dE00 B {min(p['B'] for _, p in v)} -> C {min(p['C'] for _, p in v)}")
        for x, p in sorted(v, key=lambda t: t[0]):
            if abs(x) > STEP:
                print(f"    step {p['step']} {p['a']} / {p['b']} ({p['type']}) face {p['face']} model={p['model_face']} "
                      f"{p['B']} -> {p['C']}")
    want = [(402, "sig_S"), (402, "sig_E"), (540, "sig_E"), (402, "veh2:rear"), (540, "veh2:rear"), (402, "veh2:front"),
            (402, "hazard_beacon"), (402, "veh0:rear")]
    for n, obs in enumerate(observers[:3]):
        print(f"--- {obs}")
        for step, target in want:
            for l in by.get((n, step, target), {}).get("lamps", []):
                print(f"  {step} {target:13s} {l['id']:14s} {'lit' if l['lit'] else 'off'} corrected={l['corrected']} "
                      f"B={l['B']} C={l['C']} dE={None if l['dE'] is None else round(l['dE'], 1)}")


if __name__ == "__main__":
    main(sys.argv[1])
