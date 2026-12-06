"""V4 runner (PREREG_V4): per cell methods identity, random x10, hue_rot, Kuhn08, M&O10, err_shift, Standard, Enhanced, B1, B3, B6, B1 wrong-observer; held-out per-simulator pair metrics;
computational task observers (tasks_v4: simulated observer, NOT human). Scoring = eval_v2 RE.score UNMODIFIED. usage: run_v4.py --scenes s01,.. --tag T [--kinds ..] [--sevs ..] [--workers N] [--cap DIR] [--out DIR]"""
import sys, json, time, pathlib, argparse, traceback, importlib, numpy as np
HERE = pathlib.Path(__file__).resolve().parent; V3 = HERE.parents[1] / "final_eval_v3"
sys.path.insert(0, str(HERE)); import fliploader; fliploader.install()   # D27: ids are flipped vs A in the capture format; fixed here, V4-side only
sys.path.insert(0, str(V3 / "v3_2" / "code")); sys.path.insert(0, str(V3 / "code")); sys.path.insert(0, str(V3 / "v3_3" / "code"))
import run_v3x as X
V = X.V; import cells, metrics2 as M, run_eval as RE, objects as eo
import methods.b1 as b1, sims_v3 as S, baselines_v3 as B
from observers2 import Obs
from colours import de00
import tasks_v4 as T
import run_v33 as R33
ROOT = HERE.parents[2]; V4 = ROOT / "docs" / "final_eval_v4"
PB1, SEED = V.PB1, V.SEED; RAND = [f"C6s{31001 + i}" for i in range(3)]   # V4 scope: 3 random seeds
HOSIMS = {"PD": ["S_BRE", "S_VIE"], "TRI": ["S_BRE", "M2"]}
CLIP_SCENES = set(); CLIP_CONDS = set()   # V4 scope: no pretrained models (Task B-CLIP NOT DONE)
def job(a):
    scene, kind, sev, tag, capdir, outdir, src = a; AUTH = json.load(open(pathlib.Path(src) / scene / "labels.json")); outdir = pathlib.Path(outdir); outdir.mkdir(parents=True, exist_ok=True); f = outdir / f"{tag}__{scene}_{kind}{sev:g}.json"
    if f.exists(): return str(f), "cached"
    cells.ROOTS.insert(0, pathlib.Path(capdir)); rows = []; obs3 = RE.tri(kind, sev); params = RE.load_best(); params["X6"] = {"seed": SEED}; sobs = {s: R33.simobs(s, kind, sev) for s in R33.sims_for(kind)}
    ho = {s: R33.simobs(s, kind, sev) for s in HOSIMS["TRI" if kind == "tritan" else "PD"]}
    cams = [c for c in cells.cams_of(scene) if c in cells.avail(scene, kind, sev, "enhanced") and c in cells.avail(scene, kind, sev, "standard")]; prev_v, pairs = None, None; M1 = Obs("M1", kind, sev)
    for cam in sorted(cams):
        base = dict(scene=scene, cam=cam, kind=kind, sev=float(sev), split="v4")
        try:
            outs = {}
            for view, cond, medD, img, cues, t in RE.outputs(scene, cam, kind, sev, ["C0", "C2", "C3", "X1"] + RAND, params): outs[cond] = (medD, img, t)
            Ecell = cells.load(scene, kind, sev, "enhanced", cam); view = M.View(Ecell); n = len(Ecell.names)
            def tm(name, fn): t0 = time.time(); D = fn(); outs[name] = (D, M.recolour(view, np.where(np.isnan(D), view.medA, D)), time.time() - t0)
            tm("B1", lambda: b1.run(view, M1, PB1)); tm("B1_wrong_observer", lambda: b1.run(view, Obs("M1", X.WRONG[kind], sev), PB1))
            for nm in ("B3", "B6"):
                mod = importlib.import_module(f"methods.{nm.lower()}"); tm(nm, lambda mod=mod, nm=nm: mod.run(view, M1, params[nm]))
            Dk, info = B.kuhn08(view.medA, view.vis, kind, True); outs["KUHN08"] = (Dk, M.recolour(view, Dk), 0.0)
            img, prev_v, pairs = B.mo10(view.A, kind, prev_v, SEED, pairs); outs["MO10"] = (eo.medians(img, Ecell.ids, n)[0], img, 0.0)
            r = B.dalt_er(view.A, kind, sev)
            if r is not None: outs["DALT_ER"] = (eo.medians(r, Ecell.ids, n)[0], r, 0.0)
            ids = Ecell.ids; labels = [AUTH.get(nm, {}) for nm in Ecell.names];   # task ground truth = authored labels.json (viewer sidecar drops family/legend)
            P = view.conf_pairs(obs3)[0]; P = P if len(P) else None
            # original (normal vision), once per view
            orow = {**base, "cond": "_ORIG"}; a_ = T.task_a(view.A, ids, None, P); b_ = T.task_b(view.A, ids, None, labels, Ecell.names); orow.update(tA_ari=a_["ari"], tA_psep=a_.get("pair_sep", np.nan), tB_acc=b_["acc"], tB_n=b_["n"])
            rows.append(orow)
            for cond, (D, img, t) in outs.items():
                try:
                    img = np.where(np.isnan(img), view.A, img)   # NaN pixels (undefined recolour) -> original, task observers only
                    t1 = "de1" if cond in ("C2", "C3", "DALT_ER") or cond == "MO10" else "exact"
                    row = {**base, **RE.score(view, D, img, obs3, None, cond, t, False, t1mode=t1)}; row.update(R33.pair_metrics(view, D, obs3, kind, sev, sobs)); row["de_orig_all"] = R33.de_orig_all(view, D)
                    doA = cond not in RAND or cond in RAND[:3]
                    for s, o in ho.items():
                        if doA: ra = T.task_a(img, ids, o, P); row[f"tA_ari_{s}"] = ra["ari"]; row[f"tA_psep_{s}"] = ra.get("pair_sep", np.nan)
                        rb = T.task_b(img, ids, o, labels, Ecell.names); row[f"tB_acc_{s}"] = rb["acc"]; row["tB_n"] = rb["n"]
                    if scene in CLIP_SCENES and sev == 1.0 and cond in CLIP_CONDS:
                        s0 = list(ho)[0]; row[f"tBC_acc_{s0}"] = T.task_b_clip(img, ids, ho[s0], labels)["acc"]
                        if cond == "C0": row["tBC_acc_orig"] = T.task_b_clip(view.A, ids, None, labels)["acc"]
                    rows.append(row)
                except Exception as e: rows.append({**base, "cond": cond, "error": repr(e)[:200]}); traceback.print_exc()
        except Exception as e: rows.append({**base, "cond": "ALL", "error": repr(e)[:200]}); traceback.print_exc()
    f.write_text(json.dumps(rows, default=lambda o: None if (isinstance(o, float) and np.isnan(o)) else float(o) if isinstance(o, (np.floating, np.integer)) else str(o)))
    return str(f), f"ok {len(rows)} rows, {len(cams)} cams"
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--scenes", required=True); ap.add_argument("--kinds", default="deutan,protan,tritan"); ap.add_argument("--sevs", default="0.4,0.7,1.0"); ap.add_argument("--tag", required=True); ap.add_argument("--workers", type=int, default=3)
    ap.add_argument("--cap", default=str(V4 / "data" / "captures")); ap.add_argument("--out", default=str(V4 / "data" / "rows")); ap.add_argument("--src", default=str(V4 / "scenes" / "out")); a = ap.parse_args()
    jobs = [(s, k, float(v), a.tag, a.cap, a.out, a.src) for s in a.scenes.split(",") for k in a.kinds.split(",") for v in a.sevs.split(",")]; print(len(jobs), "jobs", flush=True)
    from multiprocessing import Pool
    with Pool(a.workers) as p:
        for r in p.imap_unordered(job, jobs): print(r, flush=True)
