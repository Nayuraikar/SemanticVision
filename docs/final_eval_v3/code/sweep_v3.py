"""EXPLORATORY-V3.1 / V3 (PREREG_V3_1 section 3): observer severity sweep and mismatched-observer matrix on the fresh A images (observer-independent source views).
B1 solved for severity s_solve, scored at the true severity s_true (all 5x5 pairs per kind); KUHN08, MO10, DALT_ER, C0 at the true severity.
usage: sweep_v3.py --tag T --workers N"""
import sys, json, pathlib, argparse, traceback, warnings, numpy as np
warnings.filterwarnings("ignore"); HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE))
import run_v3 as V
import cells, metrics2 as M, run_eval as RE, objects as eo
import methods.b1 as b1, baselines_v3 as B, sims_v3 as S
from observers2 import Obs
SEVS = (0.2, 0.4, 0.6, 0.8, 1.0)
def job(a):
    scene, kind, tag = a; f = V.OUT / f"{tag}__{scene}_{kind}.json"
    if f.exists(): return str(f), "cached"
    rows = []; prev_v = pairs = None
    for cam in cells.cams_of(scene):
        try:
            Ecell = cells.source_cell(scene, cam); view = M.View(Ecell); n = len(Ecell.names)
            for st in SEVS:
                obs3 = RE.tri(kind, st); base = dict(scene=scene, cam=cam, kind=kind, sev=st, s_true=st)
                outs = {"C0": (view.medA.copy(), view.A, 0.0)}
                for ss in SEVS:
                    D = b1.run(view, Obs("M1", kind, ss), V.PB1); outs[f"B1_solve{ss:g}"] = (D, M.recolour(view, np.where(np.isnan(D), view.medA, D)), 0.0)
                D = B.kuhn08(view.medA, view.vis, kind); outs["KUHN08"] = (D, M.recolour(view, D), 0.0)
                img, v, pairs = B.mo10(view.A, kind, prev_v if st != SEVS[0] else prev_v, V.SEED, pairs); outs["MO10"] = (eo.medians(img, Ecell.ids, n)[0], img, 0.0)
                r = B.dalt_er(view.A, kind, st)
                if r is not None: outs["DALT_ER"] = (eo.medians(r, Ecell.ids, n)[0], r, 0.0)
                for cond, (D, img, t) in outs.items():
                    try:
                        row = {**base, **RE.score(view, D, img, obs3, None, cond, t, False, t1mode=("de1" if cond in ("MO10", "DALT_ER") else "exact"))}; row.update(V.extra_scores(view, D, obs3)); rows.append(row)
                    except Exception as e: rows.append({**base, "cond": cond, "error": repr(e)[:200]})
            prev_v = v
        except Exception as e: rows.append(dict(scene=scene, cam=cam, kind=kind, cond="ALL", error=repr(e)[:200])); traceback.print_exc()
    f.write_text(json.dumps(rows, default=lambda o: None if (isinstance(o, float) and np.isnan(o)) else float(o) if isinstance(o, (np.floating, np.integer)) else str(o)))
    return str(f), f"ok {len(rows)} rows"
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--tag", required=True); ap.add_argument("--workers", type=int, default=3); a = ap.parse_args()
    jobs = [(s, k, a.tag) for s in ["g16", "g17", "g18", "g19", "g20", "g21"] for k in ("protan", "deutan", "tritan")]; print(len(jobs), "jobs", flush=True)
    from multiprocessing import Pool
    with Pool(a.workers) as p:
        for r in p.imap_unordered(job, jobs): print(r, flush=True)
