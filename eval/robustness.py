"""Robustness for C0, C2, C3: display gamma 2.2 vs sRGB, brightness x0.8 / x1.2 (linear), small random object-colour perturbation (Oklab sigma 0.01, 10 seeds, applied after correction: APPROXIMATION of
'scene colour perturbation', since the app cannot be re-run offline), M1-vs-M2 mismatch (separated rate under each). Separated = dE00 >= 12 for confusable pairs."""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import numpy as np, pandas as pd
from objects import *; from metrics import *; from observers import Obs
OUT = ROOT / "eval" / "results"
def disp(kind):
    return {"nominal": lambda x: x, "gamma2.2": lambda x: np.clip(enc(x), 0, 1) ** 2.2, "bright0.8": lambda x: np.clip(x * 0.8, 0, 1), "bright1.2": lambda x: np.clip(x * 1.2, 0, 1)}[kind]
def run(scenes=("road", "city_street", "test", "industrial", "hospital", "railway"), kinds=("deutan", "protan"), sevs=(0.5, 0.7)):
    rows = []
    for sc in scenes:
        for k in kinds:
            for s in sevs:
                for cam in sorted(set(available(sc, k, s, "enhanced")) & set(available(sc, k, s, "standard"))):
                    E, S = Cell(sc, k, s, "enhanced", cam), Cell(sc, k, s, "standard", cam); P = confusable_pairs(E)
                    if not P: continue
                    i = np.array([p[0] for p in P]); j = np.array([p[1] for p in P])
                    for cond, med in (("C0_none", E.medA), ("C2_standard_v2", S.medD), ("C3_enhanced", E.medD)):
                        med = np.where(np.isnan(med), E.medA, med)
                        for model in ("M1", "M2"):
                            o = Obs(model, k, s)
                            for dn in ("nominal", "gamma2.2", "bright0.8", "bright1.2"):
                                f = disp(dn); d = de00(o(f(med[i])), o(f(med[j]))); rows.append(dict(scene=sc, kind=k, sev=s, cam=cam, cond=cond, model=model, test=dn, n=len(i), sep=float((d >= T_MAIN).mean())))
                            for seed in range(10):
                                rng = np.random.default_rng(seed); ok = oklab(med) + rng.normal(0, 0.01, med.shape); m2 = np.clip(oklab_to_lin(ok), 0, 1)
                                d = de00(o(m2[i]), o(m2[j])); rows.append(dict(scene=sc, kind=k, sev=s, cam=cam, cond=cond, model=model, test=f"perturb_s{seed}", n=len(i), sep=float((d >= T_MAIN).mean())))
    df = pd.DataFrame(rows); df.to_csv(OUT / "robustness_rows.csv", index=False)
    df["test_g"] = df.test.str.replace(r"_s\d+$", "", regex=True)
    g = df.groupby(["cond", "model", "test_g"], as_index=False).agg(sep=("sep", "mean"), n_cells=("sep", "size")); g.to_csv(OUT / "robustness.csv", index=False); print(g.pivot_table(index=["cond", "test_g"], columns="model", values="sep").round(3)); return g
if __name__ == "__main__": run()
