"""Collect every fresh number under docs/final_eval/data/ into docs/final_eval_v3/NUMBERS_SO_FAR.md (metric | value | n | CI | command | log). Read-only on docs/final_eval/."""
import pathlib, json, glob, pandas as pd, numpy as np
R = pathlib.Path(__file__).resolve().parents[3]; E = R / "docs" / "final_eval"; D = E / "data"; L = "docs/final_eval/logs"
rows = []
def add(metric, value, n, ci, cmd, log, status="fresh (final_eval 2026-12-05)"): rows.append((metric, value, n, ci, cmd, log, status))
g = lambda x: f"{x:.4g}" if isinstance(x, (float, np.floating)) else str(x)
# 1 bench summaries (mean, 95% CI as stored: t interval over seeds)
for d in sorted((D / "bench").iterdir()):
    n = d.name; f = d / f"{n}_summary.csv"
    if not f.exists(): continue
    s = pd.read_csv(f); cmd = f"python -m bench run --config bench/configs/{n}.json --seed 0 --out docs/final_eval/data/bench/{n}"
    for _, r in s.iterrows(): add(f"bench/{n}: {r.arm} / {r.metric}", g(r["mean"]), int(r.n), f"[{g(r.ci_lo)}, {g(r.ci_hi)}]", cmd, f"{L}/bench_{n}.log")
# 2 server latency
sl = pd.read_csv(D / "server_latency.csv")
for _, r in sl.iterrows():
    for k in ("p50_ms", "p95_ms", "p99_ms", "rps"): add(f"server /correct {r.scene} ({r.n_objects} obj) {r['mode']}: {k}", g(r[k]), int(r.n), "n/a (percentile, single run)", "python docs/final_eval/server_latency.py", f"{L}/server_latency.log")
# 3 PAGP CPU and GPU summaries: median over samples, p95; speedup vs seq (no CI stored)
for name, f, log in (("PAGP CPU", D / "pagp_cpu_fresh" / "summary.csv", f"{L}/pagp_cpu_full.log"), ("PAGP GPU/Metal", next(iter(sorted((D / "pagp_gpu_fresh").glob("*/summary.csv"))), None), f"{L}/pagp_gpu_full.log")):
    if f is None or not pathlib.Path(f).exists(): continue
    s = pd.read_csv(f)
    for _, r in s.iterrows():
        tag = f"{name} {r.workload}/{r['size']}/{r.config} (threads {r.threads_used})"
        add(tag + ": median us", g(r.median_us), int(r.samples), "n/a (round-median range %s-%s us)" % (g(r.round_median_min_us), g(r.round_median_max_us)), "see docs/final_eval/run_pagp*.sh", log)
        add(tag + ": p95 us", g(r.p95_us), int(r.samples), "n/a", "see docs/final_eval/run_pagp*.sh", log)
        if pd.notna(r.speedup): add(tag + ": speedup vs seq", g(r.speedup), int(r.samples), "n/a", "see docs/final_eval/run_pagp*.sh", log)
        if "efficiency" in r and pd.notna(r.efficiency): add(tag + ": efficiency", g(r.efficiency), int(r.samples), "n/a", "see docs/final_eval/run_pagp*.sh", log)
pv = pd.read_csv(D / "pagp_verify_report.csv")
add("PAGP correctness: runs / max |dE00 vs seq| / outside tolerance", f"{len(pv)} runs / {g(pv.max_diff_seq_de00.max())} / {int(pv.outside_tolerance_vs_seq.sum())}", len(pv), "n/a", "python -m native.verify (see reproduce.sh)", f"{L}/pagp_native_verify.log")
# 4 learned tier
lt = pd.read_csv(D / "learned" / "learned_table.csv")
for _, r in lt.iterrows():
    for c in lt.columns[1:]:
        if isinstance(r[c], (int, float, np.floating)) and pd.notna(r[c]): add(f"learned tier {r.iloc[0]}: {c}", g(r[c]), "see log", "n/a", "python -m bench.learned_report", f"{L}/learned_report.log")
# 5 T1-T10 verdicts, webgl cells, play smoke, tests
for _, r in pd.read_csv(D / "verdicts_t1_t10_recomputed.csv").iterrows(): add(f"{r.hypothesis} ({r.best_B}) verdict: {r.verdict}", str(r.evidence)[:200], "in evidence", "in evidence", "docs/final_eval/t_verdicts.py (stored v2 rows)", f"{L}/t_verdicts.log", "recomputed from stored v2 rows")
w = pd.DataFrame([json.loads(l) for l in open(D / "webgl_final" / "rows" / "cells_final.jsonl")]); 
for v, g2 in w.groupby("variant"):
    for c in ("rend_R_all", "solver_R_all", "rend_kendall", "ssim"):
        if c in g2: x = g2[c].dropna(); add(f"real WebGL (M1 Metal, 6 cells) {v}: mean {c}", g(x.mean()), len(x), "n/a (n=1 per cell)", "docs/final_eval/webgl_drive.py (see reproduce.sh)", f"{L}/webgl_cells_final.log")
ps = json.load(open(D / "play_smoke.json"))
for sc, d in ps.items(): add(f"Play smoke {sc}: frame p50/p95 ms", f"{g(d['frame_ms']['p50'])} / {g(d['frame_ms']['p95'])}", "n/a", "n/a", "inline Playwright snippet", f"{L}/play_smoke.log")
add("pytest (756 tests)", "752 pass, 1 fail, 2 skip, 1 xfail", 756, "n/a", "pytest (see reproduce.sh)", f"{L}/pytest_all.log"); add("pytest tests/test_clip_compat.py after v3 fix", "2 pass", 2, "n/a", "pytest tests/test_clip_compat.py", "docs/final_eval_v3/logs/A3_fix_check.log", "fresh (v3)")
add("vitest", "714 pass, 8 skip, 0 fail", 722, "n/a", "npx vitest run", f"{L}/vitest.log")
out = ["# NUMBERS_SO_FAR", "", "Every number produced fresh by the final_eval session (2026-12-05, `docs/final_eval/data/`), one row each. CI = interval stored by the bench runner (t interval over seeds, n = seeds) where it exists; `n/a` where the source stored none (single runs, percentile rows). ",
       "Rows marked **previously reported** are older numbers shown only for contrast; they were not re-measured (see the last section). Load caveat from the final_eval report: latency and wall-clock-budgeted rows were measured while other jobs ran, so they are indicative.", "",
       "| metric | value | n | CI | command | log | status |", "|---|---|---|---|---|---|---|"]
for r in rows: out.append("| " + " | ".join(str(x).replace("|", "/").replace("\n", " ") for x in r) + " |")
out += ["", "## Previously reported (not re-measured here)", "", "| claim | value | source | status |", "|---|---|---|---|",
        "| K3 lighting F1 albedo to SH-L2 full | .61 to .85 | docs/RESULTS*.md (older) | previously reported; fresh pooled value .622 to .820 is in the table above |",
        "| K4 MCKP beats uniform, round-robin and greedy | claim | older docs | previously reported; fresh run does not support it vs greedy |",
        "| INTEGRITY_DE refusals B1 | 5/8 cells (Intel GPU) | docs/PHASE3E_WEBGL_VALIDATION_REPORT.md | previously reported; fresh 0/6 (M1) is in the table above |",
        "| T1-T10 verdicts | stored v2 rows (2026-12-03/04) | eval_v2/results/rows | previously stored rows, recomputed this session (not re-scored); TEST split not re-scored |"]
(R / "docs" / "final_eval_v3" / "NUMBERS_SO_FAR.md").write_text("\n".join(out) + "\n"); print(len(rows), "rows")
