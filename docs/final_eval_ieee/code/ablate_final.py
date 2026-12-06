"""Ablation runner (frozen design: config/frozen_config.json). B1 variants use the REAL eval_v2 B1 implementation (ablated one component at a time) + an Enhanced-port grid (eval_v2/ablate.py grid subset).
Scoring identical to docs/final_eval_v3/v3_3/code/run_v33.py (RE.score + per-simulator pair metrics), D27 loader. usage: ablate_final.py --scenes g28,.. --workers N [--port]"""
import sys, json, time, pathlib, argparse, copy, traceback, warnings, numpy as np
warnings.filterwarnings("ignore")
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]
sys.path.insert(0, str(ROOT / "docs/final_eval_v4/code")); import fliploader; fliploader.install()
for p in ("docs/final_eval_v3/v3_3/code", "docs/final_eval_v3/v3_2/code", "docs/final_eval_v3/code", "eval_v2"): sys.path.insert(0, str(ROOT / p))
import run_v33 as R33
cells, M, RE, b1, Obs, X = R33.cells, R33.M, R33.RE, R33.b1, R33.Obs, R33.X
import constraints as C
from methods.common import Prob
from colours import oklab
OUT = HERE.parent / "data" / "ablation"; OUT.mkdir(parents=True, exist_ok=True)
PB1 = R33.PB1
def patch(dl=None, hue=None):
    d, h = (dl or 0.25), (hue or 90.0); C.DL, C.HUE = d, h; C.repair_one.__defaults__ = (h, d)
def unpatch(): patch(0.25, 90.0)
def run_random_select(view, obs, p, seed):
    """B1 with the argmax replaced by a uniformly random feasible candidate (same candidates, same order, same passes): 'no perceptual optimisation'."""
    rng = np.random.default_rng(seed); P = Prob(view, obs); cur = P.A.copy(); comps = P.components()
    for comp in comps:
        cand = {k: b1.candidates(P, k, p) for k in comp}
        for _ in range(p["passes"]):
            for k in comp: cur[k] = cand[k][int(rng.integers(len(cand[k])))]
    return cur
def b1_variants(view, kind, sev, M1):
    v_t1 = copy.copy(view); v_t1.tier1 = np.zeros_like(view.tier1)
    v_nat = copy.copy(view); v_nat.nat = np.full_like(view.nat, "free")
    v_sem = copy.copy(v_t1); v_sem.nat = np.full_like(view.nat, "free")
    seed = 20270603
    V = {"full": lambda: b1.run(view, M1, PB1), "lam0": lambda: b1.run(view, M1, dict(PB1, lam=0.0)),
         "no_tier1": lambda: b1.run(v_t1, M1, PB1), "no_nat": lambda: b1.run(v_nat, M1, PB1), "no_semantic": lambda: b1.run(v_sem, M1, PB1),
         "order_area": lambda: b1.run(view, M1, dict(PB1, order="area")), "random_select": lambda: run_random_select(view, M1, PB1, seed),
         "coarse_grid": lambda: b1.run(view, M1, dict(PB1, nL=3, nH=3)), "no_cboost": lambda: b1.run(view, M1, dict(PB1, cboost=1.0)), "single_pass": lambda: b1.run(view, M1, dict(PB1, passes=1)),
         "cap12": lambda: b1.run(view, M1, dict(PB1, cap=12.0)), "cap30": lambda: b1.run(view, M1, dict(PB1, cap=30.0)),
         "severity_misspecified_0.7": lambda: b1.run(view, Obs("M1", kind, 0.7), PB1), "wrong_observer": lambda: b1.run(view, Obs("M1", X.WRONG[kind], sev), PB1)}
    pat = {"DLx0.5": (0.125, None), "DLx2": (0.5, None), "HUE45": (None, 45.0), "HUE180": (None, 180.0)}
    return V, pat
def score(view, D, img, obs3, sobs, name, t, kind, sev):
    r = RE.score(view, D, img, obs3, None, name, t, False, t1mode="exact"); r.update(R33.pair_metrics(view, D, obs3, kind, sev, sobs)); r["de_orig_all"] = R33.de_orig_all(view, D); return r
def b1_job(a):
    scene, kind, sev = a; f = OUT / f"b1abl__{scene}_{kind}{sev:g}.json"
    if f.exists(): return str(f), "cached"
    rows = []; obs3 = RE.tri(kind, sev); sobs = {s: R33.simobs(s, kind, sev) for s in R33.sims_for(kind)}; M1 = Obs("M1", kind, sev)
    cams = [c for c in cells.cams_of(scene) if c in cells.avail(scene, kind, sev, "enhanced") and c in cells.avail(scene, kind, sev, "standard")]
    for cam in sorted(cams):
        base = dict(scene=scene, cam=cam, kind=kind, sev=float(sev), family="ablation_B1")
        try:
            E = cells.load(scene, kind, sev, "enhanced", cam); view = M.View(E)
            V, pat = b1_variants(view, kind, sev, M1)
            def go(name, fn, p=None):
                if p: patch(*p)
                t0 = time.time()
                try: D = fn()
                finally: unpatch()
                dt = time.time() - t0; D = np.where(np.isnan(D), view.medA, D); rows.append({**base, "cond": name, **score(view, D, M.recolour(view, D), obs3, sobs, name, dt, kind, sev)})
            for nm, fn in V.items(): go(nm, fn)
            for nm, p in pat.items(): go(nm, lambda: b1.run(view, M1, PB1), p)
            D0 = view.medA.copy(); rows.append({**base, "cond": "identity", **score(view, D0, M.recolour(view, D0), obs3, sobs, "identity", 0.0, kind, sev)})
        except Exception as e: rows.append({**base, "cond": "ALL", "error": repr(e)[:200]}); traceback.print_exc()
    f.write_text(json.dumps(rows, default=lambda o: None if (isinstance(o, float) and np.isnan(o)) else float(o) if isinstance(o, (np.floating, np.integer)) else str(o)))
    return str(f), f"ok {len(rows)} rows"
