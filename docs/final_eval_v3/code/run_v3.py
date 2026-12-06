"""v3 Track S runner (object-level, fresh scenes). One row per cell x condition. Uses the UNMODIFIED eval_v2 scoring (run_eval.score, metrics2) plus extra scoring under the
faithful simulators S_BRE/S_VIE/S_MAC. usage: run_v3.py --scenes g16,.. --kinds .. --sevs .. --tag T [--workers N] [--conds list]"""
import sys, json, time, pathlib, argparse, traceback, warnings, importlib, numpy as np
warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parents[3]
for p in (ROOT / "eval", ROOT / "eval_v2", pathlib.Path(__file__).resolve().parent): sys.path.insert(0, str(p))
import cells
V3DATA = ROOT / "docs" / "final_eval_v3" / "data"
cells.ROOTS = [V3DATA / "captures"] + cells.ROOTS
def _dirs(root, scene, kind, sev, variant=None):
    """severity directory names: eval_v2/cells.py formats f"{sev:g}" ('1') but captures are written as f"{sev}" ('1.0'); try both (finding F-A, see PAPER_RESULTS)"""
    for s in dict.fromkeys([f"{float(sev):g}", str(float(sev))]):
        d = root / scene / f"{kind}{s}"
        if variant is not None: d = d / variant
        if d.exists(): return d
    return None
def _avail(scene, kind, sev, variant):
    out = set()
    for r in cells.ROOTS:
        d = _dirs(r, scene, kind, sev, variant)
        if d: out |= {int(p.name[3:]) for p in d.glob("cam*") if (p / "meta.json").exists()}
    return sorted(out)
import objects as eo_
def _cell_dir(scene, kind, sev, variant, cam):
    d = _dirs(eo_.DATA, scene, kind, sev, variant)
    return (d if d else eo_.DATA / scene / f"{kind}{float(sev):g}" / variant) / f"cam{cam}"
eo_.cell_dir = _cell_dir
def _load(scene, kind, sev, variant, cam):
    for r in cells.ROOTS:
        d = _dirs(r, scene, kind, sev, variant)
        if d and (d / f"cam{cam}" / "meta.json").exists():
            eo_.DATA = r; c = eo_.Cell(scene, kind, sev, variant, cam); c.root = r
            c.tier1_eval = c.tier1.copy(); c.tier1 = np.array([cells.corr_tier1(l) for l in c.labels]); c.nat = np.array([cells.corr_nat(l) for l in c.labels]); return c
    raise FileNotFoundError((scene, kind, sev, variant, cam))
cells.avail = _avail; cells.load = _load
import metrics2 as M, run_eval as RE, objects as eo
from observers2 import Obs
import methods.b1 as b1, sims_v3 as S, baselines_v3 as B
from colours import de00
OUT = V3DATA / "rows"; OUT.mkdir(parents=True, exist_ok=True)
PB1 = json.loads((ROOT / "eval_v2" / "results" / "best_params.json").read_text())["B1"]
SEED = 31001
BASE = ["C0", "C2", "C3", "C4", "C6s31001", "C6s31002", "C6s31003", "X1", "X2", "X3", "X4", "X5", "X6"]
def b1_arms(kind, sev):
    pre = 0.5 if sev < 0.75 else 1.0
    return {"B1": (PB1, Obs("M1", kind, sev)), "B1_no_cboost": (dict(PB1, cboost=1.0), Obs("M1", kind, sev)), "B1_no_displacement_cost": (dict(PB1, lam=0.0), Obs("M1", kind, sev)),
            "B1_single_pass": (dict(PB1, passes=1), Obs("M1", kind, sev)), "B1_coarse_grid": (dict(PB1, nL=3, nH=3), Obs("M1", kind, sev)),
            "B1_generic_kind": (PB1, Obs("M1", kind, 1.0)), "B1_generic_blind": (PB1, Obs("M1", "deutan", 1.0)), "B1_preset": (PB1, Obs("M1", kind, pre))}
def sweep_arms(kind, sev):
    return {f"B1_sweep_p{p}_n{n}": (dict(PB1, passes=p, nL=n, nH=n), Obs("M1", kind, sev)) for p in (1, 2, 3, 4) for n in (3, 5, 7, 9)}
