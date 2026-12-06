"""V3.2 Track S runner. Same cells/scoring as run_v3/run_v3x (UNMODIFIED eval_v2 scoring) plus: 10 random seeds, de_orig_all, strength sweeps (KUHN08, MO10), time-matched random search,
B1 optimised under S_BRE/S_VIE/S_MAC, plate test (PREREG_V3_2 7.2). usage: run_v32.py --scenes g22,.. --tag T [--workers N]"""
import sys, json, time, pathlib, argparse, traceback, importlib, numpy as np
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE)); sys.path.insert(0, str(HERE.parents[1] / "code"))
import run_v3x as X      # imports run_v3 (cells.ROOTS patch, severity naming) and eval_v2 modules
V = X.V; import cells, metrics2 as M, run_eval as RE, objects as eo
import methods.b1 as b1, methods.common as com, sims_v3 as S, baselines_v3 as B
from observers2 import Obs
from colours import de00, lab
ROOT = HERE.parents[3]; V32 = ROOT / "docs" / "final_eval_v3" / "v3_2"
cells.ROOTS.insert(0, V32 / "data" / "captures")
OUT = V32 / "data" / "rows"; OUT.mkdir(parents=True, exist_ok=True)
PB1, SEED = V.PB1, V.SEED
RAND = [f"C6s{31001 + i}" for i in range(10)]
ALPHAS = (0.25, 0.5, 0.75)
def blend(a, b, al): return np.clip(B.lab_to_lin((1 - al) * lab(a) + al * lab(b)), 0, 1)
def rs_budget(view, obs, p, seed, budget_s):
    """random search over B1's candidate sets, wall-time matched: component budget = budget_s * |comp| / sum|comp|; >= 20 draws"""
    P = com.Prob(view, obs); cur = P.A.copy(); rng = np.random.default_rng(seed); comps = list(P.components()); tot = max(sum(len(c) for c in comps), 1); nd = 0
    for comp in comps:
        cand = {k: b1.candidates(P, k, p) for k in comp}; simc = {k: obs(cand[k]) for k in comp}; best = (-1e18, None)
        nbr = {k: [int(q[0] if q[1] == k else q[1]) for q in P.P if k in q] for k in comp}
        cost = {k: np.array([np.linalg.norm(com.oklab(c) - P.ok0[k]) for c in cand[k]]) for k in comp}
        t_end = time.time() + budget_s * len(comp) / tot; n = 0
        while n < 20 or time.time() < t_end:
            pick = {k: int(rng.integers(len(cand[k]))) for k in comp}; sc = 0.0; n += 1
            for k in comp:
                sk = simc[k][pick[k]]; w = min([min(float(de00(sk[None], obs(cur[j][None] if j not in comp else cand[j][pick[j]][None]))[0]), p["cap"]) for j in nbr[k]] or [0.0]); sc += w - p["lam"] * cost[k][pick[k]]
            if sc > best[0]: best = (sc, pick)
        nd += n
        for k in comp: cur[k] = cand[k][best[1][k]]
    return cur, nd
def de_orig_all(view, D):
    v = list(view.vis); d = de00(view.medA[v], np.where(np.isnan(D[v]), view.medA[v], D[v])); return float(d.mean())
