"""Cell evaluation for Track A (frozen algorithms, extended coverage) and Track B (methods) with the Track B metric set. One row per cell x condition.
Cell = scene x camera x observer (kind, severity). Conditions: C0..C6 (+B*, baselines when registered). Scored under M1, M2, M3 (R_all = all three).
usage: run_eval.py --scenes a,b --kinds deutan,protan --sevs 0.5,0.7 --conds A,B1,... --tag name [--workers N] [--heavy]"""
import sys, json, time, pathlib, argparse, traceback, warnings, numpy as np
warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
import cells, metrics2 as M, splits
from observers2 import Obs, MODELS
import objects as eo, metrics as em, conditions as ec
from objects import medians
from evaluate import cue_set
OUT = ROOT / "eval_v2" / "results" / "rows"; OUT.mkdir(parents=True, exist_ok=True)
BEST = ROOT / "eval_v2" / "results" / "best_params.json"
def load_best(): return {**{f'X{i}': {} for i in range(1, 7)}, **(json.loads(BEST.read_text()) if BEST.exists() else {})}
def tri(kind, sev): return [Obs(m, kind, sev) for m in MODELS]

def score(view, medD, img, obs3, cues=None, cond="", t=0.0, heavy=False, base=None, t1mode='exact'):
    medD = np.where(np.isnan(medD), view.medA, medD)
    F = M.ssim_ab(view.A, img) if img is not None else 1.0
    r = M.cell_scores(view, medD, obs3, F=F, t1mode=t1mode); r.update(cond=cond, solve_s=t, n_vis=len(view.vis), F=F)
    P, typ, simA = view.conf_pairs(obs3)
    if len(P):
        mv = ~(view.tier1[P[:, 0]] & view.tier1[P[:, 1]]); P = P[mv]
        cued = np.array([(cues is not None) and (int(p[0]) in cues or int(p[1]) in cues) for p in P]) if cues is not None else np.zeros(len(P), bool)
        simD = np.stack([M.sim_pair_de(o, medD, P) for o in obs3]); rob = (simD >= M.T_MAIN).all(0)
        r["assisted_rate"] = float((rob | cued).mean()) if len(P) else np.nan; r["unresolved_rate"] = 1 - r["assisted_rate"]
        t1p = view.conf_pairs(obs3)[0]; t1p = t1p[view.tier1[t1p[:, 0]] & view.tier1[t1p[:, 1]]]; r["n_pairs_t1t1"] = len(t1p)
    if heavy and img is not None:
        f = em.fidelity(view.cell, img, medD); r.update({f"fid_{k}": v for k, v in f.items() if np.isscalar(v)})
        try: r.update(em.lamp_state_discrimination(view.cell, medD, em.cell_obs(view.cell, 'M2')))   # eval-side M2 = Brettel in cone space = this study's M3
        except Exception: pass
    return r

def outputs(scene, cam, kind, sev, conds, params=None):
    """generator: (view, cond, medD, img, cues, solve_s) for each condition that exists for this cell"""
    params = params or load_best()
    has_e = cam in cells.avail(scene, kind, sev, "enhanced"); has_s = cam in cells.avail(scene, kind, sev, "standard")
    Ecell = cells.load(scene, kind, sev, "enhanced", cam) if has_e else cells.source_cell(scene, cam)
    view = M.View(Ecell); A = view.A
    for cond in conds:
        t0 = time.time(); t = 0.0; cues = None; img = None
        if cond == "C0": medD = view.medA.copy(); img = A
        elif cond == "C1":
            P = view.conf_pairs(tri(kind, sev))[0]; cues = {int(k) for p in P for k in p}; medD = view.medA.copy(); img = A
        elif cond == "C2":
            if not has_s: continue
            S = cells.load(scene, kind, sev, "standard", cam); medD = S.medD; cues = cue_set(S, S.meta); img = S.D; t = (S.meta.get('reply') or {}).get('ms', np.nan) / 1000
        elif cond == "C3":
            if not has_e: continue
            medD = Ecell.medD; cues = cue_set(Ecell, Ecell.meta); img = Ecell.D; t = (Ecell.meta.get('reply') or {}).get('ms', np.nan) / 1000
        elif cond == "C4":
            img = ec.daltonise(Ecell.A, kind, sev); medD = medians(img, Ecell.ids, len(Ecell.names))[0]; t = time.time() - t0
        elif cond == "C5":
            pr = em.confusable_pairs(Ecell); medD = ec.c5_optimise(Ecell, pr); img = Ecell.recoloured(medD); t = time.time() - t0
        elif cond.startswith("C6"):
            medD = ec.c6_random(Ecell, int(cond.split("s")[-1])); img = Ecell.recoloured(medD)
        elif cond[0] in "BX":
            import importlib
            mod = importlib.import_module(f"methods.{cond.lower()}") if cond[0] == "B" else importlib.import_module(f"baselines.{cond.lower()}")
            p = params.get(cond)
            if p is None: continue
            medD = mod.run(view, Obs("M1", kind, sev), p); t = time.time() - t0; img = M.recolour(view, np.where(np.isnan(medD), view.medA, medD))
        else: continue
        yield view, cond, medD, img, cues, t

def eval_cell(scene, cam, kind, sev, conds, heavy=False, params=None):
    rows = []; base = dict(scene=scene, split=splits.SPLIT.get(scene, "other"), cam=cam, kind=kind, sev=float(sev)); obs3 = tri(kind, sev)
    try:
        for view, cond, medD, img, cues, t in outputs(scene, cam, kind, sev, conds, params):
            try: rows.append({**base, **score(view, medD, img, obs3, cues, cond, t, heavy, t1mode=('de1' if cond in ('C2', 'C3', 'C4') else 'exact'))})
            except Exception as e: rows.append({**base, "cond": cond, "error": repr(e)[:200]}); traceback.print_exc()
    except Exception as e: rows.append({**base, "cond": "ALL", "error": repr(e)[:200]}); traceback.print_exc()
    return rows

def _job(a):
    scene, cam, kind, sev, conds, heavy, tag = a
    f = OUT / f"{tag}__{scene}_{kind}{sev:g}_cam{cam}.json"
    if f.exists(): return str(f), "cached"
    rows = eval_cell(scene, cam, kind, sev, conds, heavy); f.write_text(json.dumps(rows, default=lambda o: None if (isinstance(o, float) and np.isnan(o)) else float(o) if isinstance(o, (np.floating, np.integer)) else str(o)))
    return str(f), "ok"

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--scenes", required=True); ap.add_argument("--kinds", default="deutan,protan"); ap.add_argument("--sevs", default="0.5,0.7")
    ap.add_argument("--conds", default="C0,C1,C2,C3,C4,C5"); ap.add_argument("--tag", required=True); ap.add_argument("--workers", type=int, default=3); ap.add_argument("--heavy", action="store_true"); ap.add_argument("--cams", default="")
    a = ap.parse_args(); jobs = []
    conds = a.conds.split(",")
    for s in a.scenes.split(","):
        cams = [int(c) for c in a.cams.split(",")] if a.cams else cells.cams_of(s)
        for k in a.kinds.split(","):
            for v in [float(x) for x in a.sevs.split(",")]:
                for c in cams: jobs.append((s, c, k, v, conds, a.heavy, a.tag))
    print(len(jobs), "jobs", flush=True)
    from multiprocessing import Pool
    with Pool(a.workers) as p:
        for r in p.imap_unordered(_job, jobs): print(r, flush=True)
