"""EXPLORATORY-V3.1 supplementary Track S run (PREREG_V3_1 sections 2, 3): distance-metric swap inside B1, simulation-model swap inside B1, random search, repository L-BFGS methods B3/B6,
wrong-observer controls, MO10 sense continuity on/off, extra metrics (de_orig_moved, runtime). Same 216 cells as the conf run. usage: run_v3x.py --tag T --workers N"""
import sys, json, time, pathlib, argparse, traceback, contextlib, warnings, importlib, numpy as np
warnings.filterwarnings("ignore")
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE))
import run_v3 as V   # sets cells.ROOTS, patches severity naming
import cells, metrics2 as M, run_eval as RE, objects as eo, constraints as C
import methods.b1 as b1, methods.common as com, sims_v3 as S, baselines_v3 as B
from observers2 import Obs
from colours import de00, lab, de_cam
OUT = V.OUT; PB1 = V.PB1; SEED = V.SEED
def de76(a, b): return np.linalg.norm(lab(a) - lab(b), axis=-1)
@contextlib.contextmanager
def distance(fn):
    old = (com.de00, b1.de00); com.de00 = fn; b1.de00 = fn
    try: yield
    finally: com.de00, b1.de00 = old
def random_search(view, obs, p, seed, n_draws=200):
    """budget-matched random search over B1's own candidate sets: random assignments per confusable component, best by B1's per-object objective summed"""
    P = com.Prob(view, obs); cur = P.A.copy(); rng = np.random.default_rng(seed)
    for comp in P.components():
        cand = {k: b1.candidates(P, k, p) for k in comp}; simc = {k: obs(cand[k]) for k in comp}; best = (-1e18, None)
        nbr = {k: [int(q[0] if q[1] == k else q[1]) for q in P.P if k in q] for k in comp}
        cost = {k: np.array([np.linalg.norm(com.oklab(c) - P.ok0[k]) for c in cand[k]]) for k in comp}
        for _ in range(n_draws):
            pick = {k: int(rng.integers(len(cand[k]))) for k in comp}; sc = 0.0
            for k in comp:
                sk = simc[k][pick[k]]; w = min([min(float(de00(sk[None], obs(cur[j][None] if j not in comp else cand[j][pick[j]][None]))[0]), p["cap"]) for j in nbr[k]] or [0.0]); sc += w - p["lam"] * cost[k][pick[k]]
            if sc > best[0]: best = (sc, pick)
        for k in comp: cur[k] = cand[k][best[1][k]]
    return cur
def de_orig(view, D):
    m = [k for k in view.vis if np.abs(np.nan_to_num(D[k]) - view.medA[k]).max() > 1e-4]
    if not m: return dict(de_orig_n_moved=0)
    d = de00(view.medA[m], np.nan_to_num(D[m])); return dict(de_orig_n_moved=len(m), de_orig_moved=float(d.mean()), de_orig_p95=float(np.percentile(d, 95)))
def msep(view, D, obs3):
    """mean simulated separation of the confusable movable pairs under each distance (dE00, CAM16-UCS, dE76), averaged over M2, M3 and S_BRE (simulators B1 does not use internally in the default arm)"""
    P, typ, simA = view.conf_pairs(obs3)
    if len(P): P = P[~(view.tier1[P[:, 0]] & view.tier1[P[:, 1]])]
    if not len(P): return {}
    X = np.where(np.isnan(D), view.medA, D); k, s = obs3[0].kind, obs3[0].sev; sims = [obs3[1], obs3[2], S.SimObs("S_BRE", k, s)]; out = {}
    for name, fn in (("de00", de00), ("cam16", de_cam), ("de76", de76)):
        out[f"msep_{name}"] = float(np.mean([fn(o(X[P[:, 0]]), o(X[P[:, 1]])).mean() for o in sims]))
    return out
