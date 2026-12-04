"""Per-cell evaluation: all conditions x {M1, M2}. Cached as eval/results/cells/<scene>_<kind><sev>_cam<az>[_<variant>].json
usage: evaluate.py [--ablate] [--workers N] [--scenes a,b] [--kinds ..] [--sevs ..]"""
import sys, json, time, pathlib, argparse, itertools, traceback
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import numpy as np
from objects import *
from metrics import *
from conditions import *
from observers import Obs
import enh
RES = ROOT / "eval" / "results" / "cells"; RES.mkdir(parents=True, exist_ok=True)
DEV = {"road", "industrial"}; TEST = {"hospital", "railway", "city_street"}; SANITY = {"test"}
split_of = lambda s: "dev" if s in DEV else "test" if s in TEST else "sanity"
ABL = {"A0_port_full": {}, "A1_no_priority": dict(order=False), "A2_no_tier1_lock": dict(lock=False), "A3_hue_x0.5": dict(hue=45.0), "A3_hue_x2": dict(hue=180.0),
       "A4_no_naturalness": dict(cap=False), "A5_no_visible_filter": dict(vis=False), "A6_limits_x0.5": dict(dl=0.125, rng=0.15), "A6_limits_x2": dict(dl=0.5, rng=0.6)}

def cue_set(cell, meta):
    ix = {n: i for i, n in enumerate(cell.names)}; return {ix[c["id"]] for c in meta.get("cues", []) if c["id"] in ix}

def measure(cell, cond, D, pairs, cue_ids, solve_s, lp=None, tasks=True):
    medC, _, _ = medians(D, cell.ids, len(cell.names)); medC = np.where(np.isnan(medC), cell.medA, medC)
    rows = []; base = dict(scene=cell.scene, split=split_of(cell.scene), kind=cell.kind, sev=cell.sev, cam=cell.cam, cond=cond, solve_s=solve_s, n_vis=len(cell.vis))
    fid = fidelity(cell, D, medC, lp); nat, per = naturalness(cell, medC); saf = safety(cell, medC)
    for model in ("M1", "M2"):
        r = {**base, "model": model, **fid, **nat, **saf}
        r.update(separability(cell, medC, pairs, cue_ids, model)); r.update(accessibility(cell, medC, model)); r.update(relationship(cell, medC, model))
        r.update(pixel_stats(cell, D, model)); r.update(lamp_state_discrimination(cell, medC, cell_obs(cell, model)))
        if tasks: r.update(task_accuracy(cell, medC, model, cue_ids))
        r["J"] = composite(r); rows.append(r)
    return rows, medC

def composite(r):
    g = lambda k, d=0.0: (r.get(k) if r.get(k) is not None and not (isinstance(r.get(k), float) and np.isnan(r.get(k))) else d)
    return 0.35 * g("robust") + 0.25 * g("ssim") + 0.20 * max(0.0, g("spearman")) + 0.10 * (1 - g("nat_rate")) + 0.10 * (1 - g("tier1_changed_share"))

