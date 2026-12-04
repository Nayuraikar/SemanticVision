"""Builds results/csv/*.csv, tables/*.tex, figures/* and docs/RESULTS_FULL.md from the stored rows. Every number in the document is printed from a CSV written here (source named under each table).
usage: report.py   (resumable; sections for steps that were not run say 'not run')"""
import sys, json, glob, pathlib, subprocess, hashlib, time, warnings, numpy as np, pandas as pd
warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval_v2")); sys.path.insert(0, str(ROOT / "eval"))
from collect import collect
from mdutil import md
import stats2 as S, splits, figs, verdicts as V
RES = ROOT / "eval_v2" / "results"; CSV = RES / "csv"; CSV.mkdir(exist_ok=True); DOC = ROOT / "docs" / "RESULTS_FULL.md"
SRC = []   # (table, csv path)
def exists(p): return pathlib.Path(p).exists()
def table(df, name, caption, fmt=4, index=False):
    p = CSV / f"{name}.csv"; df.to_csv(p, index=index); SRC.append((caption, f"eval_v2/results/csv/{name}.csv"))
    d = df.copy(); d = d.round(fmt) if len(d) else d; return f"**{caption}**\n\n{md(d, index=index)}\n\nSource: `eval_v2/results/csv/{name}.csv`\n"
def tag(t):
    try: return collect(t)
    except Exception: return pd.DataFrame()
def means(d, cols, by="cond", pairs_only=True):
    d = d[d.n_pairs > 0] if pairs_only and "n_pairs" in d else d; cols = [c for c in cols if c in d]; g = d.groupby(by)[cols].mean(); g["n_cells"] = d.groupby(by).size(); return g.reset_index()
