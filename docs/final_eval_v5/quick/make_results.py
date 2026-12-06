import pandas as pd
def md(df,cols=None,r=3):
    df=df[cols] if cols else df
    h='| '+' | '.join(df.columns)+' |\n|'+'---|'*len(df.columns)+'\n'
    return h+''.join('| '+' | '.join(f'{v:.{r}f}' if isinstance(v,float) else str(v) for v in row)+' |\n' for row in df.itertuples(index=False))
m=pd.read_csv('q2_matched_copy.csv'); m=m[m.axis.isin(['kend','ndE'])]
rg=pd.read_csv('q2_B3_B6_random_range.csv')
a=pd.read_csv('q3_ablation.csv'); a=a[a.metric.isin(['RHO','kendall_sub'])]
q=pd.read_csv('q4_severity_rows.csv'); q=q[q.cond.isin(['B1','B6','KUHN08','MO10'])]
t=pd.read_csv('q4_transfer_ratios.csv'); t=t[t.set=='common']
p=pd.read_csv('q1_tier1_proxy.csv'); p=p[p.cond.isin(['B1','B3','B6','KUHN08','MO10','C2','C3','X1','DALT_ER'])]
s='''# QUICK_RESULTS — EXPLORATORY-RESCORED, simulated observers (no new captures). Plan: QUICK_PLAN.md sha256 195c1b18...aba0 (frozen before compute).
Data: docs/final_eval_v4/data/rescored (v33 rows g28-g33 = 6 scenes; v33_analysis CSVs). Code: quick_analysis.py, make_results.py. Scene-cluster bootstrap seed 20270300, 10000 resamples.
**All CIs rest on 6 scenes. Nothing here is confirmatory.**

## 1. Negative controls — NOT AVAILABLE (strict); Tier-1 proxy only
Rows carry no field for "pairs/objects that did not need correction" (false-correction rate). Closest: tier1_changed/tier1_n = protected (Tier-1) objects altered; this is a protection-violation proxy, not a false-correction rate. B1/B3/B6 = 0 by construction (hard constraint), so it is uninformative for them.
CSV: q1_tier1_proxy.csv
'''+md(p)+'''
## 2. Matched budget (CSV: q2_matched_copy.csv from v33_analysis/n2_matched.csv; q2_B3_B6_random_range.csv)
Metric: separation R_cc, diff = B1-lambda-sweep curve minus published method at matched axis value (existing analysis; I did not recompute).
'''+md(m,['stratum','regime','axis','published','testable','diff','lo','hi','supported'])+'''
B3/B6/random at published range (axis x of the method vs Kuhn08..M&O10 x-range; q2_B3_B6_random_range.csv):
'''+md(rg[rg.stratum=='PD'],['axis','method','x','pub_x_min','pub_x_max','x_in_published_range'])+'''
Untestable: Kuhn08 and M&O10 at matched dE (ndE) in PD and tritan (no overlap / testable=False); Kuhn08 at matched SSIM in TRI HO_BRE/HO_M2; B3, B6 and random vs Kuhn08/M&O10 at matched Kendall or dE (their x lies outside the published range; extrapolation not done); B3/B6 matched-budget curves do not exist (single operating point each).
## 3. B6 ablation (CSV: q3_ablation.csv, v33 rows; held-out R = mean(R_M2,R_M3), paired diff vs B1, scene-cluster 95% CI)
Caveat: B1_AM2/AM3/AS_* are optimised under M2/M3/S_*, so RHO is not held-out for them. B1_AS_MAC == B1 (merged into M1). B1_AS_VIE has no tritan rows. B1-only init = B1; B6 = B1 + L-BFGS-B; there is no separate "B6 without B1 init" row, so init contribution is untestable.
'''+md(a[a.arm.isin(['B1_lam0','B1_lam0.5','B1_lam2','B1_lam4','B1_lam8','B6'])],['arm','stratum','metric','mean','diff_vs_B1','lo','hi','n_cells'])+'''Full table incl. AM2/AM3/AS_*: q3_ablation.csv.
## 4. Cross-simulator and severity (CSV: q4_transfer_ratios.csv, q4_matrix_copy.csv, q4_severity_rows.csv)
Transfer ratio = off-diagonal / diagonal R_cc (set=common), from v33_analysis/n3_ratios.csv:
'''+md(t,['group','kind','sev','ratio','lo','hi','diag_rcc','off_rcc'])+'''Held-out R by severity (R_HO = mean(R_M2,R_M3), R_M1 = optimised observer), scene-cluster CI:
'''+md(q,['cond','kind','sev','R_HO','lo','hi','R_M1','n'])+'''
## Claims
- SUPPORTED (exploratory): B1/B6 held-out R stays ~0.95-0.99 for protan/deutan at all severities (CIs lower bound >= 0.917 B1, 0.916 B6) and exceeds Kuhn08/M&O10 (<=0.52) at every severity; CSV q4_severity_rows.csv.
- SUPPORTED (exploratory): B1 beats Kuhn08 at matched Kendall in PD (diff 2.77 [0.69,4.25]) and tritan HO_BRE; B1 beats Standard/Enhanced at matched dE in PD; q2_matched_copy.csv.
- NOT SUPPORTED: B1 > M&O10 at matched Kendall (CI includes 0, PD and tritan); B1 > anything at matched Kendall in tritan HO_M2.
- NOT SUPPORTED: cross-simulator transfer for tritan: ratio CI includes <=0 at sev 0.4/0.7 and at most 0.25 at sev 1.0 (tritan, held-out R drops 0.98-1.0 -> 0.57-0.84). Protan+deutan transfer only passes the 0.5 descriptive bar at sev >=0.7; at sev 0.4 CI lower bound < 0.5.
- NOT SUPPORTED: B6 improves on B1 held-out in PD (diff 0.007 [-0.023,0.025]); B6 is WORSE than B1 held-out in tritan (-0.106 [-0.136,-0.076]) but better Kendall (+0.086 PD, +0.110 TRI).
- NOT SUPPORTED/trade-off: displacement weight lam trades held-out R against Kendall monotonically; lam >= 8 collapses to identity (R_HO 0.20 PD).
- UNTESTED: false-correction rate on no-need objects; matched-budget comparisons of B3/B6/random against Kuhn08/M&O10; B1-init contribution to B6; matched dE vs Kuhn08/M&O10; anything on real observers.
'''
open('QUICK_RESULTS.md','w').write(s)
