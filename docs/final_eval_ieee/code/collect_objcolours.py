"""Run the frozen quick3 collector (copy with one NaN-safe fix, see quick3_nanfix.py header) writing to final_eval_ieee/data/objcolours. B3 is collected by the unchanged collector but EXCLUDED from analysis (non-reproducible, see PROTOCOL)."""
import sys, pathlib, time
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]
sys.path.insert(0, str(HERE))
import quick3_nanfix as quick3
quick3.DATA = HERE.parent / "data" / "objcolours"
if __name__ == "__main__":
    from multiprocessing import Pool
    scenes = sys.argv[1].split(","); w = int(sys.argv[2]); t = time.time()
    jobs = [(s, k, 1.0) for s in scenes for k in quick3.KINDS]
    with Pool(w) as p:
        for r in p.imap_unordered(quick3.collect, jobs): print(r, round(time.time() - t), flush=True)
