"""Shared L-BFGS-B / CMA-ES machinery for B2, B3, B4, B6, B7. Decision vector per component: Oklab offsets of each movable object (bounded). Loss =
 sum_pairs w * (hinge(target - sim)/target)^2   [confusable pairs to target; non-confusable pairs 'never worse' via lam_r]  + lam_f * mean displacement^2."""
import numpy as np
from scipy.optimize import minimize
from methods.common import *
def build_loss(P, comp, p, weights=None, mode="hinge"):
    cs = set(comp); sel = [q for q in range(len(P.P)) if (P.P[q, 0] in cs or P.P[q, 1] in cs)]
    pi, pj = P.P[sel, 0], P.P[sel, 1]; tg = P.target[sel]; conf = P.conf[sel]; simA = P.simA[sel]; typ = P.typ[sel]
    w = (np.ones(len(sel)) if weights is None else weights[sel]) * np.where(conf, 1.0, p.get("lam_r", 0.5))
    floor = np.where(conf, tg, np.minimum(simA, tg))                    # clear pairs: do not get worse than before
    ti = np.minimum(typ, TARGET_MAX)
    idx = {k: n for n, k in enumerate(comp)}; ok0 = P.ok0[comp]
    def colours(x):
        ok = ok0 + x.reshape(-1, 3); lin = np.clip(oklab_to_lin(ok), 0, 1); return lin
    def loss(x):
        cur = P.A.copy(); cur[comp] = colours(x)
        sim = de00(P.obs(cur[pi]), P.obs(cur[pj]))
        if mode == "hinge": h = np.maximum(0, floor - sim) / np.maximum(tg, 1)
        else: h = (sim - np.where(conf | True, ti, ti)) / np.maximum(tg, 1)       # B4: stress between A-space and observer-space distances
        d = np.linalg.norm(x.reshape(-1, 3), axis=1)
        return float((w * h * h).sum() + p["lam_f"] * (d * d).mean())
    return loss, colours, ok0
def bounds(comp, p):
    b = []
    for k in comp: b += [(-C.DL, C.DL), (-p["box"], p["box"]), (-p["box"], p["box"])]
    return b
def solve_lbfgs(P, comp, p, x0=None, weights=None, mode="hinge"):
    loss, colours, ok0 = build_loss(P, comp, p, weights, mode); x0 = np.zeros(3 * len(comp)) if x0 is None else x0
    r = minimize(loss, x0, method="L-BFGS-B", bounds=bounds(comp, p), options=dict(maxiter=p["iters"], eps=2e-3)); return r.x, float(r.fun)
def solve_cma(P, comp, p, seed, weights=None):
    import cma
    loss, colours, ok0 = build_loss(P, comp, p, weights); lo = np.array([b[0] for b in bounds(comp, p)]); hi = np.array([b[1] for b in bounds(comp, p)])
    es = cma.CMAEvolutionStrategy(np.zeros(3 * len(comp)), p["sigma"], dict(bounds=[lo.tolist(), hi.tolist()], popsize=p["pop"], maxiter=p["iters"], seed=seed, verbose=-9))
    while not es.stop():
        X = es.ask(); es.tell(X, [loss(np.array(x)) for x in X])
    return np.array(es.result.xbest), float(es.result.fbest), es
def apply(P, comps, xs):
    ok_new = {}
    for comp, x in zip(comps, xs):
        for n, k in enumerate(comp): ok_new[k] = P.ok0[k] + x.reshape(-1, 3)[n]
    return P.finish(ok_new)