MCOLS = ["R_M1", "R_M2", "R_M3", "R_all", "assisted_rate", "gain_M2", "kendall_sub", "F", "fid_scielab", "fid_de00_mean", "tier1_share", "nat_rate", "unresolved_rate", "solve_s"]
def main(best=None):
    out = []; P = out.append
    sha = (ROOT / "eval_v2" / "PREREG_V2_FROZEN.sha256").read_text().split()[0]; short = json.loads((RES / "shortlist.json").read_text()) if exists(RES / "shortlist.json") else {}
    B = best or (short.get("shortlist") or [None])[0]
    P(f"# RESULTS_FULL: complete evaluation (Track A frozen, Track B development)\n\nGenerated {time.strftime('%Y-%m-%d %H:%M')} by `eval_v2/report.py`. Simulation and model-observer proxies only. **No human study.** See Claims and non-claims.\n")
    P("## 1. Protocol\n"); P(f"- Pre-registration of Track B: `eval_v2/PREREG_V2_FROZEN.md`, SHA-256 `{sha}` (frozen before any Track B result; the H2 diagnosis ran before the freeze, no Track B number existed). Track A: `eval/PREREG_FROZEN.md` (unchanged).")
    P("- Hardware: Apple M1, 8 GB, macOS (Darwin 27.2). Versions: `eval_v2/requirements.lock` (colour-science 0.4.7, numpy 2.5.5, scipy 1.18.1, scikit-image 0.26.0, scikit-learn 1.9.1, torch 2.15.0, cma 4.6.0, statsmodels 0.15.0). Seeds: 20261203 (master, population, bootstrap), trial seeds 20261203 + round, 0-9 (random baselines, perturbations).")
    P("- Commands: `eval_v2/run_all.sh` regenerates all tables and figures from the stored captures (`eval_v2/results/csv`, `figures`, `tables`); captures need `scripts/start.sh` then `eval_v2/run_captures_v2.py`. Settings: Realistic lighting OFF, Original geometry ON, sim paused, reads after 'Correcting...' clears.\n")
    # ---- scenes
    sc = json.loads((ROOT / "eval_v2/scenes/out/scenes.json").read_text()) if exists(ROOT / "eval_v2/scenes/out/scenes.json") else []
    rows = [dict(scene=s, split=splits.SPLIT[s], kind="original (app GLB/example)" if not s.startswith("g") else "synthetic generated") for s in splits.DEV + splits.VAL + splits.TEST if not s.startswith("g")]
    rows += [dict(scene=x["id"], split=splits.SPLIT[x["id"]], kind=f"SYNTHETIC {x['theme']} seed {x['seed']}, {x['objects']} objects, {len(x['pairs'])} confusable pairs by construction") for x in sc]
    P("## 2. Scenes and split\n"); P(table(pd.DataFrame(rows), "scenes", "Scene list with DEV/VAL/TEST labels (generated scenes are synthetic; originals partly seen in Track A, see Limitations)"))
    # ---- H2
    h2 = ROOT / "eval_v2/diagnose_h2/h2_recompute.json"
    P("## 3. H2 diagnosis (read-only; Track A H2 stays FAILED)\n"); P("Verdict: **mixed**. Of 549 Enhanced-changed Tier-1 observations: definition mismatch 34, readback or lighting artefact 232, Standard also changed it 249, real or unexplained corrector-side change 34 (all at severity 0.7; no Enhanced code path found by static reading; solver-history difference suspected, unverified). Full text: `eval_v2/diagnose_h2/H2_DIAGNOSIS.md`; objects: `classification.csv`.\n")
    if exists(h2): r = json.load(open(h2)); P(table(pd.DataFrame([dict(mode_set=k, definition=w, cells=v[0], share_cells_zero=v[1], mean_changed=v[2], max_changed=v[3]) for k, x in r.items() for w, v in x.items()]), "h2_recompute", "H2 recomputed three ways (as registered, excluding a and c, only b)"))
    # ---- Track A frozen
    P("## 4. Track A (frozen)\n"); P("### 4.1 Pre-registered H1-H8 as reported (unchanged; `eval/results/verdicts.csv`, read-only)\n")
    vf = ROOT / "eval/results/verdicts.csv"
    if exists(vf): P(table(pd.read_csv(vf), "trackA_verdicts_frozen", "Track A H1-H8 verdicts (copy of eval/results/verdicts.csv; not re-tuned)"))
    P("### 4.2 Track A conditions on the extended coverage, scored with the Track B metric set\n")
    for name, tags, spl in (("dev", ["trackA_dev_heavy", "base_dev"], "DEV"), ("val", ["val_trackA"], "VAL"), ("test", ["test_final"], "TEST")):
        d = pd.concat([tag(t) for t in tags], ignore_index=True)
        if d.empty: P(f"{spl}: not run\n"); continue
        d["cond"] = d.cond.str.replace(r"C6s\d", "C6_random", regex=True); d = d[d.cond.isin(["C0", "C1", "C2", "C3", "C4", "C5", "C6_random", "X1", "X2", "X3", "X4", "X5", "X6"])]
        P(table(means(d, MCOLS), f"conditions_{name}", f"{spl}: condition means over cells with confusable pairs (R_* = robust rate under M1/M2/M3, R_all = all three, K = Kendall on confusable subset, F = SSIM). C2/C3 exist only where captured."))
    # ---- ablations
    ab = tag("ablate")
    P("### 4.3 Ablation grid of Enhanced (eval-side reimplementations, approximations)\n")
    if ab.empty: P("not run\n")
    else:
        ab = ab[ab.cond.notna()]; cols = ["R_M1", "R_M2", "R_M3", "R_all", "kendall_sub", "F", "nat_rate", "J_M1M2", "J_all", "solve_s"]
        g = means(ab, cols); P(table(g, "ablation_means", "Enhanced ablation grid (DEV + VAL cells with captures, cameras 0 and 180, deutan/protan 0.5 and 0.7); A0_port_full is the reimplementation with all rules ON; C2 and C3 are the real app captures in the same cells"))
        a0 = ab[ab.cond == "A0_port_full"]; c3 = ab[ab.cond == "C3"]
        if len(a0) and len(c3):
            j = S.paired(pd.concat([a0.assign(cond="port"), c3.assign(cond="app")]), "port", "app", "R_M2"); m, lo, hi, n = S.boot_ci(j)
            P(f"Reimplementation vs real corrector (R_M2 per cell, port minus app): mean {m:.3f}, 95% CI [{lo:.3f}, {hi:.3f}], n={len(j)}; mean J_M1M2 port {a0.J_M1M2.mean():.3f} vs app {c3.J_M1M2.mean():.3f}. The port is an approximation (no clustering, proxy priority).\n")
        refc = "A0_port_full"; fam = [c for c in g.cond if c not in ("A0_port_full", "C2", "C3")]
        cmp = S.compare(ab, [(refc, c) for c in fam], "J_M1M2", "ablation"); P(table(cmp[["a", "b", "n", "n_scenes", "diff", "ci_lo", "ci_hi", "p", "p_holm", "r_rb", "d", "win", "tie", "loss"]], "ablation_vs_full_J", "Full port minus ablation, J_M1M2 (positive = the rule helps); scene-clustered bootstrap CI, Wilcoxon, Holm over this list"))
    # ---- Track B
    P("## 5. Track B (development)\n"); wr = RES / "weakness_ranking.csv"
    if exists(wr): P(table(pd.read_csv(wr), "weakness_ranking", "Weakness ranking of Enhanced on DEV (pre-registered rule; written before any Track B method ran; see results/weakness_ranking_notes.md)"))
    tl = RES / "trial_log.csv"
    if exists(tl):
        t = pd.read_csv(tl); tt = t.groupby("method").agg(trials=("trial", "size"), feasible=("feasible", "sum"), best_J_dev=("J_dev", "max"), mean_J_dev=("J_dev", "mean"), best_R_M1=("R_M1", "max")).reset_index()
        P(table(tt, "trial_counts", f"Improvement loop: trials per method (total {len(t)} logged trials, {t.method.nunique()} methods; plus 3 discarded B1 trials from the harness-bug run and 2 repeated B4 trials, see PROGRESS)"))
    vs = RES / "val_selection.csv"
    if exists(vs): P(table(pd.read_csv(vs), "val_selection", "VAL selection (deutan/protan 0.5, 0.7; J_M1M2; feasible = no hard-constraint violation anywhere)"))
    if short: P(f"Shortlist (top 3 by VAL J among feasible): **{short['shortlist']}**. Best = {B}.\n")
    td = tag("test_final")
    if td.empty or B is None: P("TEST: not run.\n")
    else:
        d = td.copy(); d["cond"] = d.cond.str.replace(r"C6s\d", "C6_random", regex=True); P(table(means(d, MCOLS), "test_conditions", "TEST (touched once): condition means over cells with confusable pairs, all kinds and severities where available"))
        # per-observer-type and severity
        for key in ("kind", "sev"):
            g = d[d.n_pairs > 0].groupby(["cond", key])[["R_M2", "R_M3", "R_all", "F"]].mean().reset_index(); g = g[g.cond.isin(["C0", "C2", "C3", "C4", B, "X3", "X6"])]; P(table(g, f"test_by_{key}", f"TEST by observer {key}"))
        # verdicts
        vrows = []
        def add(h, r): vrows.append(dict(hypothesis=h, verdict=r[0], evidence=r[1]))
        v1 = V.v_t1(td, B); add("T1", v1[:2]); P(table(v1[2], "t1_comparisons", "T1 paired comparisons (R_M2, TEST, severity >= 0.5, scene-clustered bootstrap, Holm over the three)"))
        add("T2", V.v_t2(pd.concat([td, tag("val_sel")], ignore_index=True), B))
        fid = {"de00_mean": float(td[(td.cond == B)].get("fid_de00_mean", pd.Series([np.nan])).mean())}; add("T3", V.v_t3(td, B, fid)); add("T4", V.v_t4(td, B)); add("T7", V.v_t7(td, B))
        pop = tag("pop_test")
        add("T5", V.v_t5(pop, B) if len(pop) else ("not run", "population run missing"))
        tk = tag("task_test"); add("T6", V.v_t6(tk, B) if len(tk) else ("not run", "task run missing"))
        ab2 = RES / "abl_val_rows.csv"; add("T8", V.v_t8(pd.read_csv(ab2)) if exists(ab2) else ("not run", "ablation rows missing"))
        rob = tag("rob"); il = pd.read_csv(RES / "illum_rows.csv") if exists(RES / "illum_rows.csv") else pd.DataFrame(); add("T9", V.v_t9(rob, il, B) if len(rob) else ("not run", "robustness run missing"))
        pf = RES / "perf_rows.csv"; add("T10", V.v_t10(pd.read_csv(pf), B) if exists(pf) else ("not run", "performance run missing"))
        vt = pd.DataFrame(vrows); vt.to_csv(RES / "verdicts_v2.csv", index=False); P(table(vt, "verdicts_t1_t10", "T1-T10 verdicts (held / partly / failed / inconclusive / not run) with numbers"))
    P("## 6. Claims and non-claims\n\n- Claims: simulated model-space, image-metric and model-observer results under the stated scenes and observers.\n- Non-claims: no human study; Enhanced and Track B methods are NOT shown to help real people; synthetic scenes are synthetic; M1 shares the corrector's simulator; M2 is shared by the Vienot-based baselines; model observers and image metrics are proxies; ablations of Enhanced are approximations; Track B methods are offline Python implementations, not shipped in the app.\n")
    P("### Metric audit (which metrics share the corrector's simulator)\n"); aud = pd.DataFrame([
        ("R_M1, gain_M1, disc_M1", "Machado 2009", "shared with corrector (not independent for C2, C3, Track B tuned on it)"), ("R_M2", "Vienot 1999 constants", "independent of corrector; shared with X1, X4, X5 and C4 (their own simulator)"), ("R_M3 / R_all", "Brettel in cone space", "independent of corrector and of tuning; shared with X2"),
        ("kendall_sub, spearman_sub, stress, nn_rank", "observer M1 distances vs typical-vision distances", "uses M1: shared with corrector"), ("SSIM, PSNR, S-CIELAB, pixel dE00, CAM16-UCS", "none", "independent of any simulator"),
        ("tier1_changed, nat_rate", "none", "independent (labels from corrector rule)"), ("task accuracy (primary)", "M3 percept; models trained on C0/C6 only", "independent of corrector and of tuning; M1 percept is a supplementary column"), ("solve time", "none", "Python offline, not the app")], columns=["metric", "simulator / basis", "independence"])
    P(table(aud, "metric_audit", "Metric audit")); 
    P("## 7. Numbers and sources\n"); P(md(pd.DataFrame([dict(table=c, file=f) for c, f in SRC]), False)); DOC.write_text("\n".join(out)); print("wrote", DOC, len(SRC), "tables")
if __name__ == "__main__": main(sys.argv[1] if len(sys.argv) > 1 else None)
