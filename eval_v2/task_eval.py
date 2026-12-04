"""Score the model-observer tasks (tasks.py) for conditions on cells. Uses the frozen models + calibration from train_tasks.py. Simulators for the percept: M3 (primary) and M1 (supplementary).
usage: task_eval.py --scenes .. --kinds .. --sevs .. --conds .. --tag name [--workers N]"""
import sys, json, pickle, pathlib, argparse, warnings, numpy as np
warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
import cells, metrics2 as M, tasks as T, run_eval as RE, splits
from observers2 import Obs
OUT = ROOT / "eval_v2" / "results" / "rows"; TK = ROOT / "eval_v2" / "results" / "tasks"
_models = None; _scales = None
def models():
    global _models, _scales
    if _models is None: _models = pickle.load(open(TK / "models.pkl", "rb")); cal = json.load(open(TK / "calibration.json"))["calibration"]; _scales = {k: v["scale"] for k, v in cal.items()}
    return _models, _scales
def one(a):
    scene, cam, kind, sev, conds, tag = a; f = OUT / f"{tag}__{scene}_{kind}{sev:g}_cam{cam}.json"
    if f.exists(): return str(f), "cached"
    ms, sc = models(); rows = []; obs3 = RE.tri(kind, sev)
    for view, cond, medD, img, cues, t in RE.outputs(scene, cam, kind, sev, conds):
        P = view.conf_pairs(obs3)[0]
        if not len(P): continue
        P = P[~(view.tier1[P[:, 0]] & view.tier1[P[:, 1]])]; only = {(int(min(x, y)), int(max(x, y))) for x, y in P}
        if not only or not (set(T.sites(view, np.random.default_rng(7)).keys()) & only): continue
        for simname in ("M3", "M1"):
            rng = np.random.default_rng(20261203 + cam); sim = Obs(simname, kind, sev)(np.clip(img, 0, 1)); out = T.accuracy_curve(ms, view, sim, sc, rng, reps=4, only=only)
            for mn, r in out.items(): rows.append(dict(scene=scene, split=splits.SPLIT.get(scene, "other"), cam=cam, kind=kind, sev=float(sev), cond=cond, sim=simname, model=mn, auc=r["auc"], **{f"acc{i}": x for i, x in enumerate(r["acc"])}))
    f.write_text(json.dumps(rows, default=lambda o: None if (isinstance(o, float) and np.isnan(o)) else float(o) if isinstance(o, (np.floating, np.integer)) else str(o))); return str(f), "ok"
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--scenes", required=True); ap.add_argument("--kinds", default="deutan,protan"); ap.add_argument("--sevs", default="0.5,0.7"); ap.add_argument("--conds", default="C0,C2,C3,C4,C5")
    ap.add_argument("--tag", required=True); ap.add_argument("--workers", type=int, default=2); ap.add_argument("--cams", default=""); a = ap.parse_args(); jobs = []
    for s in a.scenes.split(","):
        cams = [int(c) for c in a.cams.split(",")] if a.cams else cells.cams_of(s)
        for k in a.kinds.split(","):
            for v in [float(x) for x in a.sevs.split(",")]: jobs += [(s, c, k, v, a.conds.split(","), a.tag) for c in cams]
    print(len(jobs), "jobs", flush=True)
    from multiprocessing import Pool
    with Pool(a.workers) as p:
        for r in p.imap_unordered(one, jobs): print(r, flush=True)