def eval_cell(scene, kind, sev, cam, ablate=False, variant_prefix="", lp=None):
    out = RES / f"{scene}_{kind}{sev:g}_cam{cam}{'_' + variant_prefix if variant_prefix else ''}.json"
    if out.exists() and (not ablate or any(r["cond"].startswith("A0") for r in json.loads(out.read_text()))): return json.loads(out.read_text())
    E = Cell(scene, kind, sev, variant_prefix + "enhanced", cam); S = Cell(scene, kind, sev, variant_prefix + "standard", cam)
    assert E.names == S.names, "object order differs"
    pairs = confusable_pairs(E); rows = []
    def add(cond, D, cues, t, tasks=True):
        r, m = measure(E, cond, D, pairs, cues, t, lp, tasks); rows.extend(r); return m
    add("C0_none", E.A, set(), 0.0)
    allobj = {k for p in pairs for k in p[:2]}; add("C1_cues_only", E.A, allobj, 0.0)
    medS = add("C2_standard_v2", S.D, cue_set(S, S.meta), S.meta["reply"].get("ms", np.nan) / 1000 if S.meta.get("reply") else np.nan)
    medE = add("C3_enhanced", E.D, cue_set(E, E.meta), E.meta["reply"].get("ms", np.nan) / 1000 if E.meta.get("reply") else np.nan)
    t = time.time(); D4 = daltonise(E.A, kind, sev); add("C4_daltonise", D4, set(), time.time() - t)
    t = time.time(); c5 = c5_optimise(E, pairs); dt = time.time() - t; add("C5_unconstrained", E.recoloured(c5), set(), dt)
    for s in range(10):
        t = time.time(); c6 = c6_random(E, s); add(f"C6_random_s{s}", E.recoloured(c6), set(), time.time() - t, tasks=(s < 3))
    if ablate:
        v = E.vis; prio = np.where(E.tier1[v], 1.0, 0.3 + 0.7 * np.minimum(1.0, E.cnt[v] / max(0.05 * E.cnt[v].sum(), 1)))
        H, W = E.ids.shape; ys, xs = np.indices(E.ids.shape); cent = np.array([[ys[E.eroded == k + 1].mean(), xs[E.eroded == k + 1].mean()] for k in v])
        near = np.linalg.norm(cent[:, None] - cent[None], axis=2) < 0.5 * np.hypot(H, W)
        obs = Obs("M1", kind, sev)
        # A5: objects seen in other cameras of this cell group but not in this one
        extra = []
        for oc in available(scene, kind, sev, variant_prefix + "enhanced"):
            if oc == cam: continue
            O = Cell(scene, kind, sev, variant_prefix + "enhanced", oc)
            for k in O.vis:
                if k not in set(v.tolist()) and k not in [e[0] for e in extra]: extra.append((k, O.medA[k], medians(None, O.ids, len(O.names))[0][k] if False else np.full(3, np.nan), O.tier1[k], O.nat[k], O.cls[k], O.names[k]))
        for name, cfg in ABL.items():
            t = time.time()
            names = [E.names[k] for k in v]; medA = E.medA[v]; v2 = np.where(np.isnan(S.medD[v]), medA, S.medD[v]); t1 = E.tier1[v]; nat = E.nat[v]; cls = np.array([E.cls[k] for k in v]); pr = prio; nr = near
            if name == "A5_no_visible_filter" and extra:
                ex = extra; names += [e[6] for e in ex]; medA = np.vstack([medA, [e[1] for e in ex]]); v2 = np.vstack([v2, [e[1] for e in ex]]); t1 = np.append(t1, [e[3] for e in ex]); nat = np.append(nat, [e[4] for e in ex])
                cls = np.append(cls, [e[5] for e in ex]); pr = np.append(pr, [1.0 if e[3] else 0.3 for e in ex]); nr = None
            fin, info = enh.enhance(np.array(names), medA, v2, t1, nat, cls, pr, obs, kind, cfg, near=nr)
            new = E.medA.copy(); new[v] = fin[:len(v)]
            D = E.recoloured(new); r, _ = measure(E, name, D, pairs, set(), time.time() - t, lp, tasks=True)
            for x in r: x.update(port_pairs=info["pairs"], port_met=info["met"], port_dropped=info["dropped"], extra_objects=len(extra) if name.startswith("A5") else 0)
            rows.extend(r)
    for r in rows: r["n_pairs_conf"] = len(pairs)
    out.write_text(json.dumps(rows, default=lambda o: None if (isinstance(o, float) and np.isnan(o)) else float(o) if isinstance(o, (np.floating, np.integer)) else str(o)))
    return rows

def _job(a):
    try: eval_cell(*a[:4], ablate=a[4], variant_prefix=a[5]); return (a, "ok")
    except Exception as e: traceback.print_exc(); return (a, "ERR " + repr(e)[:150])

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--ablate", action="store_true"); ap.add_argument("--workers", type=int, default=5)
    ap.add_argument("--scenes", default="road,city_street,test,industrial,hospital,railway"); ap.add_argument("--kinds", default="deutan,protan,tritan"); ap.add_argument("--sevs", default="0.5,0.7")
    ap.add_argument("--prefix", default="")
    a = ap.parse_args(); jobs = []
    for s in a.scenes.split(","):
        for k in a.kinds.split(","):
            for v in [float(x) for x in a.sevs.split(",")]:
                have = set(available(s, k, v, a.prefix + "enhanced")) & set(available(s, k, v, a.prefix + "standard"))
                jobs += [(s, k, v, c, a.ablate, a.prefix) for c in sorted(have)]
    print(len(jobs), "cells", flush=True)
    from multiprocessing import Pool
    with Pool(a.workers) as p:
        for r in p.imap_unordered(_job, jobs): print(r, flush=True)
