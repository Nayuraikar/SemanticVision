"""EXPLORATORY-EXTERNAL, n = 1 scene (PREREG_V3_3_EXT 4-5). Same definitions as v3_2/analysis_v32 R1 (lib32.prep/cellvals/METHODS, R_HO, R_cc as ratio of group means vs the scene's own random reference, composite),
plus composite WITHOUT the Tier-1 component, per-camera ranges, pairs per view, and the side-by-side with g22-g27 (v3_2/data/conf32/R1_*.csv). No CIs (one scene). usage: analysis_ext.py"""
import sys, pathlib, numpy as np, pandas as pd, glob, json
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]; sys.path.insert(0, str(ROOT / "docs/final_eval_v3/v3_2/code"))
import lib32 as L
EXT = ROOT / "docs/final_eval_v3/v3_3_ext"; CONF = ROOT / "docs/final_eval_v3/v3_2/data/conf32"; LAB = "EXPLORATORY-EXTERNAL (n = 1 scene)"
r = []
for f in sorted(glob.glob(str(EXT / "data/rows/ext__*.json"))): r += json.load(open(f))
raw = pd.DataFrame(r); allc = raw[raw.get("error", pd.Series(index=raw.index, dtype=object)).isna()] if "error" in raw else raw
print(LAB, "rows", len(raw), "errors", int(raw["error"].notna().sum()) if "error" in raw else 0)
pairs = allc[allc.cond == "C0"].groupby(["cam", "kind", "sev"]).n_pairs.first().unstack(["kind", "sev"]); print("confusable (movable) pairs per camera x observer:\n", pairs.to_string()); pairs.to_csv(EXT / "data/pairs_per_view.csv")
low = [(int(c), k, s, int(v)) for (c, k, s), v in allc[allc.cond == "C0"].groupby(["cam", "kind", "sev"]).n_pairs.first().items() if v < 20]; print("LOW-INFORMATION views (< 20 pairs; kept):", low)
d0 = L.load.__wrapped__ if hasattr(L.load, "__wrapped__") else None
d = raw[raw.n_pairs > 0].copy()
out = []
for stratum in L.STRATA:
    p = L.prep(d, stratum); p["comp_no_t1"] = (((p.R_S_BRE + p.R_S_VIE) / 2 if stratum == "PD" else np.minimum(p.R_S_BRE, p.R_M2)) >= 0.5).astype(float) * ((p.viol_nat == 0) & (p.kendall_sub >= 0.5) & (p.F >= 0.95))
    W = {m: L.cellvals(p, c, ("sep", "kend", "ssim", "dE", "t1", "comp", "comp_no_t1")) for m, c in L.METHODS.items() if not (m == "err_shift" and stratum != "PD")}
    idx = None
    for t in W.values(): idx = t.index if idx is None else idx.intersection(t.index)
    W = {m: t.loc[idx] for m, t in W.items()}; rand = W["random"]["sep"].mean(); n = len(idx)
    for m, t in W.items():
        percam = t.groupby(level=["kind", "sev"]).mean(); row = dict(label=LAB, stratum=stratum, method=m, n_cells=n, n_cams=percam.shape[0], R=t.sep.mean(), R_rand=rand, Rcc=(t.sep.mean() - rand) / (1 - rand))
        for c, nm in (("sep", "R"), ("kend", "kendall"), ("ssim", "ssim"), ("dE", "dE_orig"), ("comp", "composite"), ("comp_no_t1", "composite_noT1")):
            row[nm] = t[c].mean(); row[f"{nm}_cam_min"] = percam[c].min(); row[f"{nm}_cam_max"] = percam[c].max()
        pr = percam["sep"].map(lambda x: (x - percam.index.map(lambda _: 0)[0])) if False else None
        row["Rcc_cam_min"] = ((percam.sep - W["random"].groupby(level=["kind", "sev"]).mean().sep) / (1 - W["random"].groupby(level=["kind", "sev"]).mean().sep)).min(); row["Rcc_cam_max"] = ((percam.sep - W["random"].groupby(level=["kind", "sev"]).mean().sep) / (1 - W["random"].groupby(level=["kind", "sev"]).mean().sep)).max()
        row["tier1"] = "not evaluated"; out.append(row)
