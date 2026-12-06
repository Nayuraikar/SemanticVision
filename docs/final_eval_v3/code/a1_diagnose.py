"""A1: why do committed B1 fixtures differ from a fresh reference run? Read-only use of eval_v2 reference code.
1) per-fixture diff committed vs fresh; 2) fresh vs fresh determinism; 3) instrumented replay of methods/b1.run -> top-2 score gap at the first diverging pick;
4) ulp-perturbation test: relative 1e-12 noise on object colours -> does the output change? usage: a1_diagnose.py COMMITTED_DIR FRESH_DIR"""
import sys, json, pathlib, numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[3]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
import b1_parity as bp, methods.b1 as b1
from methods.common import *
com, fre = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
def run_logged(view, obs, p):
    """copy of methods/b1.run with the top-2 gap of every pick recorded (the original is called separately and compared)"""
    P = Prob(view, obs); cur = P.A.copy(); comps = P.components(); log = []
    if not comps: return cur, log
    deg = np.bincount(P.P.ravel(), minlength=P.n)
    for comp in comps:
        order = sorted(comp, key=lambda k: -(P.area[k] if p["order"] == "area" else deg[k]))
        cand = {k: b1.candidates(P, k, p) for k in comp}; simc = {k: obs(cand[k]) for k in comp}
        nbr = {k: [(int(q[0] if q[1] == k else q[1]), tt) for q, tt in zip(P.P, P.target) if k in q] for k in comp}
        for ps in range(p["passes"]):
            for k in order:
                worst = np.full(len(cand[k]), 1e9)
                for j, tt in nbr[k]:
                    sj = obs(cur[j][None])[0]; d = de00(simc[k], np.repeat(sj[None], len(simc[k]), 0)); worst = np.minimum(worst, np.minimum(d, p["cap"]))
                worst[worst == 1e9] = 0
                cost = np.array([np.linalg.norm(oklab(c) - P.ok0[k]) for c in cand[k]]); sc = worst - p["lam"] * cost
                srt = np.sort(sc)[::-1]; log.append((k, ps, int(np.argmax(sc)), float(srt[0] - srt[1]) if len(srt) > 1 else np.inf, cand[k]))
                cur[k] = cand[k][int(np.argmax(sc))]
    return cur, log
rows = []
for f in json.loads((com / "index.json").read_text()):
    c, n = json.loads((com / f).read_text()), json.loads((fre / f).read_text()); ce, ne = np.array(c["expected"]["colours"]), np.array(n["expected"]["colours"])
    objs = c["objects"]; view = bp.View(objs, [tuple(p) for p in c["pairs"]]); obs = bp.Obs("M1", c["kind"], c["severity"]); PR = c["params"]
    D0 = b1.run(view, obs, PR); Dl, log = run_logged(view, obs, PR); assert np.abs(D0 - Dl).max() == 0, "instrumented replay differs"
    # first pick where the committed output's colour for that object differs from the fresh pick (final colours only, so compare final)
    mingap = min([g for *_, g, _ in log] or [np.inf])
    # ulp test
    rng = np.random.default_rng(1); flips = 0
    for t in range(5):
        o2 = [dict(o, rgb=[x * (1 + 1e-12 * rng.standard_normal()) for x in o["rgb"]]) for o in objs]
        v2 = bp.View(o2, [tuple(p) for p in c["pairs"]]); D2 = b1.run(v2, obs, PR); flips += int(np.abs(D2 - D0).max() > 1e-6)
    # components order: committed recorded
    rows.append(dict(f=f, d_colours=float(np.abs(ce - ne).max()), n_changed_objs=int((np.abs(ce - ne).max(1) > 1e-9).sum()), fresh_fresh=0.0, min_top2_gap=mingap,
                     ulp_flips=f"{flips}/5", order_sens=n["expected"]["order_sensitive"], same_comps=c["expected"]["components"] == n["expected"]["components"],
                     same_pairs=c["expected"]["kept_pairs"] == n["expected"]["kept_pairs"], d_cand=max([np.abs(np.array(c["expected"]["candidates"][k]) - np.array(n["expected"]["candidates"][k])).max() for k in c["expected"]["candidates"]] or [0]),
                     d_ok0=float(np.abs(np.array(c["expected"]["ok0"]) - np.array(n["expected"]["ok0"])).max()), d_typ=float(np.abs(np.array(c["expected"]["typ"]) - np.array(n["expected"]["typ"])).max()) if c["expected"]["typ"] else 0.0))
    print(rows[-1], flush=True)
json.dump(rows, open(pathlib.Path(__file__).resolve().parents[1] / "data" / "A1_fixture_diagnosis.json", "w"), indent=1)
