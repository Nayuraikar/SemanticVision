"""STEP 1 power (before any V4 scene exists). Inputs: RESCORED v3_2 (g22-g27, flipped ids, D27) rows ONLY, EXPLORATORY inputs. Thresholds theta=0.5, K=0.56, S=0.96 (PREREG_V4 section 3; derived from rescored v3_2 Std+Enh percentiles).
Scene-level paired differences of worst-case composite pass rate -> SD between scenes -> n scenes via one-sample t power on (|diff| - margin)/SD, alpha Holm-worst (0.05/10) and 0.05."""
import sys; sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent))
from lib4 import *
from statsmodels.stats.power import TTestPower
TH, K, S = 0.5, 0.56, 0.96; pw = TTestPower()
d = load_rows([("conf32", D4 / "data" / "rescored" / "v32" / "rows")]); d = d[d.n_pairs > 0]
t = cell_table(d, TH, K, S); W = method_cells(t, "pass_worst"); W = W.dropna(subset=["B1", "B6", "Enhanced", "Kuhn08", "random"])
rows = []
def nreq(eff, a, p):
    if eff <= 0.02: return np.nan
    return int(np.ceil(pw.solve_power(effect_size=eff, alpha=a, power=p, alternative="two-sided")))
for grp in ("PD", "TRI"):
    w = W[W.index.get_level_values("grp") == grp]; sc = w.index.get_level_values("scene")
    for a, b, margin in [("B1", "Enhanced", .10), ("B1", "Kuhn08", .10), ("B1", "random", .10), ("B1", "M&O10", .10), ("B6", "Enhanced", .10), ("B6", "Kuhn08", .10), ("B6", "random", .10), ("B6", "M&O10", .10), ("B1", "B6", .0), ("B1", "B6", -.15)]:
        diff = (w[a] - w[b]).groupby(sc).mean(); m = diff.mean(); sd = diff.std(ddof=1)
        # superiority: mean diff - margin > 0 ; B1-B6 rows: margin 0 -> superiority/ difference; margin -0.10 -> non-inferiority (diff > -0.10)
        eff = abs(m - margin) / sd if sd > 0 else np.inf
        rows.append(dict(group=grp, a=a, b=b, margin=margin, mean_diff=m, sd_scene=sd, n_scenes_obs=len(diff), eff=eff, **{f"N{int(p*100)}_a{al}": nreq(eff, al, p) for al in (0.05, 0.005) for p in (0.8, 0.9)}))
r = pd.DataFrame(rows); r.to_csv(D4 / "data" / "power_composite.csv", index=False); print(r.round(3).to_string(index=False))
# Kendall-axis matched-preservation contrasts: v3_2 rescored cannot test them (B1's Kendall lies outside every sweep range, R2_matched_PD.csv). Informational only, from RESCORED v3_3 N2 CIs (6 scenes); NOT used to choose N.
n2 = pd.read_csv(D4 / "data/rescored/v33_analysis/n2_matched.csv"); n2 = n2[(n2.axis == "kend") & n2.testable & (n2.regime == "HO") & (n2.stratum == "PD")]
k = []
for _, x in n2.iterrows():
    sd = (x.hi - x.lo) / (2 * 1.96) * np.sqrt(6); eff = abs(x["diff"]) / sd; k.append(dict(published=x.published, diff=x["diff"], sd_scene=sd, eff=eff, **{f"N{int(p*100)}": nreq(eff, 0.05, p) for p in (0.8, 0.9)}))
k = pd.DataFrame(k); k.to_csv(D4 / "data" / "power_kendall_axis.csv", index=False); print(k.round(3).to_string(index=False))
