"""Phase 3 ablation grid of Enhanced: eval-side reimplementation (approximation, eval/enh.py port copied to ablate_port.py with tmin/tmax) run per cell with v2 colours from the app's Standard capture.
Reimplementation with all rules ON (A0) is compared with the real corrector (C3) in compare_port.csv. strength = linear blend with the original; fixed-severity ablation runs the port with a fixed
severity 0.5 observer but scores at the true severity. Scored with the Track B metric set (M1, M2, M3). usage: ablate.py --scenes ... --cams 0,180 --workers N"""
import sys, json, time, pathlib, argparse, warnings, traceback, numpy as np
warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
import cells, metrics2 as M, splits, run_eval as RE
import ablate_port as enh
from observers import Obs as EObs
OUT = ROOT / "eval_v2" / "results" / "rows"
def grid():
    g = {"A0_port_full": {}, "no_priority": dict(order=False), "no_tier1_lock": dict(lock=False), "no_naturalness": dict(cap=False), "no_visible_filter": dict(vis=False)}
    for m, h in ((0.5, 45.0), (1, 90.0), (2, 180.0), (4, 360.0)): g[f"hue_x{m}"] = dict(hue=h)
    for m in (0.25, 0.5, 2, 4): g[f"limits_x{m}"] = dict(dl=0.25 * m, rng=0.3 * m)
    for dl in (0.1, 0.25, 0.4): g[f"lightcap_{dl}"] = dict(dl=dl)
    for h in (45, 90, 180): g[f"huecap_{h}"] = dict(hue=float(h))
    for T in (6, 8, 12, 16, 20): g[f"threshold_{T}"] = dict(tmin=float(T), tmax=max(25.0, float(T)))
    for s in (25, 50, 75, 100): g[f"strength_{s}"] = dict(_strength=s / 100)
    g["fixed_severity_0.5"] = dict(_fixed_sev=0.5)
    g["pair_no_priority+no_lock"] = dict(order=False, lock=False); g["pair_no_nat+no_lock"] = dict(cap=False, lock=False); g["pair_no_vis+no_priority"] = dict(vis=False, order=False)
    g["pair_hue4+no_nat"] = dict(hue=360.0, cap=False); g["pair_limits4+no_nat"] = dict(dl=1.0, rng=1.2, cap=False)
    return g
def one(a):
    scene, cam, kind, sev, tag = a; f = OUT / f"{tag}__{scene}_{kind}{sev:g}_cam{cam}.json"
    if f.exists(): return str(f), "cached"
    rows = []
    try:
        E = cells.load(scene, kind, sev, "enhanced", cam); S = cells.load(scene, kind, sev, "standard", cam); view = M.View(E); obs3 = RE.tri(kind, sev)
        v = view.vis; H, W = E.ids.shape; ys, xs = np.indices(E.ids.shape)
        cent = np.array([[ys[E.eroded == k + 1].mean(), xs[E.eroded == k + 1].mean()] for k in v]); near = np.linalg.norm(cent[:, None] - cent[None], axis=2) < 0.5 * np.hypot(H, W)
        prio = np.where(E.tier1[v], 1.0, 0.3 + 0.7 * np.minimum(1.0, E.cnt[v] / max(0.05 * E.cnt[v].sum(), 1)))
        v2 = np.where(np.isnan(S.medD[v]), E.medA[v], S.medD[v]); cls = np.array([E.cls[k] for k in v]); names = np.array([E.names[k] for k in v])
        extra = []   # objects visible in other cameras (for no_visible_filter), as Track A
        for oc in cells.avail(scene, kind, sev, "enhanced"):
            if oc == cam: continue
            O = cells.load(scene, kind, sev, "enhanced", oc)
            for k in O.vis:
                if k not in set(v.tolist()) and k not in [e[0] for e in extra]: extra.append((k, O.medA[k], O.tier1[k], O.nat[k], O.cls[k], O.names[k]))
        base = dict(scene=scene, split=splits.SPLIT.get(scene, "other"), cam=cam, kind=kind, sev=float(sev))
        for name, cfg in grid().items():
            t = time.time(); cfg = dict(cfg); strength = cfg.pop("_strength", 1.0); fsev = cfg.pop("_fixed_sev", None); eobs = EObs("M1", kind, fsev if fsev is not None else sev)
            nm, mA, vv2, t1, nat, cl, pr, nr = names, E.medA[v], v2, E.tier1[v], E.nat[v], cls, prio, near
            if name in ("no_visible_filter", "pair_no_vis+no_priority") and extra:
                nm = np.append(nm, [e[5] for e in extra]); mA = np.vstack([mA, [e[1] for e in extra]]); vv2 = np.vstack([vv2, [e[1] for e in extra]]); t1 = np.append(t1, [e[2] for e in extra]); nat = np.append(nat, [e[3] for e in extra])
                cl = np.append(cl, [e[4] for e in extra]); pr = np.append(pr, [1.0 if e[2] else 0.3 for e in extra]); nr = None
            fin, info = enh.enhance(nm, mA, vv2, t1, nat, cl, pr, eobs, kind, cfg, near=nr)
            medD = E.medA.copy(); medD[v] = E.medA[v] + strength * (fin[:len(v)] - E.medA[v]); dt = time.time() - t
            r = RE.score(view, medD, M.recolour(view, medD), obs3, None, name, dt, False, t1mode="exact"); r.update(base); r.update(port_pairs=info["pairs"], port_met=info["met"]); rows.append(r)
        for c in ("C2", "C3"): rows += [r for r in RE.eval_cell(scene, cam, kind, sev, [c])]
    except Exception as e: traceback.print_exc(); rows.append(dict(error=repr(e)[:200], scene=scene, cam=cam, kind=kind, sev=sev))
    f.write_text(json.dumps(rows, default=lambda o: None if (isinstance(o, float) and np.isnan(o)) else float(o) if isinstance(o, (np.floating, np.integer)) else str(o))); return str(f), "ok"
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--scenes", required=True); ap.add_argument("--kinds", default="deutan,protan"); ap.add_argument("--sevs", default="0.5,0.7"); ap.add_argument("--cams", default="0,180"); ap.add_argument("--tag", default="ablate"); ap.add_argument("--workers", type=int, default=3)
    a = ap.parse_args(); jobs = []
    for s in a.scenes.split(","):
        for k in a.kinds.split(","):
            for v in [float(x) for x in a.sevs.split(",")]:
                have = set(cells.avail(s, k, v, "enhanced")) & set(cells.avail(s, k, v, "standard"))
                jobs += [(s, c, k, v, a.tag) for c in [int(x) for x in a.cams.split(",")] if c in have]
    print(len(jobs), "jobs", flush=True)
    from multiprocessing import Pool
    with Pool(a.workers) as p:
        for r in p.imap_unordered(one, jobs): print(r, flush=True)
