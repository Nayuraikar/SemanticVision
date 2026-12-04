"""(1) Illuminant grid: 5 colour temperatures x 3 intensities. DIAGONAL-GAIN APPROXIMATION (not a re-render): per-channel linear-sRGB gains applied to object median colours of the
original and of each condition's corrected output; correction is NOT recomputed under the new light (it is the corrector's output for the nominal scene, relit).
  gains(CCT) = linear-sRGB of the Planckian-locus chromaticity (colour.CCT_to_xy, Kang 2002 method) at Y=1, divided by that of D65, then scaled so max channel = 1 (so no clipping), times intensity.
  CCT in {2700, 4000, 5000, 6500, 8000} K, intensity in {0.4, 0.7, 1.0}; (6500 K, 1.0) is the closest-to-nominal cell (6500 K != D65 exactly, so not identity). Grid values are my choice, not from a paper.
  Reported per condition/model/grid point: confusable pairs recomputed under the relit ORIGINAL (n, overlap with nominal pairs), separated rate (dE00>=T_MAIN, observer model) on the nominal pairs,
  flip rate (nominal-separated pairs that become unseparated), Tier-1 changed count (dE00(relit A, relit C) > 1), accessibility metrics (nb_gain, distinguishable_colours, confusion_area).
(2) Layered local-contrast difference, INSPIRED BY kim2024localcontrast (layered-difference representation idea); NOT a reimplementation of that paper's loss (I have not read its definition):
  luminance Y (linear), Gaussian layers sigma in {1,2,4,8} px, band_s = layer_{s-1} - layer_s (layer_0 = Y). Per band: ldr_diff_s = mean|band_s(D)-band_s(A)| / mean|band_s(A)|, ratio_s = mean|band_s(D)| / mean|band_s(A)|,
  reversal_s = share of pixels with |band_s(A)| > 0.01*Y-range where sign(band_s(D)) != sign(band_s(A)). Summary: ldr_diff (mean over bands), ratio (mean), reversal (mean).
  Conditions: C2, C3, C4, C5, C6_s0, A7 (flat supplied priority ablation). Lower ldr_diff/reversal and ratio near 1 = local contrast preserved. Descriptive only."""
import sys, pathlib, copy, time; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import numpy as np, pandas as pd, colour
from scipy.ndimage import gaussian_filter
from objects import *; from metrics import *; from observers import Obs
from conditions import daltonise, c5_optimise, c6_random
from addendum import c7_colours
OUT = ROOT / "eval" / "results"
CCTS = [2700, 4000, 5000, 6500, 8000]; INTS = [0.4, 0.7, 1.0]; SCENES = ("road", "city_street", "test", "industrial", "hospital", "railway")
def lin_rgb_of_xy(xy):
    XYZ = colour.xy_to_XYZ(xy); return colour.XYZ_to_RGB(XYZ, "sRGB", apply_cctf_encoding=False)
def gains(cct, inten):
    g = lin_rgb_of_xy(colour.CCT_to_xy(cct, method="Kang 2002")) / lin_rgb_of_xy(colour.CCS_ILLUMINANTS["CIE 1931 2 Degree Standard Observer"]["D65"])
    g = np.clip(g, 1e-3, None); return g / g.max() * inten
