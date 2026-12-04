"""Severity 0: A,B,C,D pane pixels (same camera, paused sim). Interior-patch medians at each labelled box centre + whole-pane diff."""
import json, glob, os, numpy as np
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); out = ["# Severity 0 pixel check (A=B=C=D?)", "pane crops from screenshots (3 px trimmed); patch = central 40% of each box rect (rect in pane coordinates); numbers 0-255", "", "| case | pair | whole-pane mean abs diff | % px differing >4 | max patch-median diff over boxes (n boxes) |", "|---|---|---|---|---|"]
res = []
for f in sorted(glob.glob(H + "/raw/*_0.0_whole.json")):
    n = os.path.basename(f)[:-5]; st = json.load(open(f)); P = {t: np.asarray(Image.open(f"{H}/{n}_{t}.png").convert("RGB"), float) for t in "ABCD"}
    h = min(p.shape[0] for p in P.values()); w = min(p.shape[1] for p in P.values())
    for t in "BCD":
        d = np.abs(P[t][:h, :w] - P["A"][:h, :w]); mx = 0; k = 0
        for b in st["boxes"]:
            r = b["rect"]; x0, y0 = int(r["x"] - 3 + r["w"] * .3), int(r["y"] - st["panes"][0]["y"] - 3 + r["h"] * .3); x1, y1 = int(x0 + r["w"] * .4), int(y0 + r["h"] * .4)
            if x0 < 0 or y0 < 0 or x1 > w or y1 > h or x1 - x0 < 2 or y1 - y0 < 2: continue
            m = max(abs(np.median(P[t][y0:y1, x0:x1, c]) - np.median(P["A"][y0:y1, x0:x1, c])) for c in range(3)); mx = max(mx, m); k += 1
        res.append(dict(case=n, pair=f"A-{t}", mean=float(d.mean()), frac=float((d.max(2) > 4).mean()), patch=mx, nbox=k))
        out.append(f"| {n} | A vs {t} | {d.mean():.2f} | {100*(d.max(2)>4).mean():.2f} | {mx:.1f} ({k}) |")
open(H + "/SEV0_pixels.md", "w").write("\n".join(out)); json.dump(res, open(H + "/sev0.json", "w"), indent=1)
print(max(r["patch"] for r in res), max(r["mean"] for r in res), len(res))
