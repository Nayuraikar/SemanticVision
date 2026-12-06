"""A1 follow-up 2: add 1e-13 relative noise to the greedy scores of alt_g02_protan0.7 (seeded) and test whether the COMMITTED colours are reachable by tie-breaking alone."""
import sys, json, pathlib, numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[3]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
import b1_parity as bp, methods.b1 as b1
from methods.common import *
c = json.loads((ROOT / "viewer/src/live/fixtures/b1/alt_g02_protan0.7.json").read_text()); objs = c["objects"]
view = bp.View(objs, [tuple(p) for p in c["pairs"]]); obs = bp.Obs("M1", c["kind"], c["severity"]); p = c["params"]; com = np.array(c["expected"]["colours"])
P = Prob(view, obs); deg = np.bincount(P.P.ravel(), minlength=P.n); comps = P.components()
pre = {}
for comp in comps:
    cand = {k: b1.candidates(P, k, p) for k in comp}; pre[tuple(comp)] = (cand, {k: obs(cand[k]) for k in comp}, {k: np.array([np.linalg.norm(oklab(cc) - P.ok0[k]) for cc in cand[k]]) for k in comp})
def run(rng):
    cur = P.A.copy()
    for comp in comps:
        order = sorted(comp, key=lambda k: -(P.area[k] if p["order"] == "area" else deg[k])); cand, simc, cost = pre[tuple(comp)]
        nbr = {k: [(int(q[0] if q[1] == k else q[1]), tt) for q, tt in zip(P.P, P.target) if k in q] for k in comp}
        for _ in range(p["passes"]):
            for k in order:
                worst = np.full(len(cand[k]), 1e9)
                for j, tt in nbr[k]:
                    sj = obs(cur[j][None])[0]; d = de00(simc[k], np.repeat(sj[None], len(simc[k]), 0)); worst = np.minimum(worst, np.minimum(d, p["cap"]))
                worst[worst == 1e9] = 0; sc = worst - p["lam"] * cost[k]
                if rng is not None: sc = sc * (1 + 1e-13 * rng.standard_normal(len(sc)))
                cur[k] = cand[k][int(np.argmax(sc))]
    return cur
base = run(None); print("noise-free reproduces fresh reference:", np.abs(base - b1.run(view, obs, p)).max() == 0)
rng = np.random.default_rng(20261205); outs = []; hit = 0; N = 300
for i in range(N):
    D = run(rng); outs.append(D); hit += int(np.abs(D - com).max() < 1e-9)
uniq = {tuple(np.round(D, 9).ravel()) for D in outs}
print(f"N={N} noisy runs (relative score noise 1e-13): distinct outputs={len(uniq)}, runs equal to COMMITTED colours (<1e-9)={hit}, runs equal to fresh={sum(int(np.abs(D-base).max()<1e-9) for D in outs)}")