def illuminant(scenes=SCENES, kinds=("deutan", "protan", "tritan"), sevs=(0.5, 0.7)):
    rows = []
    for sc in scenes:
        for k in kinds:
            for s in sevs:
                for cam in sorted(set(available(sc, k, s, "enhanced")) & set(available(sc, k, s, "standard"))):
                    E, S = Cell(sc, k, s, "enhanced", cam), Cell(sc, k, s, "standard", cam); P0 = confusable_pairs(E)
                    if not P0: continue
                    nomset = {(a, b) for a, b, _ in P0}; i = np.array([p[0] for p in P0]); j = np.array([p[1] for p in P0])
                    conds = {"C0_none": E.medA, "C2_standard_v2": S.medD, "C3_enhanced": E.medD, "A7_flat_supplied_priority": c7_colours(E, S)}
                    for cond in conds: conds[cond] = np.where(np.isnan(conds[cond]), E.medA, conds[cond])
                    for cct in CCTS:
                        for it in INTS:
                            g = gains(cct, it); R = copy.copy(E); R.medA = np.clip(E.medA * g, 0, 1); Pr = confusable_pairs(R); rset = {(a, b) for a, b, _ in Pr}
                            for cond, med in conds.items():
                                mr = np.clip(med * g, 0, 1); t1 = [q for q in E.vis if E.tier1[q]]
                                t1ch = int(sum(de00(R.medA[q], mr[q]) > CHANGE_DE for q in t1))
                                for model in ("M1", "M2"):
                                    o = Obs(model, k, s); dn = de00(o(med[i]), o(med[j])); dr = de00(o(mr[i]), o(mr[j])); sepn, sepr = dn >= T_MAIN, dr >= T_MAIN
                                    r = dict(scene=sc, kind=k, sev=s, cam=cam, cond=cond, model=model, cct=cct, intensity=it, n_pairs_nominal=len(P0), n_pairs_relit=len(Pr), pairs_overlap=len(nomset & rset) / max(len(nomset), 1),
                                             sep_nominal=float(sepn.mean()), sep_relit=float(sepr.mean()), flip=float((sepn & ~sepr).sum() / max(sepn.sum(), 1)) if sepn.any() else np.nan, tier1_changed_relit=t1ch, n_tier1=len(t1))
                                    a = accessibility(R, mr, model); r.update({x: a.get(x) for x in ("nb_gain", "distinguishable_colours", "confusion_area")}); rows.append(r)
    df = pd.DataFrame(rows); df.to_csv(OUT / "illuminant_grid_rows.csv", index=False)
    g = df.groupby(["cond", "model", "cct", "intensity"], as_index=False).agg(sep_relit=("sep_relit", "mean"), sep_nominal=("sep_nominal", "mean"), flip=("flip", "mean"), n_pairs_relit=("n_pairs_relit", "mean"),
        n_pairs_nominal=("n_pairs_nominal", "mean"), pairs_overlap=("pairs_overlap", "mean"), tier1_changed_relit=("tier1_changed_relit", "mean"), nb_gain=("nb_gain", "mean"), distinguishable_colours=("distinguishable_colours", "mean"),
        confusion_area=("confusion_area", "mean"), n_cells=("sep_relit", "size"))
    g.to_csv(OUT / "illuminant_grid.csv", index=False); print(g[g.model == "M2"].pivot_table(index=["cct", "intensity"], columns="cond", values="sep_relit").round(3).to_string()); return df
def layers(Y, sig=(1, 2, 4, 8)):
    prev = Y; out = []
    for s in sig: cur = gaussian_filter(Y, s); out.append(prev - cur); prev = cur
    return out
def layered_contrast(A, D, sig=(1, 2, 4, 8)):
    Ya, Yd = A @ [0.2126, 0.7152, 0.0722], D @ [0.2126, 0.7152, 0.0722]; ba, bd = layers(Ya, sig), layers(Yd, sig); rng = max(Ya.max() - Ya.min(), 1e-6); r = {}
    for s, a, d in zip(sig, ba, bd):
        m = np.abs(a).mean() + 1e-12; mask = np.abs(a) > 0.01 * rng
        r[f"ldr_diff_s{s}"] = float(np.abs(d - a).mean() / m); r[f"ratio_s{s}"] = float(np.abs(d).mean() / m); r[f"reversal_s{s}"] = float((np.sign(d[mask]) != np.sign(a[mask])).mean()) if mask.any() else 0.0
    for q in ("ldr_diff", "ratio", "reversal"): r[q] = float(np.mean([r[f"{q}_s{s}"] for s in sig]))
    return r
def contrast(scenes=SCENES, kinds=("deutan", "protan", "tritan"), sevs=(0.5, 0.7)):
    rows = []
    for sc in scenes:
        for k in kinds:
            for s in sevs:
                for cam in sorted(set(available(sc, k, s, "enhanced")) & set(available(sc, k, s, "standard"))):
                    E, S = Cell(sc, k, s, "enhanced", cam), Cell(sc, k, s, "standard", cam); P = confusable_pairs(E)
                    imgs = {"C2_standard_v2": S.D, "C3_enhanced": E.D, "C4_daltonise": daltonise(E.A, k, s), "C6_random_s0": E.recoloured(c6_random(E, 0)), "A7_flat_supplied_priority": E.recoloured(c7_colours(E, S))}
                    imgs["C5_unconstrained"] = E.recoloured(c5_optimise(E, P)) if P else E.A
                    for cond, im in imgs.items(): rows.append(dict(scene=sc, kind=k, sev=s, cam=cam, cond=cond, **layered_contrast(E.A, im)))
    df = pd.DataFrame(rows); df.to_csv(OUT / "layered_contrast_rows.csv", index=False)
    g = df.groupby("cond")[["ldr_diff", "ratio", "reversal"]].agg(["mean", "std"]); g.to_csv(OUT / "layered_contrast.csv"); print(g.round(4).to_string()); return df
if __name__ == "__main__":
    which = sys.argv[1:] or ["contrast", "illuminant"]
    if "contrast" in which: contrast()
    if "illuminant" in which: illuminant()
