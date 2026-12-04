"""Followup: inverse mapping for the calibration summary. Fit on clean-noise seeds 0,1 (phase1); evaluate on other seeds / noise model.
Output: artifacts/final-validation/followup2/calib_fit.json (+ prints before/after). Usage: f_calib_fit.py [heldout_runs.json]"""
import json, sys, numpy as np
D = "artifacts/final-validation/"
P1 = json.load(open(D + "phase1/calib_runs.json")); HO = json.load(open(sys.argv[1] if len(sys.argv) > 1 else D + "followup2/heldout_seed2/calib_runs.json"))
fit = [r for r in P1 if r["noisy"] == 0]
feat = lambda r: (r["est_sev"], r["p_normal"] or 0)
# severity inverse map: linear on deficient observers, clipped to [0,1]
dfit = [r for r in fit if r["sev"] > 0]
x = np.array([r["est_sev"] for r in dfit]); y = np.array([r["sev"] for r in dfit]); b, a = np.polyfit(x, y, 1)
cor = lambda s: float(np.clip(a + b * s, 0, 1))
# no-deficiency rule: declared when p_normal >= tn AND est_sev <= ts ; grid-fit maximising balanced accuracy, ties -> stricter
best = None
for tn in np.arange(0.05, 0.6, 0.05):
    for ts in np.arange(0.1, 0.5, 0.025):
        rule = lambda r: (r["p_normal"] or 0) >= tn and r["est_sev"] <= ts
        tp = np.mean([rule(r) for r in fit if r["sev"] == 0]); tnr = np.mean([not rule(r) for r in fit if r["sev"] >= .5])
        sc = (tp + tnr) / 2
        if best is None or sc > best[0] + 1e-9: best = (sc, float(tn), float(ts), tp, tnr)
_, TN, TS, tp, tnr = best
declared = lambda r: (r["p_normal"] or 0) >= TN and r["est_sev"] <= TS
# top-2: second type shown when its probability >= RATIO * top probability (among protan/deutan/tritan)
def types(r): return sorted(((k, r["type_probs"].get(k, 0)) for k in ("protan", "deutan", "tritan")), key=lambda t: -t[1])
def top2(r, ratio): t = types(r); return [t[0][0]] + ([t[1][0]] if t[1][1] >= ratio * t[0][1] else [])
ratios = np.arange(0.3, 1.01, 0.05)
def t2score(rs, ratio):  # (hit rate truth in shown set, mean shown)
    d = [r for r in rs if r["sev"] >= .5]; return np.mean([r["kind"] in top2(r, ratio) for r in d]), np.mean([len(top2(r, ratio)) for r in d])
# choose ratio on fit set: smallest shown-set that gets hit rate >= 0.95 (else max hit)
RATIO = next((float(q) for q in ratios[::-1] if t2score(fit, q)[0] >= 0.95), float(ratios[0]))
# note: iterating from 1.0 downward gives the largest ratio (fewest 2-type displays) reaching 95% hit
def report(name, rs):
    d = [r for r in rs if r["sev"] > 0]; z = [r for r in rs if r["sev"] == 0]; hi = [r for r in d if r["sev"] >= .5]
    e0 = np.array([r["est_sev"] - r["sev"] for r in d]); e1 = np.array([cor(r["est_sev"]) - r["sev"] for r in d])
    print(f"{name:34s} n={len(rs):3d} | sev MAE before {np.abs(e0).mean():.3f} after {np.abs(e1).mean():.3f} | bias before {e0.mean():+.3f} after {e1.mean():+.3f}"
          f" | sev>=.75 bias {np.mean([r['est_sev']-r['sev'] for r in d if r['sev']>=.75]):+.3f} -> {np.mean([cor(r['est_sev'])-r['sev'] for r in d if r['sev']>=.75]):+.3f}"
          f" | no-deficiency: sev0 declared {np.mean([declared(r) for r in z]) if z else float('nan'):.2f}, deficient(>=.5) wrongly declared {np.mean([declared(r) for r in hi]):.2f}"
          f" | top1 right {np.mean([types(r)[0][0]==r['kind'] for r in hi]):.2f} top2 hit {t2score(rs, RATIO)[0]:.2f} (shows 2 types {t2score(rs, RATIO)[1]-1:.0%})")
    return dict(n=len(rs))
print(f"fit: sev = {a:.3f} + {b:.3f}*est ; no-deficiency: p_normal>={TN:.2f} & est_sev<={TS:.3f} (fit tpr {tp:.2f}, tnr {tnr:.2f}); top2 ratio {RATIO:.2f}")
sets = {"FIT clean seeds0,1 (in-sample)": fit, "held-out clean seed2": [r for r in HO if r["noisy"] == 0], "held-out noisy seed2 (new noise)": [r for r in HO if r["noisy"] == 1],
        "held-out noisy seeds0,1 (new noise)": [r for r in P1 if r["noisy"] == 1]}
for k, v in sets.items():
    if v: report(k, v)
json.dump(dict(sev_a=a, sev_b=b, TN=TN, TS=TS, RATIO=RATIO), open(D + "followup2/calib_fit.json", "w"))
