"""Orchestration after the improvement loop: VAL selection (M1+M2, J), shortlist <= 3, TEST scored ONCE, Track B component ablations (VAL), population, robustness, tasks, info, performance, then verdicts.
usage: final.py select | abl | test | extras | verdicts   (each step resumable; 'test' refuses to run twice: eval_v2/results/TEST_RUN_DONE)"""
import sys, json, pathlib, subprocess, time, warnings, numpy as np, pandas as pd
warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval_v2")); sys.path.insert(0, str(ROOT / "eval"))
import splits
from collect import collect
RES = ROOT / "eval_v2" / "results"; PY = str(ROOT / ".venv" / "bin" / "python")
DEVS = ",".join(splits.DEV); VALS = ",".join(splits.VAL); TESTS = ",".join(splits.TEST)
BMETH = ["B1", "B2", "B3", "B4", "B6", "B7"]
def run(args, log):
    print(" ".join(args), flush=True); r = subprocess.run([PY] + args, stdout=open(RES / log, "a"), stderr=subprocess.STDOUT, cwd=ROOT); return r.returncode
def tried(): return [m for m in BMETH if m in json.loads((RES / "best_params.json").read_text())] if (RES / "best_params.json").exists() else []
def select():
    ms = tried(); run(["eval_v2/run_eval.py", "--scenes", VALS, "--kinds", "deutan,protan", "--sevs", "0.5,0.7", "--conds", ",".join(["C0", "C3"] + ms), "--tag", "val_sel", "--workers", "3"], "val_sel.log")
    d = collect("val_sel"); d = d[d.n_pairs > 0]; g = d.groupby("cond").agg(J=("J_M1M2", "mean"), R_M1=("R_M1", "mean"), R_M2=("R_M2", "mean"), F=("F", "mean"), K=("kendall_sub", "mean"),
        viol=("viol_nat", "sum"), viol_cap=("viol_cap", "sum"), nan=("viol_nan", "sum"), t1=("tier1_changed", "sum"), n=("J_M1M2", "size"))
    g["feasible"] = (g.viol + g.viol_cap + g.nan + g.t1) == 0; g.to_csv(RES / "val_selection.csv")
    short = g.loc[[m for m in ms if m in g.index]]; short = short[short.feasible].sort_values("J", ascending=False).head(3).index.tolist(); json.dump(dict(shortlist=short, rule="top 3 by VAL J_M1M2 among feasible Track B methods", tried=ms), open(RES / "shortlist.json", "w"), indent=1); print(g.round(3)); print("shortlist", short)
def test():
    lock = RES / "TEST_RUN_DONE"
    assert not lock.exists(), "TEST already scored once (pre-reg): refusing to re-run"
    sh = json.loads((RES / "shortlist.json").read_text())["shortlist"]; conds = ["C0", "C1", "C2", "C3", "C4", "C5", "C6s0", "C6s1", "C6s2"] + sh + [f"X{i}" for i in range(1, 7)]
    lock.write_text(time.strftime("%Y-%m-%dT%H:%M:%S") + " test scoring started for " + ",".join(sh) + "\n")
    run(["eval_v2/run_eval.py", "--scenes", TESTS, "--kinds", "deutan,protan,tritan", "--sevs", "0.3,0.5,0.7,1.0", "--conds", ",".join(conds), "--tag", "test_final", "--heavy", "--workers", "3"], "test_final.log")
    run(["eval_v2/task_eval.py", "--scenes", TESTS, "--kinds", "deutan,protan,tritan", "--sevs", "0.5,0.7,1.0", "--conds", ",".join(["C0", "C2", "C3", "C4"] + sh), "--tag", "task_test", "--workers", "3"], "task_test.log")
    lock.write_text(lock.read_text() + time.strftime("%Y-%m-%dT%H:%M:%S") + " done\n")
def ablations_for(m, p):
    """component ablations of each Track B family (pre-reg T8): name -> params"""
    if m == "B1": return {"no_displacement_cost": dict(p, lam=0.0), "single_pass": dict(p, passes=1), "no_chroma_boost": dict(p, cboost=1.0), "coarse_grid": dict(p, nL=3, nH=3)}
    if m in ("B2", "B3"): return {"no_fidelity_term": dict(p, lam_f=1e-6), "no_clear_pair_term": dict(p, lam_r=0.0), "no_margin": dict(p, margin=0.0), "tight_box": dict(p, box=0.05)}
    if m == "B4": return {"no_fidelity_term": dict(p, lam_f=1e-6), "fewer_pairs": dict(p, typ_min=14.0), "tight_box": dict(p, box=0.05)}
    if m == "B6": return {"no_B1_init": dict(p, init=False), "no_refinement": dict(p, iters=0), "no_fidelity_term": dict(p, lam_f=1e-6), "no_clear_pair_term": dict(p, lam_r=0.0)}
    if m == "B7": return {"no_spatial_weights": dict(p, alpha=0.0, beta=0.0, touch_boost=False), "no_adjacency_weight": dict(p, alpha=0.0), "no_area_weight": dict(p, beta=0.0), "no_clear_pair_term": dict(p, lam_r=0.0)}
    return {}
def abl():
    import importlib, cells, metrics2 as M, run_eval as RE
    sh = json.loads((RES / "shortlist.json").read_text())["shortlist"]; m = sh[0]; prm = json.loads((RES / "best_params.json").read_text())[m]; mod = importlib.import_module(f"methods.{m.lower()}"); A = {"full": prm, **ablations_for(m, prm)}; rows = []
    for sc in splits.VAL:
        for cam in cells.cams_of(sc):
            try: v = M.View(cells.source_cell(sc, cam))
            except Exception: continue
            for kind, sev in splits.TUNE_OBS:
                obs3 = RE.tri(kind, sev)
                if not len(v.conf_pairs(obs3)[0]): continue
                for name, p in A.items():
                    D = mod.run(v, obs3[0], p); r = RE.score(v, D, M.recolour(v, D), obs3, None, name, 0.0, False); r.update(scene=sc, cam=cam, kind=kind, sev=sev); rows.append(r)
    pd.DataFrame(rows).to_csv(RES / "abl_val_rows.csv", index=False); d = pd.DataFrame(rows); print(d.groupby("cond").J_M1M2.mean().round(4))
if __name__ == "__main__":
    {"select": select, "test": test, "abl": abl}[sys.argv[1]]()
