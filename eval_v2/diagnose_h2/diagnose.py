"""READ-ONLY H2 diagnosis from stored eval/data cells. Writes cells_changed.csv, classification.csv. Never edits eval/."""
import sys, pathlib, re, json, csv, collections
ROOT = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / "eval"))
import numpy as np
from objects import Cell, available, tier1 as eval_tier1, EMERGENCY, DATA
from colours import de00, oklab, lch_ok, hue_apart
TOL = 1.0   # dE00 on eroded per-object median (same as eval/metrics.py CHANGE_DE)
DEV = {"road", "industrial"}; TEST = {"hospital", "railway", "city_street"}
def corr_tier1(l):
    """port of viewer/src/live/paletteCorrectorEnhanced.ts:36 isTier1 with the corrector's inputs: lamp (paletteApplyV2.ts:39: role status_indicator or
    sim/scope.ts:6 class light|indicator + tag signal|hazard), role wayfinding, EMERGENCY on cls = noun ?? class (paletteApplyV2.ts:46; NOT class+noun)"""
    cls = l.get("noun") or l.get("class") or ""
    lamp = l.get("role") == "status_indicator" or (l.get("class") in ("light", "indicator") and any(t in ("signal", "hazard") for t in l.get("task_tags", [])))
    return bool(lamp or l.get("role") == "wayfinding" or EMERGENCY.search(cls))
def hue_deg(rgb): return float(lch_ok(np.asarray(rgb)[None])[2][0])
rows = []; allobj = []
for scene in sorted(p.name for p in DATA.iterdir() if p.is_dir()):
    for kd in sorted((DATA / scene).iterdir()):
        m = re.match(r"(deutan|protan|tritan)([0-9.]+)$", kd.name)
        if not m or float(m.group(2)) == 0: continue
        kind, sev = m.group(1), float(m.group(2))
        for mode, ps, pe in (("measurement", "standard", "enhanced"), ("shipped", "shipped-standard", "shipped-enhanced")):
            cams = sorted(set(available(scene, kind, sev, ps)) & set(available(scene, kind, sev, pe)))
            for cam in cams:
                try: S = Cell(scene, kind, sev, ps, cam); E = Cell(scene, kind, sev, pe, cam)
                except Exception as ex: print("skip", scene, kind, sev, mode, cam, ex); continue
                if S.names != E.names: print("order differs", scene, kind, sev, cam); continue
                for k in E.vis:
                    lab = E.labels[k]; et = bool(E.tier1[k]); ct = corr_tier1(lab)
                    if not (et or ct): continue
                    dS = float(de00(S.medA[k], S.medD[k])) if not np.isnan(S.medA[k, 0]) else np.nan
                    dE = float(de00(E.medA[k], E.medD[k]))
                    allobj.append(dict(scene=scene, split="dev" if scene in DEV else "test" if scene in TEST else "sanity", kind=kind, sev=sev, mode=mode, cam=cam, obj=E.names[k],
                        eval_t1=et, corr_t1=ct, dS=dS, dE=dE))
                    if dS > TOL or dE > TOL:
                        hA = hue_deg(E.medA[k]); hE = hue_deg(E.medD[k]); hS = hue_deg(S.medD[k])
                        rows.append(dict(scene=scene, split=allobj[-1]["split"], kind=kind, sev=sev, mode=mode, cam=cam, obj_id=E.names[k], name=lab.get("noun", ""), cls=lab.get("class", ""),
                            role=lab.get("role", ""), state=lab.get("state", ""), tags="|".join(lab.get("task_tags", [])),
                            A_srgb=list((E.medA[k] ** (1/2.4) * 255).round().astype(int)), D_std_srgb=list((np.clip(S.medD[k], 0, 1) ** (1/2.4) * 255).round().astype(int)),
                            D_enh_srgb=list((np.clip(E.medD[k], 0, 1) ** (1/2.4) * 255).round().astype(int)),
                            dE00_std=round(dS, 2), dE00_enh=round(dE, 2), hue_shift_std=round(float(hue_apart(hA, hS)), 1), hue_shift_enh=round(float(hue_apart(hA, hE)), 1),
                            eval_tier1=et, corr_tier1=ct, tol=TOL))
print(len(allobj), "tier-1 object observations;", len(rows), "changed rows")
def w(path, rs):
    if not rs: path.write_text(""); return
    with open(path, "w", newline="") as f: wr = csv.DictWriter(f, fieldnames=list(rs[0])); wr.writeheader(); wr.writerows(rs)
D = pathlib.Path(__file__).parent
w(D / "cells_changed.csv", rows)
json.dump(allobj, open(D / "_all_tier1_obs.json", "w"))
