"""Train + calibrate the three model observers on DEV scenes only (C0 and C6 random-recolour images; never a method output). Train cams {0,120,240}, calibration cams {60,180,300}.
Output eval_v2/results/tasks/{models.pkl, calibration.json}. Calibrated BEFORE any corrected condition is scored (pre-reg section 6)."""
import sys, pathlib, json, pickle, warnings, numpy as np
warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
import cells, metrics2 as M, tasks as T, splits
from observers2 import Obs
import conditions as ec
OUT = ROOT / "eval_v2" / "results" / "tasks"; OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(20261203)
def views(cams):
    for sc in splits.DEV:
        for cam in cams:
            try: yield sc, cam, M.View(cells.source_cell(sc, cam))
            except FileNotFoundError: continue
def pair_ids(view, obs3, movable_conf=True):
    P = view.conf_pairs(obs3)[0]; P = P[~(view.tier1[P[:, 0]] & view.tier1[P[:, 1]])] if len(P) else P
    return {(int(min(a, b)), int(max(a, b))) for a, b in P}
train_rows = []
for sc, cam, v in views((0, 120, 240)):
    for kind, sev in splits.TUNE_OBS:
        o3 = M3 = Obs("M3", kind, sev)
        for cond in ("C0", "C6s0", "C6s1", "C6s2"):
            if cond == "C0": img = v.A
            else: img = M.recolour(v, ec.c6_random(v.cell, int(cond[-1])))
            sim = M3(img)
            for _ in range(1):
                lv = int(rng.integers(0, T.LEVELS)); scale = float(rng.uniform(0.5, 3.0)); train_rows += T.draw(v, sim, lv, scale, rng, reps=1)
    print(sc, cam, len(train_rows), flush=True)
print("train rows", len(train_rows)); models = T.train_all(train_rows)
cal = {}
cal_views = list(views((60, 180, 300)))
for name, m in models.items():
    best = None
    for scale in (0.3, 0.5, 0.75, 1.0, 1.5, 2.0, 3.0, 4.0):
        accs = []
        for sc, cam, v in cal_views:
            for kind, sev in splits.TUNE_OBS:
                obs3 = [Obs(x, kind, sev) for x in M.MODELS]; only = pair_ids(v, obs3)
                if not only: continue
                sim = Obs("M3", kind, sev)(v.A); rows = T.draw(v, sim, 2, scale, rng, reps=3, only=only); a = T.afc_accuracy(m, rows)
                if not np.isnan(a): accs.append(a)
        mid = float(np.mean(accs)) if accs else np.nan
        print(name, scale, round(mid, 3), len(accs), flush=True)
        if not np.isnan(mid) and 0.55 <= mid <= 0.85 and (best is None or abs(mid - 0.70) < abs(best[1] - 0.70)): best = (scale, mid)
    cal[name] = dict(scale=best[0] if best else None, mid_acc_C0=best[1] if best else None, ok=best is not None)
json.dump(dict(calibration=cal, train_rows=len(train_rows), levels=T.SCHED), open(OUT / "calibration.json", "w"), indent=1); pickle.dump(models, open(OUT / "models.pkl", "wb")); print(cal)
