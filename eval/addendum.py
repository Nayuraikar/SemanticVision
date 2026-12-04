"""ADDENDUM analyses (deviations from PREREG_FROZEN.md are logged in docs/EVALUATION.md 'Deviations'; nothing here changes H1-H8).
 A7  = "Enhanced with flat supplied priority (ablation)": eval-side port of OUR Enhanced corrector (enh.py) with priority supplied externally, no pixel-area term:
       Tier-1 object -> 1.0, every other visible object -> 0.5. This is NOT the supplied01 paper (Personalized Image Recoloring for CVD Compensation) and not a baseline from
       the literature; the real supplied01 baseline is not implemented (needs the paper's method text). Compared against C3 (app) and A0 (same port, area-proxy priority).
 illuminant robustness: scene linear RGB multiplied by diagonal channel gains (von-Kries-like, APPROXIMATION of a lighting change; not a re-render) for warm/cool/dim;
       the correction (object colours) is held fixed, the observer sees corrected-then-relit image; separated rate (dE00>=T_MAIN) of confusable pairs, M1 and M2.
 contrast preservation: luminance RMS contrast, mean gradient magnitude ratio and Michelson contrast of D vs A (1.0 = preserved), per condition.
 PAGP table: from saved bench/results/pagp_gpu summary.csv (no new timing)."""
import sys, pathlib, json, glob; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import numpy as np, pandas as pd
from objects import *; from metrics import *; from metrics import _grad; from observers import Obs; import enh
OUT = ROOT / "eval" / "results"
GAINS = {"nominal": (1, 1, 1), "warm_A": (1.0, 0.82, 0.55), "cool_D75": (0.93, 1.0, 1.15), "dim0.6": (0.6, 0.6, 0.6)}
SCENES = ("road", "city_street", "test", "industrial", "hospital", "railway")
def lumY(x): return x @ np.array([0.2126, 0.7152, 0.0722])
def contrast(A, D):
    ya, yd = lumY(A), lumY(D); ga, gd = _grad(A), _grad(D)
    mich = lambda y: (np.percentile(y, 98) - np.percentile(y, 2)) / max(np.percentile(y, 98) + np.percentile(y, 2), 1e-6)
    return dict(rms_ratio=float(yd.std() / max(ya.std(), 1e-9)), grad_ratio=float(gd.mean() / max(ga.mean(), 1e-9)), michelson_ratio=float(mich(yd) / max(mich(ya), 1e-9)))
def c7_colours(E, S):
    v = E.vis; obs = Obs("M1", E.kind, E.sev); H, W = E.ids.shape; ys, xs = np.indices(E.ids.shape)
    cent = np.array([[ys[E.eroded == k + 1].mean(), xs[E.eroded == k + 1].mean()] for k in v]); near = np.linalg.norm(cent[:, None] - cent[None], axis=2) < 0.5 * np.hypot(H, W)
    prio = np.where(E.tier1[v], 1.0, 0.5)
    fin, info = enh.enhance(np.array([E.names[k] for k in v]), E.medA[v], np.where(np.isnan(S.medD[v]), E.medA[v], S.medD[v]), E.tier1[v], E.nat[v], np.array([E.cls[k] for k in v]), prio, obs, E.kind, {}, near=near)
    new = E.medA.copy(); new[v] = fin[:len(v)]; return new
def run(scenes=SCENES, kinds=("deutan", "protan"), sevs=(0.5, 0.7)):
    rows = []; crow = []
    for sc in scenes:
        for k in kinds:
            for s in sevs:
                for cam in sorted(set(available(sc, k, s, "enhanced")) & set(available(sc, k, s, "standard"))):
                    E, S = Cell(sc, k, s, "enhanced", cam), Cell(sc, k, s, "standard", cam); P = confusable_pairs(E)
                    c7 = c7_colours(E, S); D7 = E.recoloured(c7)
                    conds = {"C0_none": (E.medA, E.A), "C2_standard_v2": (S.medD, S.D), "C3_enhanced": (E.medD, E.D), "A7_flat_supplied_priority": (c7, D7)}
                    for cond, (med, img) in conds.items():
                        med = np.where(np.isnan(med), E.medA, med); crow.append(dict(scene=sc, kind=k, sev=s, cam=cam, cond=cond, **contrast(E.A, img)))
                        for model in ("M1", "M2"):
                            o = Obs(model, k, s)
                            if cond == "A7_flat_supplied_priority":
                                r = {**separability(E, med, P, set(), model), **{"tier1_changed": safety(E, med)["tier1_changed"]}}
                                rows.append(dict(scene=sc, kind=k, sev=s, cam=cam, cond=cond, model=model, test="nominal_measure", **{x: r.get(x) for x in ("robust", "sep_m", "tier1_changed")}))
                            if not P: continue
                            i = np.array([p[0] for p in P]); j = np.array([p[1] for p in P])
                            for gn, g in GAINS.items():
                                g = np.array(g); m2 = np.clip(med * g, 0, 1); d = de00(o(m2[i]), o(m2[j]))
                                rows.append(dict(scene=sc, kind=k, sev=s, cam=cam, cond=cond, model=model, test="illum_" + gn, n=len(i), sep=float((d >= T_MAIN).mean())))
    df = pd.DataFrame(rows); df.to_csv(OUT / "addendum_rows.csv", index=False); pd.DataFrame(crow).to_csv(OUT / "contrast_rows.csv", index=False)
    il = df[df.test.str.startswith("illum_")].groupby(["cond", "model", "test"], as_index=False).agg(sep=("sep", "mean"), n_cells=("sep", "size")); il.to_csv(OUT / "illuminant.csv", index=False)
    c = pd.DataFrame(crow).groupby("cond")[["rms_ratio", "grad_ratio", "michelson_ratio"]].agg(["mean", "std"]); c.to_csv(OUT / "contrast.csv")
    m = df[df.test == "nominal_measure"].groupby("cond")[["robust", "sep_m", "tier1_changed"]].mean(numeric_only=True)
    print(il.pivot_table(index=["cond", "test"], columns="model", values="sep").round(3)); print(c.round(3)); print(m.round(3))
def pagp_table():
    best = sorted(glob.glob(str(ROOT / "bench/results/pagp_gpu/*/summary.csv")))
    out = []
    for f in best:
        d = pd.read_csv(f); d["session"] = pathlib.Path(f).parent.name; out.append(d[["session", "workload", "size", "config", "samples", "median_us", "speedup"]])
    t = pd.concat(out); t.to_csv(OUT / "pagp_table_all.csv", index=False)
    big = t[t.workload.isin(["syn_large", "night_all", "day150_all", "fog_all"]) & t.config.isin(["seq", "omp10-guided", "metal"])]
    big.assign(median_ms=big.median_us / 1000).drop(columns="median_us").to_csv(OUT / "pagp_table.csv", index=False); print(big.assign(ms=big.median_us / 1000).round(2).to_string())
if __name__ == "__main__": run(); pagp_table()
