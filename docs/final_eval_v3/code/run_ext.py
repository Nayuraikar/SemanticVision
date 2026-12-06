"""EXPLORATORY-EXTERNAL scoring of VirtualCity (PREREG_V3_3_EXT 4): the UNMODIFIED v3_2 run_v32.job, only with the capture root and the rows directory redirected. usage: run_ext.py --scenes vcity --tag ext [--workers N]"""
import sys, pathlib
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]
sys.path.insert(0, str(ROOT / "docs/final_eval_v3/v3_2/code")); sys.path.insert(0, str(HERE))
import run_v32 as R; import cells
EXT = ROOT / "docs/final_eval_v3/v3_3_ext"
cells.ROOTS.insert(0, EXT / "data" / "captures"); R.OUT = EXT / "data" / "rows"; R.OUT.mkdir(parents=True, exist_ok=True)
if __name__ == "__main__":
    import argparse
    from multiprocessing import Pool
    ap = argparse.ArgumentParser(); ap.add_argument("--scenes", required=True); ap.add_argument("--tag", required=True); ap.add_argument("--workers", type=int, default=3); a = ap.parse_args()
    jobs = [(s, k, float(v), a.tag) for s in a.scenes.split(",") for k in ("deutan", "protan", "tritan") for v in (0.4, 1.0)]
    with Pool(a.workers) as p:
        for r in p.imap_unordered(R.job, jobs): print(r, flush=True)
