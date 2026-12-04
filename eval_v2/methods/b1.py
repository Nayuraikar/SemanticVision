"""B1 maximin palette assignment: for each confusable group, assign each movable object a candidate colour (Oklab grid around the original: lightness x hue offsets x chroma factor,
repaired to the hard constraints) by greedy graph colouring: maximise the minimum simulated dE00 to already-placed neighbours minus a displacement cost; several passes."""
import numpy as np
from methods.common import *
SPACE = dict(nL=(3, 9), nH=(3, 9), cboost=(1.0, 1.6), lam=(0.0, 40.0), passes=(1, 4), cap=(12.0, 30.0), order=("area", "degree"))
def sample(rng): return dict(nL=int(rng.integers(3, 10)), nH=int(rng.integers(3, 10)), cboost=float(rng.uniform(1.0, 1.6)), lam=float(rng.uniform(0, 40)), passes=int(rng.integers(1, 5)), cap=float(rng.uniform(12, 30)), order=str(rng.choice(["area", "degree"])))
def candidates(P, k, p):
    ok0 = P.ok0[k]; L0, c0, h0 = [float(v) for v in C.lch(ok0)]; out = []
    for dl in np.linspace(-C.DL, C.DL, p["nL"]):
        for dh in (np.linspace(-C.HUE, C.HUE, p["nH"]) if c0 >= C.HUELESS else [0.0]):
            for cf in ((1.0, p["cboost"]) if c0 >= C.HUELESS else (1.0,)):
                ok = C.ok_from(L0 + dl, c0 * cf, h0 + dh); out.append(C.repair_one(ok, ok0, P.view.nat[k]))
    out.append(P.A[k]); return np.array(out)
def run(view, obs, p):
    P = Prob(view, obs); cur = P.A.copy(); comps = P.components()
    if not comps: return cur
    deg = np.bincount(P.P.ravel(), minlength=P.n)
    for comp in comps:
        order = sorted(comp, key=lambda k: -(P.area[k] if p["order"] == "area" else deg[k]))
        cand = {k: candidates(P, k, p) for k in comp}; simc = {k: obs(cand[k]) for k in comp}
        nbr = {k: [(int(q[0] if q[1] == k else q[1]), tt) for q, tt in zip(P.P, P.target) if k in q] for k in comp}
        for _ in range(p["passes"]):
            for k in order:
                sc = np.zeros(len(cand[k])); worst = np.full(len(cand[k]), 1e9)
                for j, tt in nbr[k]:
                    sj = obs(cur[j][None])[0]; d = de00(simc[k], np.repeat(sj[None], len(simc[k]), 0)); worst = np.minimum(worst, np.minimum(d, p["cap"]))
                worst[worst == 1e9] = 0
                cost = np.array([np.linalg.norm(oklab(c) - P.ok0[k]) for c in cand[k]])
                cur[k] = cand[k][int(np.argmax(worst - p["lam"] * cost))]
    return cur
