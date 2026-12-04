"""Classify each Enhanced-changed Tier 1 observation (a..e), recompute H2 three ways. READ-ONLY on eval/. Needs cells_changed.csv + _all_tier1_obs.json."""
import sys, pathlib, json, collections
ROOT = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / "eval")); D = pathlib.Path(__file__).parent
import numpy as np, pandas as pd
from objects import Cell
from colours import de00
TOL = 1.0; THIN_PX = 150; MIXED_STD = 0.15   # fixed here BEFORE looking at class counts: thin = <150 eroded px; mixed = mean-channel std of A in mask > 0.15 (linear)
ch = pd.read_csv(D / "cells_changed.csv"); allo = pd.DataFrame(json.load(open(D / "_all_tier1_obs.json")))
pre = {}   # purity per (scene,kind,sev,mode,cam,obj)
rows = []
for key, g in ch.groupby(["scene", "kind", "sev", "mode", "cam"]):
    scene, kind, sev, mode, cam = key; pe = "enhanced" if mode == "measurement" else "shipped-enhanced"; ps = "standard" if mode == "measurement" else "shipped-standard"
    E = Cell(scene, kind, sev, pe, cam); S = Cell(scene, kind, sev, ps, cam)
    for _, r in g.iterrows():
        k = E.names.index(r.obj_id); m = E.eroded == k + 1; npx = int(m.sum())
        a = E.A[m]; d = E.D[m]; std = float(a.std(0).mean()) if npx else np.nan
        frac = float((de00(a, d) > TOL).mean()) if npx else np.nan   # share of mask pixels that actually shift
        # twin: a non-Tier1 object with the same A colour and same D_enh colour (the mask shows that neighbour)
        twin = ""
        for j in E.vis:
            if j == k or E.tier1[j]: continue
            if de00(E.medA[k], E.medA[j]) < 1.0 and de00(E.medD[k], E.medD[j]) < 1.5: twin = E.names[j]; break
        rows.append(dict(key=f"{scene}|{kind}|{sev}|{mode}|{cam}|{r.obj_id}", eroded_px=npx, A_std=round(std, 3), shift_frac=round(frac, 3), twin_tier2=twin))
pur = pd.DataFrame(rows).set_index("key")
ch["key"] = ch.scene + "|" + ch.kind + "|" + ch.sev.astype(str) + "|" + ch["mode"] + "|" + ch.cam.astype(str) + "|" + ch.obj_id
ch = ch.join(pur, on="key")
meas = ch[ch["mode"] == "measurement"].set_index(["scene", "kind", "sev", "cam", "obj_id"])
def cls_of(r):
    enh = r.dE00_enh > TOL; std = r.dE00_std > TOL
    if not enh: return "n/a (only Standard changed)"
    if r.corr_tier1 and not r.eval_tier1: return "a: definition mismatch (corrector Tier 1, eval-side list not)"
    if r.eval_tier1 and not r.corr_tier1: return "a: definition mismatch (eval Tier 1, corrector not)"
    if std: return "d: Standard also changed it"
    if r["mode"] == "shipped":
        ix = (r.scene, r.kind, r.sev, r.cam, r.obj_id)
        if ix not in meas.index or meas.loc[ix].dE00_enh <= TOL: return "c: lighting/readback (shipped only)"
    if r.eroded_px < THIN_PX or r.A_std > MIXED_STD or bool(r.twin_tier2): return "c: readback (thin/mixed mask or colour twin of a Tier 2 object)"
    return "b: real corrector change"
ch["class"] = ch.apply(cls_of, axis=1)
ch.drop(columns=["key"]).to_csv(D / "classification.csv", index=False)
print(ch["class"].value_counts())
# per class / per scene
enh = ch[ch.dE00_enh > TOL]
print(pd.crosstab(enh.cls, enh["class"].str[0]))
print(pd.crosstab(enh.scene, enh["class"].str[0]))
# H2 recompute per cell: cells = measurement mode, kind in all, tier1 per eval list; three ways
def h2(mode, scenes, label):
    cells = allo[(allo["mode"] == mode) & allo.scene.isin(scenes)].groupby(["scene", "kind", "sev", "cam"]).size().index
    out = {}
    for way in ("registered", "excl_a_c", "only_b"):
        zero = 0; counts = []
        for c in cells:
            e = enh[(enh.scene == c[0]) & (enh.kind == c[1]) & (enh.sev == c[2]) & (enh.cam == c[3]) & (enh["mode"] == mode)]
            if way == "registered": e = e[e.eval_tier1]
            elif way == "excl_a_c": e = e[~e["class"].str.startswith(("a", "c"))]
            else: e = e[e["class"].str.startswith("b")]
            counts.append(len(e)); zero += len(e) == 0
        out[way] = (len(cells), round(zero / len(cells), 3), round(float(np.mean(counts)), 2), int(max(counts)))
    print(label, out); return out
res = {}
for mode in ("measurement", "shipped"):
    for lab, sc in (("all", set(allo.scene)), ("test", {"hospital", "railway", "city_street"}), ("dev", {"road", "industrial"})):
        res[f"{mode}_{lab}"] = h2(mode, sc, f"{mode}/{lab}")
json.dump(res, open(D / "h2_recompute.json", "w"), indent=1)
# enhanced vs standard mean count (eval list) for reference
for mode in ("measurement", "shipped"):
    for lab, sc in (("dev", {"road", "industrial"}), ("test", {"hospital", "railway", "city_street"})):
        a = allo[(allo["mode"] == mode) & allo.scene.isin(sc) & allo.eval_t1]; g = a.groupby(["scene", "kind", "sev", "cam"])
        print(mode, lab, "mean changed per cell Std %.2f Enh %.2f" % (g.apply(lambda x: (x.dS > TOL).sum()).mean(), g.apply(lambda x: (x.dE > TOL).sum()).mean()))
