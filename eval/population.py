"""Phase 4 population: 200 synthetic observers (seed 20261203). Corrector output = the nominal grid observer's capture (nearest severity in {0.3,0.5,0.7,1.0});
scoring under the TRUE observer (M2 with the observer's own severity and cone-shift), which the corrector never saw. Conditions C0, C2, C3 (images exist only for these)."""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import numpy as np, pandas as pd
from objects import *; from metrics import *; from observers import Obs, population
OUT = ROOT / "eval" / "results"
def pop_eval(scenes=("road", "city_street", "test", "industrial", "hospital", "railway")):
    pops = population(); rows = []; cache = {}
    for p in pops:
        true = Obs("M2", p["kind"], p["severity"], p["shift_nm"])
        for sc in scenes:
            for cam in (0, 60, 120, 180, 240, 300):
                key = (sc, p["kind"], p["grid"], cam)
                if key not in cache:
                    try: cache[key] = (Cell(sc, p["kind"], p["grid"], "enhanced", cam), Cell(sc, p["kind"], p["grid"], "standard", cam))
                    except Exception: cache[key] = None
                if cache[key] is None: continue
                E, S = cache[key]; P = pairs_near(E)
                if not P: continue
                i = np.array([x[0] for x in P]); j = np.array([x[1] for x in P]); typ = de00(E.medA[i], E.medA[j])
                conf = (typ >= 10) & (de00(true(E.medA[i]), true(E.medA[j])) < T_MAIN)
                if not conf.any(): continue
                i, j = i[conf], j[conf]; v = E.vis; iu = np.triu_indices(len(v), 1)
                for cond, med in (("C0_none", E.medA), ("C2_standard_v2", S.medD), ("C3_enhanced", E.medD)):
                    med = np.where(np.isnan(med), E.medA, med); d = de00(true(med[i]), true(med[j]))
                    a = de00(E.medA[v][iu[0]], E.medA[v][iu[1]]); c = de00(true(med[v][iu[0]]), true(med[v][iu[1]]))
                    rows.append(dict(obs=p["id"], kind=p["kind"], severity=p["severity"], shift_nm=p["shift_nm"], grid=p["grid"], scene=sc, cam=cam, cond=cond, n_pairs=int(conf.sum()),
                                     sep=float((d >= T_MAIN).mean()), de_mean=float(d.mean()), spearman=float(ss.spearmanr(a, c)[0]) if len(v) > 3 else np.nan))
    df = pd.DataFrame(rows); df.to_csv(OUT / "population_rows.csv", index=False)
    if df.empty: return df
    per = df.groupby(["obs", "cond"], as_index=False).agg(sep=("sep", "mean"), spearman=("spearman", "mean"), de_mean=("de_mean", "mean"))
    summ = per.groupby("cond").agg(sep_mean=("sep", "mean"), sep_p5=("sep", lambda x: np.percentile(x, 5)), sep_worst=("sep", "min"), spearman_mean=("spearman", "mean"), spearman_p5=("spearman", lambda x: np.nanpercentile(x, 5)),
                                   spearman_worst=("spearman", "min"), n_obs=("obs", "nunique"))
    summ.to_csv(OUT / "population.csv"); print(summ.round(3)); return summ
if __name__ == "__main__": pop_eval()
