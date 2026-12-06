"""A1 follow-up: in the one materially different fixture, show the exact-tie step and that taking the other tied candidate reproduces the COMMITTED colours."""
import sys, json, pathlib, numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[3]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
import b1_parity as bp, methods.b1 as b1
from methods.common import *
f = "alt_g02_protan0.7.json"; c = json.loads((ROOT / "viewer/src/live/fixtures/b1" / f).read_text()); objs = c["objects"]
view = bp.View(objs, [tuple(p) for p in c["pairs"]]); obs = bp.Obs("M1", c["kind"], c["severity"]); p = c["params"]
def run(flip):
    P = Prob(view, obs); cur = P.A.copy(); ties = []; step = 0
    deg = np.bincount(P.P.ravel(), minlength=P.n)
    for comp in P.components():
        order = sorted(comp, key=lambda k: -(P.area[k] if p["order"] == "area" else deg[k]))
        cand = {k: b1.candidates(P, k, p) for k in comp}; simc = {k: obs(cand[k]) for k in comp}
        nbr = {k: [(int(q[0] if q[1] == k else q[1]), tt) for q, tt in zip(P.P, P.target) if k in q] for k in comp}
        for _ in range(p["passes"]):
            for k in order:
                worst = np.full(len(cand[k]), 1e9)
                for j, tt in nbr[k]:
                    sj = obs(cur[j][None])[0]; d = de00(simc[k], np.repeat(sj[None], len(simc[k]), 0)); worst = np.minimum(worst, np.minimum(d, p["cap"]))
                worst[worst == 1e9] = 0
                cost = np.array([np.linalg.norm(oklab(cc) - P.ok0[k]) for cc in cand[k]]); sc = worst - p["lam"] * cost
                top = np.argsort(-sc)[:2]; gap = float(sc[top[0]] - sc[top[1]])
                if gap < 1e-9: ties.append((step, int(k), int(top[0]), int(top[1]), gap, float(sc[top[0]]), float(sc[top[1]])))
                pick = int(top[1]) if (flip is not None and step == flip and gap < 1e-9) else int(top[0]); cur[k] = cand[k][pick]; step += 1
    return cur, ties
D, ties = run(None); com = np.array(c["expected"]["colours"])
print("fresh vs committed max diff", np.abs(D - com).max(), "n tie steps (gap<1e-9):", len(ties))
for t in ties: print("tie step %d obj %d argmax=%d runner-up=%d gap=%.3e scores=%.17g %.17g" % t)
for t in ties:
    D2, _ = run(t[0]); print("flip at step", t[0], "-> diff vs committed", np.abs(D2 - com).max())
