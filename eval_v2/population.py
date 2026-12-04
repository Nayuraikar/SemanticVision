"""T5 population evaluation: 200 synthetic observers (eval/observers.population, seed 20261203: type uniform, severity U(0.2,1), cone-peak shift U(-5,5) nm). The correction/method runs at the nearest
GRID observer (severity in {0.3,0.5,0.7,1.0}); it is scored under the TRUE observer (M1 and M2 at true severity, M3 with the true shift). Conditions that need an app capture (C2, C3) are used where the
grid capture exists. Confusable pairs are recomputed under the true observer. 'Anomalous' subset = |shift| > 2.5 nm.
usage: population.py --scenes .. --conds C0,C3,B2 --tag pop [--cams 0,180] [--workers N]"""
import sys, json, pathlib, argparse, warnings, numpy as np
warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
import cells, metrics2 as M, splits, run_eval as RE
from observers2 import Obs
from observers import population
OUT = ROOT / "eval_v2" / "results" / "rows"
POP = population(200, splits.POP_SEED)
def one(a):
    scene, cam, conds, tag = a; f = OUT / f"{tag}__{scene}_cam{cam}.json"
    if f.exists(): return str(f), "cached"
    rows = []
    for kind in ("deutan", "protan", "tritan"):
        for g in (0.3, 0.5, 0.7, 1.0):
            members = [o for o in POP if o["kind"] == kind and o["grid"] == g]
            if not members: continue
            try:
                outs = list(RE.outputs(scene, cam, kind, g, conds))
            except Exception as e: continue
            for view, cond, medD, img, cues, t in outs:
                medD = np.where(np.isnan(medD), view.medA, medD)
                for o in members:
                    obs3 = [Obs("M1", kind, o["severity"]), Obs("M2", kind, o["severity"]), Obs("M3", kind, o["severity"], o["shift_nm"])]
                    P = view.conf_pairs(obs3)
                    s = M.separability(view, medD, obs3, P)
                    if s.get("n_pairs", 0) == 0: continue
                    rows.append(dict(scene=scene, split=splits.SPLIT.get(scene, "other"), cam=cam, obs=o["id"], kind=kind, sev=o["severity"], shift=o["shift_nm"], grid=g, cond=cond,
                                     **{k: s[k] for k in ("n_pairs", "R_M1", "R_M2", "R_M3", "R_all", "gain_M1", "gain_M2", "gain_M3")}))
    f.write_text(json.dumps(rows, default=lambda o: None if (isinstance(o, float) and np.isnan(o)) else float(o) if isinstance(o, (np.floating, np.integer)) else str(o))); return str(f), "ok"
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--scenes", required=True); ap.add_argument("--conds", default="C0,C2,C3,C4"); ap.add_argument("--tag", default="pop"); ap.add_argument("--cams", default=""); ap.add_argument("--workers", type=int, default=2); a = ap.parse_args(); jobs = []
    for s in a.scenes.split(","):
        cams = [int(c) for c in a.cams.split(",")] if a.cams else cells.cams_of(s); jobs += [(s, c, a.conds.split(","), a.tag) for c in cams]
    print(len(jobs), "jobs", flush=True)
    from multiprocessing import Pool
    with Pool(a.workers) as p:
        for r in p.imap_unordered(one, jobs): print(r, flush=True)
