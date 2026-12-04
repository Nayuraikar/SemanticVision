"""T1-T10 verdicts exactly as pre-registered (eval_v2/PREREG_V2_FROZEN.md section 8). usage: verdicts.py BEST_METHOD   -> results/verdicts_v2.csv"""
import sys, json, pathlib, glob, numpy as np, pandas as pd
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval_v2"))
from collect import collect
import stats2 as S
RES = ROOT / "eval_v2" / "results"
OBS_T = lambda d: d[(d.sev >= 0.5)]                                  # TEST observers: severity 0.5, 0.7, 1.0 (all kinds)
def v_t1(df, B):
    d = OBS_T(df[(df.split == "test") & (df.n_pairs > 0)]); out = []; wins = 0; cn = {"C2": "Standard v2", "C3": "Enhanced", "C4": "daltonise"}
    cmp = S.compare(d, [(B, c) for c in ("C2", "C3", "C4")], "R_M2", "T1")
    for _, r in cmp.iterrows():
        if r.get("n", 0) == 0: out.append(f"{cn[r.b]}: no data"); continue
        w = r["diff"] > 0 and r["ci_lo"] > 0 and r["p_holm"] < 0.05; wins += w; out.append(f"{cn[r.b]}: diff={r['diff']:.3f} CI[{r['ci_lo']:.3f},{r['ci_hi']:.3f}] holm_p={r['p_holm']:.3g} n={int(r['n'])} scenes={int(r['n_scenes'])} {'win' if w else 'no win'}")
    ncell = int(cmp.n.min()) if cmp.n.notna().all() else 0; nsc = int(cmp.n_scenes.min()) if "n_scenes" in cmp and cmp.n_scenes.notna().all() else 0
    v = "inconclusive" if (ncell < 10 or nsc < 4) else "held" if wins == 3 else "partly" if wins else "failed"
    return v, "; ".join(out), cmp
def v_t2(df, B, fuzz_ok=True):
    d = df[df.cond == B]; bad = int((d.tier1_changed > 0).sum()); return ("held" if bad == 0 and fuzz_ok else "failed"), f"cells with a Tier-1 change: {bad} of {len(d)} ({B}); fuzz test pass={fuzz_ok}; all splits"
def v_t3(df, B, fid):
    d = df[(df.split == "test") & (df.cond == B)]; c3 = df[(df.split == "test") & (df.cond == "C3")]
    m = d.F.mean(); p5 = float(np.percentile(d.F.dropna(), 5)); de = fid.get("de00_mean", np.nan); nr = d.nat_rate.mean(); dd = m - c3.F.mean() if len(c3) else np.nan
    ck = [m >= 0.90, p5 >= 0.85, (de <= 5.0) if not np.isnan(de) else False, nr <= 0.05, (dd >= -0.05) if not np.isnan(dd) else False]
    return ("held" if all(ck) else "partly" if sum(ck) == 4 else "failed"), f"SSIM mean {m:.3f} (>=0.90 {ck[0]}), p5 {p5:.3f} (>=0.85 {ck[1]}), pixel dE00 mean {de:.2f} (<=5 {ck[2]}), nat violation rate {nr:.3f} (<=0.05 {ck[3]}), SSIM minus Enhanced {dd:.3f} (>=-0.05 {ck[4]})"
def v_t4(df, B):
    d = OBS_T(df[(df.split == "test") & (df.n_pairs > 0)]); ok = []; txt = []
    for m in ("M2", "M3"):
        j = S.paired(d, B, "C0", f"R_{m}"); mean, lo, hi, n = S.boot_ci(j); ok.append(lo > 0); txt.append(f"gain vs C0 {m}: {mean:.3f} CI[{lo:.3f},{hi:.3f}]")
    sg = {m: np.sign(S.paired(d, B, "C3", f"R_{m}").d.mean()) for m in ("M1", "M2", "M3")}; same = sg["M2"] == sg["M1"] and sg["M3"] == sg["M1"]; txt.append(f"sign(B-Enhanced) M1/M2/M3 = {sg['M1']:+.0f}/{sg['M2']:+.0f}/{sg['M3']:+.0f}")
    return ("held" if all(ok) and same else "partly" if any(ok) else "failed"), "; ".join(txt)
def v_t5(pop, B):
    d = pop[pop.cond.isin([B, "C0"])]; g = d.pivot_table(index=["obs"], columns="cond", values="R_M3", aggfunc="mean"); g = g.dropna(); gain = g[B] - g["C0"]
    mean, p5, worst = float(gain.mean()), float(np.percentile(gain, 5)), float(gain.min()); ok = (mean > 0, p5 >= 0, worst >= -0.05)
    an = pop[(pop.cond.isin([B, "C0"])) & (pop["shift"].abs() > 2.5)].pivot_table(index="obs", columns="cond", values="R_M3").dropna(); ag = float((an[B] - an["C0"]).mean()) if len(an) else np.nan
    return ("held" if all(ok) else "partly" if ok[0] else "failed"), f"{len(gain)} observers: mean gain {mean:.3f}, p5 {p5:.3f}, worst {worst:.3f}; anomalous-shift subset ({len(an)}) mean {ag:.3f} (R under the true observer, M3)"
