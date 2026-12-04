"""T10 / Phase 1g performance: solve time of each method per cell, scaling with the number of visible objects, peak memory. Run ALONE on AC power with nothing else running; records hardware and load.
These are Python offline eval-side implementations, not the app's TypeScript solver. usage: perf.py --scenes ... --conds B2,B6,X3 --tag perf"""
import sys, json, time, pathlib, argparse, subprocess, resource, warnings, numpy as np, pandas as pd
warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
import cells, metrics2 as M, run_eval as RE, splits
from observers2 import Obs
import importlib
def sh(c): return subprocess.run(c, shell=True, capture_output=True, text=True).stdout.strip()
def main(scenes, conds, tag, reps=3):
    env = dict(cpu=sh("sysctl -n machdep.cpu.brand_string"), mem_gb=int(sh("sysctl -n hw.memsize")) / 2**30, power=sh("pmset -g batt | head -1"), load_before=sh("uptime"), procs=sh("ps -Ao pcpu,comm | sort -nr | head -5"),
               python=sys.version.split()[0], date=time.strftime("%Y-%m-%dT%H:%M:%S"))
    rows = []; params = RE.load_best()
    for sc in scenes:
        for cam in cells.cams_of(sc)[:3]:
            try: v = M.View(cells.source_cell(sc, cam))
            except Exception: continue
            for kind, sev in (("deutan", 0.7), ("protan", 0.5)):
                obs = Obs("M1", kind, sev)
                for c in conds:
                    mod = importlib.import_module(f"methods.{c.lower()}") if c[0] == "B" else importlib.import_module(f"baselines.{c.lower()}"); p = params.get(c, {})
                    ts = []
                    for _ in range(reps): t = time.perf_counter(); mod.run(v, obs, p); ts.append(time.perf_counter() - t)
                    rows.append(dict(scene=sc, cam=cam, kind=kind, sev=sev, cond=c, n_vis=len(v.vis), n_pairs=len(v.pairs), t_med=float(np.median(ts)), t_max=float(max(ts))))
    env["load_after"] = sh("uptime"); env["maxrss_mb"] = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 2**20
    df = pd.DataFrame(rows); df.to_csv(ROOT / "eval_v2" / "results" / f"{tag}_rows.csv", index=False); json.dump(env, open(ROOT / "eval_v2" / "results" / f"{tag}_env.json", "w"), indent=1)
    s = df.groupby("cond").t_med.agg(["mean", "median", lambda x: np.percentile(x, 95), "max"]); s.columns = ["mean_s", "median_s", "p95_s", "max_s"]; s.to_csv(ROOT / "eval_v2" / "results" / f"{tag}_summary.csv"); print(s.round(3)); print(env)
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--scenes", required=True); ap.add_argument("--conds", required=True); ap.add_argument("--tag", default="perf"); a = ap.parse_args(); main(a.scenes.split(","), a.conds.split(","), a.tag)
