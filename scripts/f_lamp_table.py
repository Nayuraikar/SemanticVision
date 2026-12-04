"""Lamp assist verification (separate from the frozen corrector): simulated CIEDE2000 between lamp pairs of different state, before vs after the assist.
Observer + CIEDE2000 = colour-science (Machado2009, delta_E CIE 2000), independent of the viewer. Lamp colours: rendered 'before' colours from the live app
(artifacts/final-validation/phase3/pOff.json, world paused). Assist transform = the real viewer code (live/lampAssist.ts via vite-node).
Usage: .venv/bin/python scripts/f_lamp_table.py > artifacts/final-validation/followup2/lamp_table.md"""
import json, subprocess, itertools, numpy as np, colour, warnings
warnings.filterwarnings("ignore")
WP = colour.CCS_ILLUMINANTS["CIE 1931 2 Degree Standard Observer"]["D65"]
lab = lambda rgb: colour.XYZ_to_Lab(colour.RGB_to_XYZ(np.clip(rgb, 0, 1), "sRGB", WP, apply_cctf_decoding=False), WP)
TY = {"protan": "Protanomaly", "deutan": "Deuteranomaly", "tritan": "Tritanomaly"}
dE = lambda M, a, b: float(colour.delta_E(lab(M @ np.asarray(a)), lab(M @ np.asarray(b)), method="CIE 2000"))
def kind_of(c):  # linear-RGB hue, same cuts as explore/lamps.ts lampStateFrom
    mx, mn = max(c), min(c); d = mx - mn
    if mx <= 0.05 or d / mx < 0.7: return None
    r, g, b = c; h = 60 * (((g - b) / d + 6) % 6 if mx == r else (b - r) / d + 2 if mx == g else (r - g) / d + 4)
    return "red" if h < 10 or h >= 345 else "amber" if h < 65 else "green" if 80 <= h < 180 else None
R = json.load(open("artifacts/final-validation/phase3/pOff.json")); R.pop("_page_errors", None)
rows, cache = [], {}
for key, d in R.items():
    sc, kind, sev = key.split("|"); sev = float(sev)
    if "error" in d: continue
    lamps = {}
    rank = [r["id"] for r in d["ranking"]]
    for r in d["rendered"]:
        L = d["labels"].get(r["id"], {})
        k = kind_of(r["before"]) if L.get("role") == "status_indicator" and L.get("class") in ("light", "indicator") else None
        if k: lamps[r["id"]] = (k, r["before"])
    top = {i: v for i, v in lamps.items() if i in rank[:12]}
    pool, basis = (top, "top-12 ranked") if len({v[0] for v in top.values()}) >= 2 else (lamps, "all visible lit lamps")
    pairs = [(a, b) for a, b in itertools.combinations(sorted(pool), 2) if pool[a][0] != pool[b][0]]
    ids = sorted({x for p in pairs for x in p})
    if ids:
        inp = json.dumps([{"kind": pool[i][0], "rgb": pool[i][1]} for i in ids])
        out = json.loads(subprocess.run(["npx", "vite-node", "../scripts/f_lamp_apply.ts"], input=inp, text=True, capture_output=True, cwd="viewer", check=True).stdout)
        sp = {i: o for i, o in zip(ids, out)}
    M = np.eye(3) if sev == 0 else colour.blindness.matrix_cvd_Machado2009(TY[kind], sev)
    b4, aft, trough = [], [], []
    for a, b in pairs:
        ca, cb = pool[a][1], pool[b][1]; sa, sb = sp[a]["split"], sp[b]["split"]
        b4.append(dE(M, ca, cb)); aft.append(dE(M, sa, sb))
        # best moment of the pulse: each lamp at its own trough vs the other at its peak, take the larger
        ta = [x * sp[a]["trough"] for x in sa]; tb = [x * sp[b]["trough"] for x in sb]
        trough.append(max(dE(M, ta, sb), dE(M, sa, tb), aft[-1]))
    rows.append((sc, kind, sev, basis, len(ids), len(pairs), b4, aft, trough))
f = lambda v: f"{np.mean(v):.1f}" if v else "-"
mn = lambda v: f"{np.min(v):.1f}" if v else "-"
lt = lambda v, t=10: f"{sum(x < t for x in v)}/{len(v)}" if v else "-"
print("| scene | observer | lamps (basis) | distinct-state pairs | mean dE00 before | after split | after split+pulse best | min before | min after | pairs < 10 before | after split |")
print("|---|---|---|---|---|---|---|---|---|---|---|")
for sc, kind, sev, basis, n, np_, b4, aft, tr in rows:
    print(f"| {sc} | {kind} {sev} | {n} ({basis}) | {np_} | {f(b4)} | {f(aft)} | {f(tr)} | {mn(b4)} | {mn(aft)} | {lt(b4)} | {lt(aft)} |")
allb = [x for r in rows for x in r[6]]; alla = [x for r in rows for x in r[7]]
print(f"\nAll pairs pooled: n={len(allb)}, mean before {f(allb)} -> after {f(alla)}; pairs < 10: {lt(allb)} -> {lt(alla)}; worsened pairs: {sum(a < b - 0.5 for a, b in zip(alla, allb))}")