WRONG = {"protan": "deutan", "deutan": "protan", "tritan": "deutan"}
def job(a):
    scene, kind, sev, tag = a; f = OUT / f"{tag}__{scene}_{kind}{sev:g}.json"
    if f.exists(): return str(f), "cached"
    rows = []; obs3 = RE.tri(kind, sev); params = RE.load_best(); cams = [c for c in cells.cams_of(scene) if c in cells.avail(scene, kind, sev, "enhanced") and c in cells.avail(scene, kind, sev, "standard")]
    prev_v, pairs, pairs2 = None, None, None
    for cam in sorted(cams):
        base = dict(scene=scene, cam=cam, kind=kind, sev=float(sev), split="v3_fresh")
        try:
            Ecell = cells.load(scene, kind, sev, "enhanced", cam); view = M.View(Ecell); n = len(Ecell.names); outs = {}
            def tm(name, fn): t0 = time.time(); D = fn(); outs[name] = (D, M.recolour(view, np.where(np.isnan(D), view.medA, D)), time.time() - t0)
            M1 = Obs("M1", kind, sev)
            tm("B1", lambda: b1.run(view, M1, PB1))
            with distance(de_cam): tm("B1_dist_cam16", lambda: b1.run(view, M1, PB1))
            with distance(de76): tm("B1_dist_de76", lambda: b1.run(view, M1, PB1))
            for m in ("S_VIE", "S_BRE", "S_MAC"):
                if m == "S_VIE" and kind == "tritan": continue
                tm(f"B1_sim_{m}", lambda m=m: b1.run(view, S.SimObs(m, kind, sev), PB1))
            tm("RS", lambda: random_search(view, M1, PB1, SEED))
            for nm in ("B3", "B6"):
                mod = importlib.import_module(f"methods.{nm.lower()}"); tm(nm, lambda mod=mod, nm=nm: mod.run(view, M1, params[nm]))
            tm("B1_wrong_observer", lambda: b1.run(view, Obs("M1", WRONG[kind], sev), PB1))
            rng = np.random.default_rng(SEED + cam); tm("HUEROT", lambda: params and importlib.import_module("baselines.x1").run(view, M1, {}))
            t0 = time.time(); img, v_c, pairs = B.mo10(view.A, kind, prev_v, SEED, pairs); D = eo.medians(img, Ecell.ids, n)[0]; outs["MO10"] = (D, img, time.time() - t0); flips = int(prev_v is not None and np.dot(v_c, prev_v) < 0); prev_v = v_c
            img2, v2, pairs2 = B.mo10(view.A, kind, None, SEED, pairs2); outs["MO10_nocont"] = (eo.medians(img2, Ecell.ids, n)[0], img2, 0.0)
            for cond, (D, img, t) in outs.items():
                try:
                    row = {**base, **RE.score(view, D, img, obs3, None, cond, t, False, t1mode=("de1" if cond.startswith("MO10") else "exact"))}; row.update(V.extra_scores(view, D, obs3)); row.update(de_orig(view, D)); row.update(msep(view, D, obs3))
                    if cond.startswith("MO10"): row["medD_by_name"] = {Ecell.names[k]: [float(x) for x in D[k]] for k in view.vis if not np.isnan(D[k]).any()}; row["v_a"], row["v_b"] = (float(v_c[0]), float(v_c[1])) if cond == "MO10" else (float(v2[0]), float(v2[1]))
                    rows.append(row)
                except Exception as e: rows.append({**base, "cond": cond, "error": repr(e)[:200]}); traceback.print_exc()
        except Exception as e: rows.append({**base, "cond": "ALL", "error": repr(e)[:200]}); traceback.print_exc()
    f.write_text(json.dumps(rows, default=lambda o: None if (isinstance(o, float) and np.isnan(o)) else float(o) if isinstance(o, (np.floating, np.integer)) else str(o)))
    return str(f), f"ok {len(rows)} rows, {len(cams)} cams"
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--scenes", default="g16,g17,g18,g19,g20,g21"); ap.add_argument("--kinds", default="deutan,protan,tritan"); ap.add_argument("--sevs", default="0.4,1.0"); ap.add_argument("--tag", required=True); ap.add_argument("--workers", type=int, default=3); a = ap.parse_args()
    jobs = [(s, k, float(v), a.tag) for s in a.scenes.split(",") for k in a.kinds.split(",") for v in a.sevs.split(",")]; print(len(jobs), "jobs", flush=True)
    from multiprocessing import Pool
    with Pool(a.workers) as p:
        for r in p.imap_unordered(job, jobs): print(r, flush=True)