res = pd.DataFrame(out); res.to_csv(EXT / "data/ext_R1_percam.csv", index=False)
pd.set_option("display.width", 250); pd.set_option("display.max_columns", 50)
cs = {s: pd.read_csv(CONF / f"R1_{s}.csv").set_index("method") for s in L.STRATA}
rows = []
for s in L.STRATA:
    e = res[res.stratum == s].set_index("method")
    for m in e.index:
        if m not in cs[s].index: continue
        g = cs[s].loc[m]; row = dict(stratum=s, method=m)
        for ex, gn in (("R", "R"), ("Rcc", "Rcc"), ("kendall", "kendall"), ("ssim", "ssim"), ("dE_orig", "dE_orig"), ("composite", "composite")): row[f"{ex}_ext"] = e.loc[m, ex]; row[f"{ex}_g22-27"] = g[gn]
        row["composite_noT1_ext"] = e.loc[m, "composite_noT1"]; rows.append(row)
cmp_ = pd.DataFrame(rows); cmp_.to_csv(EXT / "data/ext_vs_g22_27.csv", index=False)
for s in L.STRATA:
    c = cmp_[cmp_.stratum == s].set_index("method"); print(f"\n=== {s} ({LAB}) vs g22-g27; per-camera ranges below"); print(c.drop(columns="stratum").round(3).to_string())
    e = res[res.stratum == s].set_index("method"); print("ranges [min,max] over the observer cells of the stratum (ONLY camera 0 has confusable pairs, so these are ranges over observers within one view):")
    for m in [x for x in ("identity", "random", "Standard", "Enhanced", "Kuhn08", "M&O10", "err_shift", "hue_rot", "B1", "B3", "B6") if x in e.index]:
        x = e.loc[m]; print(f"  {m:9s} R [{x.R_cam_min:.2f},{x.R_cam_max:.2f}]  Rcc [{x.Rcc_cam_min:.2f},{x.Rcc_cam_max:.2f}]  kendall [{x.kendall_cam_min:.2f},{x.kendall_cam_max:.2f}]  ssim [{x.ssim_cam_min:.3f},{x.ssim_cam_max:.3f}]  dE [{x.dE_orig_cam_min:.1f},{x.dE_orig_cam_max:.1f}]  comp [{x.composite_cam_min:.2f},{x.composite_cam_max:.2f}] compNoT1 [{x.composite_noT1_cam_min:.2f},{x.composite_noT1_cam_max:.2f}]")
    print("direction vs g22-g27 (sign of method-Enhanced and method-random):")
    for m in [x for x in ("Standard", "Kuhn08", "M&O10", "err_shift", "hue_rot", "B1", "B3", "B6") if x in c.index]:
        sg = lambda a, b, col: ("+" if a - b > 0 else "-" if a - b < 0 else "0")
        out_ = []
        for col in ("R", "kendall", "ssim", "dE_orig", "composite"):
            cx = {k: c.loc[k, f"{col}_ext"] for k in (m, "Enhanced", "random")}; cg = {k: c.loc[k, f"{col}_g22-27"] for k in (m, "Enhanced", "random")}
            a = (sg(cx[m], cx["Enhanced"], col), sg(cx[m], cx["random"], col)); b = (sg(cg[m], cg["Enhanced"], col), sg(cg[m], cg["random"], col)); out_.append(f"{col}:{'AGREE' if a == b else 'DIFFER'}(ext {a[0]}{a[1]} / g {b[0]}{b[1]})")
        print(f"  {m:9s}", "  ".join(out_))

print("\n=== ALL SIX CAMERAS, pair-independent metrics (low-information cameras kept; R undefined where 0 pairs). mean over the 6 observers per camera ===")
al = raw.copy(); al["cm"] = al.cond.map({c: m for m, cs_ in L.METHODS.items() for c in cs_})
for m in ("identity", "random", "Standard", "Enhanced", "Kuhn08", "M&O10", "hue_rot", "B1", "B3", "B6"):
    x = al[al.cm == m].groupby("cam")[["F", "de_orig_all", "kendall_sub", "n_vis"]].mean(); print(f"  {m:9s} ssim by cam {x.F.round(3).tolist()}  dE_orig by cam {x.de_orig_all.round(1).tolist()}  kendall by cam {x.kendall_sub.round(2).tolist()}")
print("  visible objects per camera:", al[al.cond == "C0"].groupby("cam").n_vis.mean().tolist(), " confusable pairs per camera (mean over observers):", al[al.cond == "C0"].groupby("cam").n_pairs.mean().round(1).tolist())
al[["cam", "kind", "sev", "cond", "n_vis", "n_pairs", "F", "de_orig_all", "kendall_sub"]].to_csv(EXT / "data/ext_all_cameras_pairindependent.csv", index=False)