PORT_SUBSET = ["A0_port_full", "no_priority", "no_tier1_lock", "no_naturalness", "no_visible_filter", "limits_x0.25", "limits_x0.5", "limits_x2", "limits_x4", "lightcap_0.1", "lightcap_0.4",
               "threshold_6", "threshold_8", "threshold_16", "threshold_20", "strength_25", "strength_50", "strength_75", "fixed_severity_0.5"]
def port_job(a):
    import ablate as AB, ablate_port as enh, splits
    from observers import Obs as EObs
    scene, kind, sev = a; f = OUT / f"portabl__{scene}_{kind}{sev:g}.json"
    if f.exists(): return str(f), "cached"
    rows = []; obs3 = RE.tri(kind, sev); sobs = {s: R33.simobs(s, kind, sev) for s in R33.sims_for(kind)}; grid = AB.grid()
    cams = [c for c in cells.cams_of(scene) if c in cells.avail(scene, kind, sev, "enhanced") and c in cells.avail(scene, kind, sev, "standard")]
    for cam in sorted(cams):
        base = dict(scene=scene, cam=cam, kind=kind, sev=float(sev), family="ablation_port")
        try:
            E = cells.load(scene, kind, sev, "enhanced", cam); S = cells.load(scene, kind, sev, "standard", cam); view = M.View(E); v = view.vis
            H, W = E.ids.shape; ys, xs = np.indices(E.ids.shape)
            cent = np.array([[ys[E.eroded == k + 1].mean(), xs[E.eroded == k + 1].mean()] for k in v]); near = np.linalg.norm(cent[:, None] - cent[None], axis=2) < 0.5 * np.hypot(H, W)
            prio = np.where(E.tier1[v], 1.0, 0.3 + 0.7 * np.minimum(1.0, E.cnt[v] / max(0.05 * E.cnt[v].sum(), 1)))
            v2 = np.where(np.isnan(S.medD[v]), E.medA[v], S.medD[v]); cls = np.array([E.cls[k] for k in v]); names = np.array([E.names[k] for k in v])
            extra = []
            for oc in cells.avail(scene, kind, sev, "enhanced"):
                if oc == cam: continue
                O = cells.load(scene, kind, sev, "enhanced", oc)
                for k in O.vis:
                    if k not in set(v.tolist()) and k not in [e[0] for e in extra]: extra.append((k, O.medA[k], O.tier1[k], O.nat[k], O.cls[k], O.names[k]))
            for name in PORT_SUBSET:
                cfg = dict(grid[name]); strength = cfg.pop("_strength", 1.0); fsev = cfg.pop("_fixed_sev", None); eobs = EObs("M1", kind, fsev if fsev is not None else sev)
                nm, mA, vv2, t1, nat, cl, pr, nr = names, E.medA[v], v2, E.tier1[v], E.nat[v], cls, prio, near
                if name == "no_visible_filter" and extra:
                    nm = np.append(nm, [e[5] for e in extra]); mA = np.vstack([mA, [e[1] for e in extra]]); vv2 = np.vstack([vv2, [e[1] for e in extra]]); t1 = np.append(t1, [e[2] for e in extra]); nat = np.append(nat, [e[3] for e in extra])
                    cl = np.append(cl, [e[4] for e in extra]); pr = np.append(pr, [1.0 if e[2] else 0.3 for e in extra]); nr = None
                t0 = time.time(); fin, info = enh.enhance(nm, mA, vv2, t1, nat, cl, pr, eobs, kind, cfg, near=nr); dt = time.time() - t0
                medD = E.medA.copy(); medD[v] = E.medA[v] + strength * (fin[:len(v)] - E.medA[v])
                rows.append({**base, "cond": name, **score(view, medD, M.recolour(view, medD), obs3, sobs, name, dt, kind, sev)})
            for c in ("C2", "C3"):
                for r in RE.eval_cell(scene, cam, kind, sev, [c]): r.update(base); r.update(R33.pair_metrics(view, np.where(np.isnan(r.get("_D", view.medA)), view.medA, view.medA), obs3, kind, sev, sobs) if False else {}); rows.append({**base, "cond": c, **{k: r[k] for k in r if k not in base and k != "cond"}})
        except Exception as e: rows.append({**base, "cond": "ALL", "error": repr(e)[:200]}); traceback.print_exc()
    f.write_text(json.dumps(rows, default=lambda o: None if (isinstance(o, float) and np.isnan(o)) else float(o) if isinstance(o, (np.floating, np.integer)) else str(o)))
    return str(f), f"ok {len(rows)} rows"
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--scenes", required=True); ap.add_argument("--workers", type=int, default=6); ap.add_argument("--port", action="store_true"); a = ap.parse_args()
    from multiprocessing import Pool
    if a.port: jobs = [(s, k, 1.0) for s in a.scenes.split(",") for k in ("protan", "deutan")]; fn = port_job
    else: jobs = [(s, k, v) for s in a.scenes.split(",") for k in ("protan", "deutan", "tritan") for v in (0.4, 1.0)]; fn = b1_job
    t = time.time(); print(len(jobs), "jobs", flush=True)
    with Pool(a.workers) as p:
        for r in p.imap_unordered(fn, jobs): print(r, round(time.time() - t), flush=True)
