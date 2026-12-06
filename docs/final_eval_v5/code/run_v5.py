"""V5 scoring (scene x kind x sev). Gate: every capture used must have passed maskval validation (valcap_v5.gate) BEFORE scoring. Scoring = V4 run_v4.job UNMODIFIED (flipped-ids loader fliploader, eval_v2 RE.score).
usage: run_v5.py --scenes s01,.. --kinds protan,deutan --sevs 0.4,1.0 --tag conf5 [--workers N]"""
import sys, pathlib, argparse
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]; V4C = ROOT / "docs/final_eval_v4/code"
sys.path.insert(0, str(V4C)); sys.path.insert(0, str(HERE))
import run_v4 as R4   # installs fliploader (D27) at import
import valcap_v5 as vc
D5 = ROOT / "docs/final_eval_v5"
def job5(a):
    scene, kind, sev, tag, capdir, outdir, src = a
    try:
        for var in ("enhanced", "standard"): vc.gate(scene, kind, sev, var, capdir)
    except RuntimeError as e: return None, f"GATE FAIL {scene} {kind}{sev:g}: {str(e)[:300]}"   # listed, never scored
    return R4.job(a)
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--scenes", required=True); ap.add_argument("--kinds", default="protan,deutan"); ap.add_argument("--sevs", default="0.4,1.0"); ap.add_argument("--tag", required=True); ap.add_argument("--workers", type=int, default=2)
    ap.add_argument("--cap", default=str(D5 / "data/captures")); ap.add_argument("--out", default=str(D5 / "data/rows")); ap.add_argument("--src", default=str(D5 / "scenes/out")); a = ap.parse_args()
    jobs = [(s, k, float(v), a.tag, a.cap, a.out, a.src) for s in a.scenes.split(",") for k in a.kinds.split(",") for v in a.sevs.split(",")]; print(len(jobs), "jobs", flush=True)
    from multiprocessing import Pool
    with Pool(a.workers) as p:
        for r in p.imap_unordered(job5, jobs): print(r, flush=True)
