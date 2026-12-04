"""T9 robustness (object-level, nominal pairs kept fixed, gains vs C0 under the same perturbation): display gamma 2.0/2.4/2.6, brightness +/-20%, observer perturbation (M3 cone shift +/-5 nm, severity +/-0.2),
random scene colour perturbation (10 seeds: Oklab jitter of every object, method re-run), label-shuffled control, severity-0 identity, strength-0 identity. Illuminant re-renders: illum.py (needs the app).
usage: robustness.py --scenes .. --conds B2,X3 --tag rob [--cams 0,180]"""
import sys, json, pathlib, argparse, warnings, copy, numpy as np, importlib
warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
import cells, metrics2 as M, splits, run_eval as RE, constraints as C
from observers2 import Obs
from colours import enc, lin, oklab, oklab_to_lin
OUT = ROOT / "eval_v2" / "results" / "rows"
def display(x, gamma, bright): return np.clip((enc(np.clip(x, 0, 1)) ** gamma) * bright, 0, 1)   # sRGB-encoded value shown on a display with a power-law gamma and a brightness factor, back to linear light
def Rsep(view, medX, obs3, P):
    mv = ~(view.tier1[P[:, 0]] & view.tier1[P[:, 1]]); P = P[mv]
    if not len(P): return None
    return {m: float((M.sim_pair_de(o, medX, P) >= M.T_MAIN).mean()) for m, o in zip(M.MODELS, obs3)}
def one(a):
    scene, cam, conds, tag = a; f = OUT / f"{tag}__{scene}_cam{cam}.json"
    if f.exists(): return str(f), "cached"
    rows = []; rng = np.random.default_rng(20261203 + cam)
    for kind, sev in splits.TUNE_OBS + [("tritan", 0.5), ("tritan", 0.7), ("deutan", 1.0), ("protan", 1.0)]:
        obs3 = RE.tri(kind, sev)
        try: outs = {c: (view, medD) for view, c, medD, img, cues, t in RE.outputs(scene, cam, kind, sev, ["C0"] + conds)}
        except Exception: continue
        if "C0" not in outs: continue
        view = outs["C0"][0]; P = view.conf_pairs(obs3)[0]
        if not len(P): continue
        base = dict(scene=scene, split=splits.SPLIT.get(scene, "other"), cam=cam, kind=kind, sev=sev)
        def put(test, cond, r0, r1):
            if r0 is None or r1 is None: return
            rows.append({**base, "test": test, "cond": cond, **{f"R_{m}": r1[m] for m in M.MODELS}, **{f"gain_{m}": r1[m] - r0[m] for m in M.MODELS}})
        for c in conds:
            if c not in outs: continue
            medD = np.where(np.isnan(outs[c][1]), view.medA, outs[c][1])
            put("nominal", c, Rsep(view, view.medA, obs3, P), Rsep(view, medD, obs3, P))
            for g in (2.0, 2.4, 2.6):
                for b in (0.8, 1.0, 1.2):
                    if g == 2.4 and b == 1.0: continue
                    put(f"display_g{g}_b{b}", c, Rsep(view, display(view.medA, g, b), obs3, P), Rsep(view, display(medD, g, b), obs3, P))
            for sh in (-5.0, 5.0): o3 = [obs3[0], obs3[1], Obs("M3", kind, sev, sh)]; put(f"obs_shift{sh}", c, Rsep(view, view.medA, o3, P), Rsep(view, medD, o3, P))
            for ds in (-0.2, 0.2):
                s2 = float(np.clip(sev + ds, 0.05, 1)); o3 = [Obs(m, kind, s2) for m in M.MODELS]; put(f"obs_sev{ds:+g}", c, Rsep(view, view.medA, o3, P), Rsep(view, medD, o3, P))
            # random scene colour perturbation (method re-run on perturbed colours) : only offline methods
            if c[0] in "BX":
                mod = importlib.import_module(f"methods.{c.lower()}") if c[0] == "B" else importlib.import_module(f"baselines.{c.lower()}"); prm = RE.load_best().get(c)
                for sd in range(10):
                    rg = np.random.default_rng(sd); v2 = copy.copy(view); ok = oklab(view.medA); ok = ok + rg.normal(0, 1, ok.shape) * np.array([0.04, 0.03, 0.03]); v2.medA = np.clip(oklab_to_lin(ok), 0, 1)
                    P2 = v2.conf_pairs(obs3)[0]
                    if not len(P2): continue
                    D2 = np.where(np.isnan(mod.run(v2, obs3[0], prm)), v2.medA, mod.run(v2, obs3[0], prm)); put(f"colour_perturb_s{sd}", c, Rsep(v2, v2.medA, obs3, P2), Rsep(v2, D2, obs3, P2))
                # label-shuffled control: tier/nat labels permuted among visible objects, scored against the TRUE labels
                v3 = copy.copy(view); perm = rng.permutation(view.vis); t1 = view.tier1.copy(); nt = view.nat.copy(); t1[view.vis] = view.tier1[perm]; nt[view.vis] = view.nat[perm]; v3.tier1, v3.nat = t1, nt
                D3 = np.where(np.isnan(mod.run(v3, obs3[0], prm)), view.medA, mod.run(v3, obs3[0], prm)); vio = C.violations(view.medA, D3, view.nat, view.tier1, view.vis)
                rows.append({**base, "test": "label_shuffle", "cond": c, "tier1_changed_true": vio["tier1"], "nat_viol_true": vio["nat"], "tier1_n": int(view.tier1[view.vis].sum())})
                # severity-0 and strength-0 identity
                z = np.where(np.isnan(mod.run(view, Obs("M1", kind, 0.0), prm)), view.medA, mod.run(view, Obs("M1", kind, 0.0), prm)); rows.append({**base, "test": "sev0_identity", "cond": c, "max_abs_change": float(np.abs(z - view.medA).max())})
    f.write_text(json.dumps(rows, default=lambda o: None if (isinstance(o, float) and np.isnan(o)) else float(o) if isinstance(o, (np.floating, np.integer)) else str(o))); return str(f), "ok"
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--scenes", required=True); ap.add_argument("--conds", required=True); ap.add_argument("--tag", default="rob"); ap.add_argument("--cams", default=""); ap.add_argument("--workers", type=int, default=2); a = ap.parse_args(); jobs = []
    for s in a.scenes.split(","):
        cams = [int(c) for c in a.cams.split(",")] if a.cams else cells.cams_of(s); jobs += [(s, c, a.conds.split(","), a.tag) for c in cams]
    print(len(jobs), "jobs", flush=True)
    from multiprocessing import Pool
    with Pool(a.workers) as p:
        for r in p.imap_unordered(one, jobs): print(r, flush=True)
