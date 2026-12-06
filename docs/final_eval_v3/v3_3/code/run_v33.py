"""V3.3 runner (PREREG_V3_3): per cell methods + B1 displacement-cost sweep + B1 optimised under each simulator + per-simulator pair metrics (R, min, mean dE00) + inter-simulator disagreement.
Scoring = eval_v2 RE.score UNMODIFIED. usage: run_v33.py --scenes g28,.. --tag T [--kinds ..] [--sevs 0.4,0.7,1.0] [--workers N]"""
import sys, json, time, pathlib, argparse, traceback, importlib, numpy as np
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE)); sys.path.insert(0, str(HERE.parents[1] / "v3_2" / "code")); sys.path.insert(0, str(HERE.parents[1] / "code"))
import run_v3x as X
V = X.V; import cells, metrics2 as M, run_eval as RE, objects as eo
import methods.b1 as b1, sims_v3 as S, baselines_v3 as B
from observers2 import Obs
from colours import de00
ROOT = HERE.parents[3]; V33 = ROOT / "docs" / "final_eval_v3" / "v3_3"
cells.ROOTS.insert(0, V33 / "data" / "captures")
OUT = V33 / "data" / "rows"; OUT.mkdir(parents=True, exist_ok=True)
PB1, SEED = V.PB1, V.SEED
RAND = [f"C6s{31001 + i}" for i in range(10)]
LAM0 = 26.13176462604729
LAMS = {"0": 0.0, "0.25": 6.53294, "0.5": 13.06588, "2": 52.26353, "4": 104.52706, "8": 209.05412, "16": 418.10824}   # PREREG_V3_3 section 5 (1x = default B1)
SIMS = ["M1", "M2", "M3", "S_BRE", "S_VIE", "S_MAC"]
def simobs(name, kind, sev):
    if name in ("M1", "M2", "M3"): return Obs(name, kind, sev)
    return S.SimObs(name, kind, sev)
def sims_for(kind): return [s for s in SIMS if not (s == "S_VIE" and kind == "tritan")]
def pair_metrics(view, D, obs3, kind, sev, sobs):
    P, typ, simA = view.conf_pairs(obs3); out = {}
    if len(P): P = P[~(view.tier1[P[:, 0]] & view.tier1[P[:, 1]])]
    if not len(P): return out
    X_ = np.where(np.isnan(D), view.medA, D)
    for s, o in sobs.items():
        d = M.sim_pair_de(o, X_, P); out[f"R_{s}"] = float((d >= M.T_MAIN).mean()); out[f"min_{s}"] = float(d.min()); out[f"mean_{s}"] = float(d.mean())
    return out
def de_orig_all(view, D):
    v = list(view.vis); return float(de00(view.medA[v], np.where(np.isnan(D[v]), view.medA[v], D[v])).mean())
def disagreement(view, sobs):
    v = list(view.vis); c = np.clip(view.medA[v], 0, 1); out = {}
    for a in sobs:
        for b in sobs:
            if a < b: out[f"dis_{a}_{b}"] = float(de00(sobs[a](c), sobs[b](c)).mean())
    return out
def job(a):
    scene, kind, sev, tag = a; f = OUT / f"{tag}__{scene}_{kind}{sev:g}.json"
    if f.exists(): return str(f), "cached"
    rows = []; obs3 = RE.tri(kind, sev); params = RE.load_best(); params["X6"] = {"seed": SEED}; sobs = {s: simobs(s, kind, sev) for s in sims_for(kind)}
    cams = [c for c in cells.cams_of(scene) if c in cells.avail(scene, kind, sev, "enhanced") and c in cells.avail(scene, kind, sev, "standard")]
    prev_v, pairs = None, None; M1 = Obs("M1", kind, sev)
    for cam in sorted(cams):
        base = dict(scene=scene, cam=cam, kind=kind, sev=float(sev), split="v33")
        try:
            outs = {}
            for view, cond, medD, img, cues, t in RE.outputs(scene, cam, kind, sev, ["C0", "C2", "C3", "X1"] + RAND, params): outs[cond] = (medD, img, t)
            Ecell = cells.load(scene, kind, sev, "enhanced", cam); view = M.View(Ecell); n = len(Ecell.names)
            def tm(name, fn): t0 = time.time(); D = fn(); outs[name] = (D, M.recolour(view, np.where(np.isnan(D), view.medA, D)), time.time() - t0)
            tm("B1", lambda: b1.run(view, M1, PB1))
            for k, lam in LAMS.items(): tm(f"B1_lam{k}", lambda lam=lam: b1.run(view, M1, dict(PB1, lam=lam)))
            for s in SIMS:
                if s == "M1" or (s == "S_VIE" and kind == "tritan"): continue
                tm(f"B1_A{s}", lambda s=s: b1.run(view, simobs(s, kind, sev), PB1))
            tm("B1_wrong_observer", lambda: b1.run(view, Obs("M1", X.WRONG[kind], sev), PB1))
            for nm in ("B3", "B6"):
                mod = importlib.import_module(f"methods.{nm.lower()}"); tm(nm, lambda mod=mod, nm=nm: mod.run(view, M1, params[nm]))
            Dk, info = B.kuhn08(view.medA, view.vis, kind, True); outs["KUHN08"] = (Dk, M.recolour(view, Dk), 0.0)
            img, prev_v, pairs = B.mo10(view.A, kind, prev_v, SEED, pairs); outs["MO10"] = (eo.medians(img, Ecell.ids, n)[0], img, 0.0)
            r = B.dalt_er(view.A, kind, sev)
            if r is not None: outs["DALT_ER"] = (eo.medians(r, Ecell.ids, n)[0], r, 0.0)
            rows.append({**base, "cond": "_DISAGREE", **disagreement(view, sobs)})
            for cond, (D, img, t) in outs.items():
                try:
                    t1 = "de1" if cond in ("C2", "C3", "DALT_ER") or cond == "MO10" else "exact"
                    row = {**base, **RE.score(view, D, img, obs3, None, cond, t, False, t1mode=t1)}; row.update(pair_metrics(view, D, obs3, kind, sev, sobs)); row["de_orig_all"] = de_orig_all(view, D); rows.append(row)
                except Exception as e: rows.append({**base, "cond": cond, "error": repr(e)[:200]}); traceback.print_exc()
        except Exception as e: rows.append({**base, "cond": "ALL", "error": repr(e)[:200]}); traceback.print_exc()
    f.write_text(json.dumps(rows, default=lambda o: None if (isinstance(o, float) and np.isnan(o)) else float(o) if isinstance(o, (np.floating, np.integer)) else str(o)))
    return str(f), f"ok {len(rows)} rows, {len(cams)} cams"
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--scenes", required=True); ap.add_argument("--kinds", default="deutan,protan,tritan"); ap.add_argument("--sevs", default="0.4,0.7,1.0"); ap.add_argument("--tag", required=True); ap.add_argument("--workers", type=int, default=3); a = ap.parse_args()
    jobs = [(s, k, float(v), a.tag) for s in a.scenes.split(",") for k in a.kinds.split(",") for v in a.sevs.split(",")]; print(len(jobs), "jobs", flush=True)
    from multiprocessing import Pool
    with Pool(a.workers) as p:
        for r in p.imap_unordered(job, jobs): print(r, flush=True)