IDENT = lambda x: np.asarray(x, float)
def plate(view, D, obs3, cam, kind, sev, n_max=12):
    """PREREG_V3_2 7.2: Ishihara-style model-observer plate test. returns pass rates under held-out simulators + normal vision"""
    P, typ, simA = view.conf_pairs(obs3)
    if len(P): P = P[~(view.tier1[P[:, 0]] & view.tier1[P[:, 1]])]
    if not len(P): return {}
    sel = np.random.default_rng(SEED + cam).permutation(len(P))[:n_max]; X_ = np.where(np.isnan(D), view.medA, D)
    sims = {"plate_norm": IDENT, "plate_BRE": S.SimObs("S_BRE", kind, sev)}
    if kind != "tritan": sims["plate_VIE"] = S.SimObs("S_VIE", kind, sev)
    sims = {**sims, **{k + "_lc": o for k, o in sims.items()}}   # _lc = luminance-controlled variant (chroma a*,b* only), added after seeing that the full-Lab plate is insensitive (D13, EXPLORATORY)
    acc = {k: [] for k in sims}
    for j, i in enumerate(sel):
        a, b = P[i]; rng = np.random.default_rng(SEED * 7 + cam * 1000 + j); nA, nB = 120, 180
        cols = np.concatenate([np.repeat(X_[a][None], nA, 0), np.repeat(X_[b][None], nB, 0)]) * rng.uniform(0.6, 1.4, (nA + nB, 1)); cols = np.clip(cols, 0, 1)
        y = np.r_[np.ones(nA), np.zeros(nB)]; noise = rng.normal(0, 1.0, (nA + nB, 3)); perm = rng.permutation(nA + nB)
        for k, o in sims.items():
            Z = lab(o(cols)) + noise; dim = [1, 2] if k.endswith("_lc") else [0, 1, 2]; Z = Z[:, dim]; tr, te = perm[: (nA + nB) // 2], perm[(nA + nB) // 2:]
            m1, m0 = Z[tr][y[tr] == 1].mean(0), Z[tr][y[tr] == 0].mean(0); Sw = np.cov(Z[tr][y[tr] == 1].T) + np.cov(Z[tr][y[tr] == 0].T) + 1e-6 * np.eye(len(dim))
            w = np.linalg.solve(Sw, m1 - m0); th = w @ (m1 + m0) / 2; acc[k].append(float((((Z[te] @ w) > th) == (y[te] == 1)).mean() >= 0.90))
    return {k: float(np.mean(v)) for k, v in acc.items() if v}
def job(a):
    scene, kind, sev, tag = a; f = OUT / f"{tag}__{scene}_{kind}{sev:g}.json"
    if f.exists(): return str(f), "cached"
    rows = []; obs3 = RE.tri(kind, sev); params = RE.load_best(); params["X6"] = {"seed": SEED}
    cams = [c for c in cells.cams_of(scene) if c in cells.avail(scene, kind, sev, "enhanced") and c in cells.avail(scene, kind, sev, "standard")]
    prev_v, pairs = None, None; M1 = Obs("M1", kind, sev)
    for cam in sorted(cams):
        base = dict(scene=scene, cam=cam, kind=kind, sev=float(sev), split="v32")
        try:
            outs = {}
            for view, cond, medD, img, cues, t in RE.outputs(scene, cam, kind, sev, ["C0", "C2", "C3", "X1"] + RAND, params): outs[cond] = (medD, img, t)
            Ecell = cells.load(scene, kind, sev, "enhanced", cam); view = M.View(Ecell); n = len(Ecell.names); extra = {}
            def tm(name, fn): t0 = time.time(); D = fn(); outs[name] = (D, M.recolour(view, np.where(np.isnan(D), view.medA, D)), time.time() - t0)
            tm("B1", lambda: b1.run(view, M1, PB1)); tb1 = outs["B1"][2]
            for nm, pp in (("B1_no_cboost", dict(PB1, cboost=1.0)), ("B1_no_displacement_cost", dict(PB1, lam=0.0)), ("B1_single_pass", dict(PB1, passes=1)), ("B1_coarse_grid", dict(PB1, nL=3, nH=3))): tm(nm, lambda pp=pp: b1.run(view, M1, pp))
            for m in ("S_VIE", "S_BRE", "S_MAC"):
                if m == "S_VIE" and kind == "tritan": continue
                tm(f"B1_sim_{m}", lambda m=m: b1.run(view, S.SimObs(m, kind, sev), PB1))
            tm("B1_wrong_observer", lambda: b1.run(view, Obs("M1", X.WRONG[kind], sev), PB1))
            t0 = time.time(); D, nd = rs_budget(view, M1, PB1, SEED, max(tb1, 0.05)); outs["RS_tm"] = (D, M.recolour(view, np.where(np.isnan(D), view.medA, D)), time.time() - t0); extra["RS_tm"] = dict(rs_draws=nd, b1_time=tb1)
            for nm in ("B3", "B6"):
                mod = importlib.import_module(f"methods.{nm.lower()}"); tm(nm, lambda mod=mod, nm=nm: mod.run(view, M1, params[nm]))
            Dk, info = B.kuhn08(view.medA, view.vis, kind, True); outs["KUHN08"] = (Dk, M.recolour(view, Dk), 0.0)
            for al in ALPHAS:
                Da = view.medA.copy(); v = list(view.vis); Da[v] = blend(view.medA[v], Dk[v], al); outs[f"KUHN08_a{al}"] = (Da, M.recolour(view, Da), 0.0)
            old = B.TAU
            for tau in (0.0, 30.0, 60.0):
                B.TAU = tau; Dt = B.kuhn08(view.medA, view.vis, kind); outs[f"KUHN08_tau{tau:g}"] = (Dt, M.recolour(view, Dt), 0.0)
            B.TAU = old
            img, prev_v, pairs = B.mo10(view.A, kind, prev_v, SEED, pairs); Dm = eo.medians(img, Ecell.ids, n)[0]; outs["MO10"] = (Dm, img, 0.0)
            for al in ALPHAS:
                ia = np.clip(B.lab_to_lin((1 - al) * lab(view.A.reshape(-1, 3)) + al * lab(img.reshape(-1, 3))), 0, 1).reshape(img.shape); outs[f"MO10_a{al}"] = (eo.medians(ia, Ecell.ids, n)[0], ia, 0.0)
            r = B.dalt_er(view.A, kind, sev)
            if r is not None: outs["DALT_ER"] = (eo.medians(r, Ecell.ids, n)[0], r, 0.0)
            for cond, (D, img, t) in outs.items():
                try:
                    t1 = "de1" if cond in ("C2", "C3", "DALT_ER") or cond.startswith("MO10") else "exact"
                    row = {**base, **RE.score(view, D, img, obs3, None, cond, t, False, t1mode=t1)}; row.update(V.extra_scores(view, D, obs3)); row["de_orig_all"] = de_orig_all(view, D); row.update(plate(view, D, obs3, cam, kind, sev)); row.update(extra.get(cond, {}))
                    if cond == "KUHN08": row["gamut_clip_rate"] = info["clipped"]
                    rows.append(row)
                except Exception as e: rows.append({**base, "cond": cond, "error": repr(e)[:200]}); traceback.print_exc()
        except Exception as e: rows.append({**base, "cond": "ALL", "error": repr(e)[:200]}); traceback.print_exc()
    f.write_text(json.dumps(rows, default=lambda o: None if (isinstance(o, float) and np.isnan(o)) else float(o) if isinstance(o, (np.floating, np.integer)) else str(o)))
    return str(f), f"ok {len(rows)} rows, {len(cams)} cams"
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--scenes", required=True); ap.add_argument("--kinds", default="deutan,protan,tritan"); ap.add_argument("--sevs", default="0.4,1.0"); ap.add_argument("--tag", required=True); ap.add_argument("--workers", type=int, default=3); a = ap.parse_args()
    jobs = [(s, k, float(v), a.tag) for s in a.scenes.split(",") for k in a.kinds.split(",") for v in a.sevs.split(",")]; print(len(jobs), "jobs", flush=True)
    from multiprocessing import Pool
    with Pool(a.workers) as p:
        for r in p.imap_unordered(job, jobs): print(r, flush=True)
