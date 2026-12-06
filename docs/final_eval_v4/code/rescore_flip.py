"""EXPLORATORY-RESCORED (D27): rescore v3_2 / v3_3 captures with the flipped-ids loader, using the UNMODIFIED run_v32 / run_v33 scoring. Rows go to docs/final_eval_v4/data/rescored/<v32|v33>/rows.
usage: rescore_flip.py v32|v33 [--workers N] [--scenes ..]"""
import sys, pathlib
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE)); import fliploader; fliploader.install()
V3 = HERE.parents[1] / "final_eval_v3"; sys.path.insert(0, str(V3 / "v3_2" / "code")); sys.path.insert(0, str(V3 / "code")); sys.path.insert(0, str(V3 / "v3_3" / "code"))
WHICH = sys.argv[1]
import run_v32 as R32, run_v33 as R33
if WHICH == "v3": import run_v3 as R3
R = {"v32": R32, "v33": R33}.get(WHICH) or R3
OUTD = HERE.parent / "data" / "rescored" / WHICH / "rows"; OUTD.mkdir(parents=True, exist_ok=True); R.OUT = OUTD
if __name__ == "__main__":
    import argparse; ap = argparse.ArgumentParser(); ap.add_argument("which"); ap.add_argument("--workers", type=int, default=4); ap.add_argument("--scenes", default=None); a = ap.parse_args()
    scenes = (a.scenes or {"v32": "g22,g23,g24,g25,g26,g27", "v33": "g28,g29,g30,g31,g32,g33", "v3": "g16,g17,g18,g19,g20,g21"}[WHICH]).split(","); tag = {"v32": "conf32", "v33": "conf33", "v3": "conf"}[WHICH]
    sevs = ("0.4", "0.7", "1.0") if WHICH == "v33" else ("0.4", "1.0")
    jobs = [(s, k, float(v), tag) for s in scenes for k in ("deutan", "protan", "tritan") for v in sevs]
    if WHICH == "v3": jobs = [(s, k, float(v), tag, False, False) for s, k, v, tag in jobs]   # run_v3.job(scene, kind, sev, tag, extra, sweep); print(len(jobs), "jobs", flush=True)
    from multiprocessing import Pool
    with Pool(a.workers) as p:
        for r in p.imap_unordered(R.job, jobs): print(r, flush=True)