def extra_scores(view, medD, obs3):
    """R under the faithful simulators on the same movable confusable pairs as the headline"""
    P, typ, simA = view.conf_pairs(obs3); out = {}
    if len(P): P = P[~(view.tier1[P[:, 0]] & view.tier1[P[:, 1]])]
    if not len(P): return out
    for m in ("S_BRE", "S_VIE", "S_MAC"):
        o = S.SimObs(m, obs3[0].kind, obs3[0].sev)
        if m == "S_VIE" and o.kind == "tritan": continue
        medX = np.where(np.isnan(medD), view.medA, medD); out[f"R_{m}"] = float((M.sim_pair_de(o, medX, P) >= M.T_MAIN).mean())
    return out
def job(a):
    scene, kind, sev, tag, extra, sweep = a; f = OUT / f"{tag}__{scene}_{kind}{sev:g}.json"
    if f.exists(): return str(f), "cached"
    rows = []; obs3 = RE.tri(kind, sev); params = RE.load_best(); params["X6"] = {"seed": SEED}
    cams = [c for c in cells.cams_of(scene) if c in cells.avail(scene, kind, sev, "enhanced") and c in cells.avail(scene, kind, sev, "standard")]
    prev_v, pairs = None, None
    for cam in sorted(cams):
        base = dict(scene=scene, cam=cam, kind=kind, sev=float(sev), split="v3_fresh")
        try:
            outs = {}
            if extra != "sweep_only":
                for view, cond, medD, img, cues, t in RE.outputs(scene, cam, kind, sev, BASE, params): outs[cond] = (medD, img, t)
            Ecell = cells.load(scene, kind, sev, "enhanced", cam); view = M.View(Ecell); n = len(Ecell.names)
            arms = b1_arms(kind, sev) if extra != "sweep_only" else {}
            if sweep: arms.update(sweep_arms(kind, sev))
            for name, (p, ob) in arms.items():
                t0 = time.time(); D = b1.run(view, ob, p); t = time.time() - t0; outs[name] = (D, M.recolour(view, np.where(np.isnan(D), view.medA, D)), t)
            base_k = np.nan
            if extra != "sweep_only":
                t0 = time.time(); D, info = B.kuhn08(view.medA, view.vis, kind, True); outs["KUHN08"] = (D, M.recolour(view, D), time.time() - t0); base_k = info["clipped"]
                t0 = time.time(); img, prev_v, pairs = B.mo10(view.A, kind, prev_v, SEED, pairs); D = eo.medians(img, Ecell.ids, n)[0]; outs["MO10"] = (D, img, time.time() - t0)
                r = B.dalt_er(view.A, kind, sev)
                if r is not None: outs["DALT_ER"] = (eo.medians(r, Ecell.ids, n)[0], r, 0.0)
            for cond, (D, img, t) in outs.items():
                try:
                    t1 = "de1" if cond in ("C2", "C3", "C4", "MO10", "DALT_ER") else "exact"
                    row = {**base, **RE.score(view, D, img, obs3, None, cond, t, False, t1mode=t1)}; row.update(extra_scores(view, D, obs3))
                    if cond == "KUHN08": row["gamut_clip_rate"] = base_k
                    rows.append(row)
                except Exception as e: rows.append({**base, "cond": cond, "error": repr(e)[:200]}); traceback.print_exc()
        except Exception as e: rows.append({**base, "cond": "ALL", "error": repr(e)[:200]}); traceback.print_exc()
    f.write_text(json.dumps(rows, default=lambda o: None if (isinstance(o, float) and np.isnan(o)) else float(o) if isinstance(o, (np.floating, np.integer)) else str(o)))
    return str(f), f"ok {len(rows)} rows, {len(cams)} cams"
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--scenes", required=True); ap.add_argument("--kinds", default="deutan,protan,tritan"); ap.add_argument("--sevs", default="0.4,1.0")
    ap.add_argument("--tag", required=True); ap.add_argument("--workers", type=int, default=2); ap.add_argument("--sweep", action="store_true"); ap.add_argument("--sweep-only", action="store_true"); a = ap.parse_args()
    jobs = [(s, k, float(v), a.tag, "sweep_only" if a.sweep_only else None, a.sweep or a.sweep_only) for s in a.scenes.split(",") for k in a.kinds.split(",") for v in a.sevs.split(",")]
    print(len(jobs), "jobs", flush=True)
    from multiprocessing import Pool
    with Pool(a.workers) as p:
        for r in p.imap_unordered(job, jobs): print(r, flush=True)
