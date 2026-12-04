"""Improvement loop: random-search tuning of one method family on DEV scenes, M1 only, deutan/protan 0.5 and 0.7, two cameras per scene (cost; logged). Max 20 trials, seeded
(20261203 + round). Every trial appended to eval_v2/results/trial_log.csv, including failures. Objective during tuning: J = composite(R_M1, SSIM at 1/4 resolution, Kendall on the
confusable subset, N, T) with the same weights as the final J (pre-reg section 4). Hard-constraint violations in any cell => trial flagged infeasible (J penalised to -1).
usage: tune.py B1 round [--trials 20]"""
import sys, json, time, pathlib, importlib, argparse, warnings, csv, numpy as np
warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
import cells, metrics2 as M, splits
from observers2 import Obs
RES = ROOT / "eval_v2" / "results"; LOG = RES / "trial_log.csv"; BEST = RES / "best_params.json"
def tune_views(scenes=None, cams=splits.TUNE_CAMS, stride=4):
    out = []
    for sc in scenes or splits.DEV:
        for cam in cams:
            try: c = cells.source_cell(sc, cam)
            except FileNotFoundError: continue
            v = M.View(c); v.As = v.A[::stride, ::stride].copy(); v.idss = v.ids[::stride, ::stride].copy(); v.A = None; v.ids = None; v.cell = None; out.append(v)
    return out
def small_ssim(v, D):
    return M.ssim_ab(v.As, M.recolour(v, D, shape=(v.As, v.idss)))
def score_trial(mod, params, views, tune_obs=splits.TUNE_OBS):
    Js, Rs, Fs, Ks, viol, ts = [], [], [], [], 0, []
    for v in views:
        for kind, sev in tune_obs:
            obs3 = [Obs(m, kind, sev) for m in M.MODELS]
            if len(v.conf_pairs(obs3)[0]) == 0: continue
            t = time.time(); D = mod.run(v, obs3[0], params); ts.append(time.time() - t)
            F = small_ssim(v, D); s = M.cell_scores(v, D, obs3, F=F)
            if "R_M1" not in s: continue
            viol += s["viol_nat"] + s["viol_cap"] + s["viol_nan"] + s["tier1_changed"]
            Rs.append(s["R_M1"]); Fs.append(F); Ks.append(max(0, s.get("kendall_sub", 0) or 0)); Js.append(M.composite(s["R_M1"], F, s.get("kendall_sub", 0) or 0, 1 - s["nat_rate"], 1 - s["tier1_share"]))
    return dict(J=float(np.mean(Js)) if Js else np.nan, R=float(np.mean(Rs)) if Rs else np.nan, F=float(np.mean(Fs)), K=float(np.mean(Ks)), viol=int(viol), n_cells=len(Js), t_mean=float(np.mean(ts)) if ts else np.nan)
def log(row):
    new = not LOG.exists()
    with open(LOG, "a", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["round", "method", "trial", "seed", "params", "J_dev", "R_M1", "F", "K", "violations", "n_cells", "t_mean_s", "status", "feasible", "time"]); 
        if new: w.writeheader()
        w.writerow(row)
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("method"); ap.add_argument("round", type=int); ap.add_argument("--trials", type=int, default=20); a = ap.parse_args()
    assert a.trials <= 20
    name = a.method.upper(); mod = importlib.import_module(f"methods.{name.lower()}"); seed = 20261203 + a.round; rng = np.random.default_rng(seed)
    views = tune_views(); print(len(views), "views", flush=True); best = None
    for tr in range(a.trials):
        p = mod.sample(rng); st = "ok"
        try: r = score_trial(mod, p, views)
        except Exception as e: r = dict(J=np.nan, R=np.nan, F=np.nan, K=np.nan, viol=-1, n_cells=0, t_mean=np.nan); st = "error " + repr(e)[:120]
        feas = r["viol"] == 0 and not np.isnan(r["J"])
        log(dict(round=a.round, method=name, trial=tr, seed=seed, params=json.dumps(p), J_dev=r["J"], R_M1=r["R"], F=r["F"], K=r["K"], violations=r["viol"], n_cells=r["n_cells"], t_mean_s=r["t_mean"], status=st, feasible=feas, time=time.strftime("%H:%M:%S")))
        print(name, tr, {k: round(v, 3) if isinstance(v, float) else v for k, v in r.items()}, st, flush=True)
        if feas and (best is None or r["J"] > best[0]): best = (r["J"], p)
    allb = json.loads(BEST.read_text()) if BEST.exists() else {}
    if best: allb[name] = best[1]; BEST.write_text(json.dumps(allb, indent=1))
    print("best", best)
