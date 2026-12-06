"""Old (misaligned masks) vs rescored side-by-side for v3_2 (R1, R3, R4) and v3_3 (N1-N3 verdicts, n3 ratios) -> RESCORE_REPORT tables (csv + markdown fragments)."""
import sys, json, pathlib, numpy as np, pandas as pd
HERE = pathlib.Path(__file__).resolve().parent; D4 = HERE.parent; V3 = HERE.parents[1] / "final_eval_v3"; RES = D4 / "data" / "rescored"; out = []
def say(s=""): out.append(s); print(s)
pd.set_option("display.width", 250)
say("# RESCORE_REPORT (D27). OLD = measured on misaligned masks (id buffer flipped vs A). NEW = EXPLORATORY-RESCORED (flipped-ids loader; same scoring code, same seeds; data already seen).\n")
# ---- v3_2
for st in ("PD", "TRI_S_BRE", "TRI_M2"):
    o = pd.read_csv(V3 / "v3_2/data/conf32" / f"R1_{st}.csv"); n = pd.read_csv(RES / "v32root/data/conf32" / f"R1_{st}.csv"); m = o.merge(n, on="method", suffixes=("_old", "_new"))
    cols = ["n", "R", "R_rand", "Rcc", "composite", "kendall", "ssim", "dE_orig", "tier1"]; t = m[["method"] + [f"{c}_{s}" for c in cols for s in ("old", "new")]]; t.to_csv(D4 / "data" / f"rescore_v32_R1_{st}.csv", index=False)
    say(f"## v3_2 R1 stratum {st} (R=held-out R; Rcc=R_cc with 95% scene-cluster CI in the csv)"); say(t.round(3).to_string(index=False)); say()
for f in ("R3_transfer", "R4_contrasts_PD"):
    o = pd.read_csv(V3 / "v3_2/data/conf32" / f"{f}.csv"); n = pd.read_csv(RES / "v32root/data/conf32" / f"{f}.csv"); say(f"## v3_2 {f}: OLD"); say(o.round(3).to_string(index=False)); say(f"\nNEW"); say(n.round(3).to_string(index=False)); say()
for st in ("PD", "TRI_S_BRE", "TRI_M2"):
    o = pd.read_csv(V3 / "v3_2/data/conf32" / f"R1_V2_{st}.csv"); n = pd.read_csv(RES / "v32root/data/conf32" / f"R1_V2_{st}.csv"); say(f"## v3_2 V2 controls {st}: OLD"); say(o.round(3).to_string(index=False)); say("NEW"); say(n.round(3).to_string(index=False)); say()
# ---- v3_3 verdicts
if (RES / "v33_analysis" / "verdicts.json").exists():
    o = json.load(open(V3 / "v3_3/data/analysis/verdicts.json")); n = json.load(open(RES / "v33_analysis/verdicts.json"))
    def flat(d, p=""):
        r = {}
        for k, v in d.items():
            if isinstance(v, dict): r.update(flat(v, p + k + "."))
            else: r[p + k] = v
        return r
    fo, fn = flat(o), flat(n); rows = [dict(key=k, old=fo.get(k), new=fn.get(k), flipped=(isinstance(fo.get(k), bool) and fo.get(k) != fn.get(k))) for k in sorted(set(fo) | set(fn))]
    t = pd.DataFrame(rows); t.to_csv(D4 / "data" / "rescore_v33_verdicts.csv", index=False); bools = t[t.old.map(lambda x: isinstance(x, bool))]
    say("## v3_3 boolean verdict keys: old vs new (all)"); say(bools.to_string(index=False)); say("\nFLIPPED: " + ", ".join(bools[bools.flipped].key.tolist()))
    for f in ("n3_ratios", "n1_methods"):
        try:
            o = pd.read_csv(V3 / "v3_3/data/analysis" / f"{f}.csv"); n = pd.read_csv(RES / "v33_analysis" / f"{f}.csv"); say(f"\n## {f} OLD"); say(o.round(3).to_string(index=False)); say("NEW"); say(n.round(3).to_string(index=False))
        except Exception as e: say(f"{f}: {e!r}")
(D4 / "RESCORE_REPORT.md").write_text("\n".join(out))
