"""Pre-reg section 7 rule 1: rank headline metrics by the normalised shortfall of Enhanced (C3) on DEV scenes. shortfall = max(0, best_ref - E)/range for higher-better metrics (mirrored for
lower-better); metrics with a target (Tier 1 changed -> 0, unresolved -> 0) use distance to target / range. References: C0, C1, C2, C4 and baselines X1-X6 (NOT the oracle C5, NOT the random null C6,
NOT Track B). Range = max - min over those conditions and C3. Written to results/weakness_ranking.csv BEFORE any Track B method is run."""
import sys, pathlib, numpy as np, pandas as pd
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval_v2"))
from collect import collect
import splits
REFS = ["C0", "C1", "C2", "C4", "X1", "X2", "X3", "X4", "X5", "X6"]
METRICS = [  # name, column, higher_better, target
 ("robust_rate_M2", "R_M2", True, None), ("robust_rate_all3", "R_all", True, None), ("neighbour_dE_gain_M2", "gain_M2", True, None), ("kendall_confusable_subset", "kendall_sub", True, None),
 ("SSIM_A_D", "F", True, None), ("SCIELAB_A_D", "fid_scielab", False, None), ("tier1_changed_share", "tier1_share", False, 0.0), ("unresolved_rate", "unresolved_rate", False, 0.0),
 ("task_AUC_mean3models", "auc", True, None), ("worst_lamp_pair_dE00", "lamp_de_min", True, None), ("solve_time_s", "solve_s", False, None)]
def main():
    rows = pd.concat([collect(t) for t in ("trackA_dev_heavy", "base_dev")], ignore_index=True); rows = rows[rows.scene.isin(splits.DEV)]
    tk = pd.concat([collect(t) for t in ("task_dev",)], ignore_index=True); tk = tk[(tk.sim == "M3")]
    out = []
    for name, col, hb, tgt in METRICS:
        if col == "auc":
            if tk.empty: continue
            g = tk.groupby("cond")[col].mean()
        else:
            if col not in rows or rows[col].dropna().empty: continue
            d = rows[rows.n_pairs > 0] if col in ("R_M2", "R_all", "gain_M2", "kendall_sub", "unresolved_rate") else rows
            g = d.groupby("cond")[col].mean()
        if "C3" not in g.index: continue
        refs = g[[c for c in REFS if c in g.index]]; pool = pd.concat([refs, g[["C3"]]]); rng = float(pool.max() - pool.min()) or 1.0; E = float(g["C3"])
        if tgt is not None: sf = abs(E - tgt) / rng; ref_name, ref = f"target={tgt}", tgt
        else:
            ref_name = refs.idxmax() if hb else refs.idxmin(); ref = float(refs.max() if hb else refs.min()); sf = max(0.0, (ref - E) / rng if hb else (E - ref) / rng)
        out.append(dict(metric=name, column=col, higher_better=hb, enhanced=E, reference=ref, reference_name=ref_name, range=rng, shortfall=sf))
    o = pd.DataFrame(out).sort_values("shortfall", ascending=False); o["rank"] = range(1, len(o) + 1); o["is_loop_target"] = o["rank"] <= 5
    o.to_csv(ROOT / "eval_v2" / "results" / "weakness_ranking.csv", index=False); print(o.round(3).to_string())
if __name__ == "__main__": main()