def v_t6(tk, B):
    d = tk[(tk.sim == "M3") & (tk.split == "test") & tk.cond.isin([B, "C0"])]; res = []; held = 0; inc = False
    for mn in ("template", "logistic", "cnn"):
        a = d[(d.model == mn) & (d.cond == B)].set_index(["scene", "cam", "kind", "sev"]); b = d[(d.model == mn) & (d.cond == "C0")].set_index(["scene", "cam", "kind", "sev"]); j = a.join(b, lsuffix="_B", rsuffix="_0", how="inner").dropna(subset=["auc_B", "auc_0"])
        if len(j) == 0: res.append(f"{mn}: no data"); inc = True; continue
        mid = b.acc2.mean(); ceil = max(b[f"acc{i}"].mean() for i in range(5)) > 0.95; diffs = [(j[f"acc{i}_B"] - j[f"acc{i}_0"]).mean() for i in range(5)]
        jj = pd.DataFrame(dict(d=(j.auc_B - j.auc_0).values, scene=j.index.get_level_values("scene").values)); mean, lo, hi, n = S.boot_ci(jj); ok = all(x > 0 for x in diffs) and lo > 0 and not ceil and 0.55 <= mid <= 0.85; held += ok; inc |= (ceil or not (0.55 <= mid <= 0.85))
        res.append(f"{mn}: C0 mid acc {mid:.2f}, per-level gains {[round(x, 3) for x in diffs]}, AUC gain {mean:.3f} CI[{lo:.3f},{hi:.3f}] {'ok' if ok else 'no'}")
    return ("inconclusive" if inc and held == 0 else "held" if held == 3 else "partly" if held else "failed"), "; ".join(res)
def v_t7(df, B):
    d = OBS_T(df[(df.split == "test") & df.kendall_sub.notna()]); m = d.groupby("cond").kendall_sub.mean(); sd = float(m.std()); out = []; ok = []
    for c in ("C3", "C2"):
        j = S.paired(d, B, c, "kendall_sub"); mean, lo, hi, n = S.boot_ci(j); ok.append(lo > 0); out.append(f"B-{c}: {mean:.3f} CI[{lo:.3f},{hi:.3f}] n={len(j)}")
    return ("inconclusive" if sd < 0.02 else "held" if all(ok) else "partly" if any(ok) else "failed"), f"{'; '.join(out)}; SD of condition means {sd:.3f} (non-saturated if >=0.02)"
def v_t8(abl):
    if abl is None or abl.empty: return "inconclusive", "no ablation rows"
    full = abl[abl.cond == "full"]; out = []; ok = 0; names = [c for c in abl.cond.unique() if c != "full"]
    for c in names:
        j = S.paired(abl, "full", c, "J_M1M2"); mean, lo, hi, n = S.boot_ci(j); ok += lo > 0; out.append(f"{c}: dJ={mean:.4f} CI[{lo:.4f},{hi:.4f}]")
    return ("held" if ok == len(names) else "partly" if ok else "failed"), "; ".join(out)
def v_t9(rob, illum, B):
    r = rob[(rob.cond == B) & rob.test.notna() & ~rob.test.isin(["nominal", "label_shuffle", "sev0_identity"]) & rob.gain_M2.notna()]
    nom = rob[(rob.cond == B) & (rob.test == "nominal")].gain_M2.mean(); per = r.groupby("test").gain_M2.mean(); share = float((per > 0).mean()); ret = float(per.mean() / nom) if nom else np.nan
    il = illum[illum.cond == B].gain_M2.mean() if illum is not None and len(illum) else np.nan; ok = (share >= 0.9, ret >= 0.7)
    return ("held" if all(ok) else "partly" if any(ok) else "failed"), f"nominal M2 gain {nom:.3f}; {len(per)} perturbation conditions, share with gain>0 {share:.2f}, mean retained {ret:.2f}; real illuminant re-render (relit) mean gain {il:.3f} (not part of the share)"
def v_t10(perf, B):
    d = perf[(perf.cond == B) & (perf.n_vis <= 100)]; p95 = float(np.percentile(d.t_med, 95)); return ("held" if p95 <= 1.0 else "failed"), f"p95 solve time {p95:.3f} s over {len(d)} cells (<=100 objects), Python offline, Apple M1 8 GB (labelled: not the app TypeScript)"
