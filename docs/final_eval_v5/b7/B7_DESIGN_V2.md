# B7_DESIGN_V2: shared-material multi-view colour correction (DESIGN ONLY)

Nothing was implemented or run for this document. No source, frozen method, preregistration, capture or result was modified. Read inputs: B7_FEASIBILITY.md, B7_DATA_AUDIT.csv, B7_LITERATURE_GAP.md, `eval_v2/methods/{b1,b6,b7,common,optim}.py`, `eval_v2/constraints.py`, `eval_v2/metrics2.py`, PREREG_V5 (conventions, thresholds), V5 scene metadata. Companion files: `B7_EXPERIMENT_PLAN_V2.md`, `B7_METRIC_DEFINITIONS.md`, `B7_NOVELTY_POSITIONING.md`.

## 0. Name and identity
The method is **SMV (Shared-Material Multi-View correction)**. It is **not** "B7": `eval_v2/methods/b7.py` is the frozen "spatially aware" B2 variant (pair weights from boundary pixels and area) and is left untouched. Variants: `SMV-Mean`, `SMV-CVaR` (primary), `SMV-LSE` (soft worst-view, exploratory). Solvers: `SMV-greedy` (B1-style) and `SMV-hybrid` (greedy start + bounded L-BFGS-B, the B1 -> B6 pattern). Before implementation, grep the repo for the identifier `SMV` (none found at design time) and for any new file name.
Existing code is used only as a **library** (read, not edited): `constraints.repair_one`, `constraints.violations`, `common.Prob` helpers where useful, `b1.candidates` logic (re-implemented in the new module if its signature does not fit), `optim` helpers, `metrics2`, `objects.medians/pairs_near`, `observers2.Obs`, `sims_v3`. B1/B3/B6/B7 sources stay byte-identical (hash check in the plan).

## 1. Scope and non-claims
- Problem: choose one corrected material colour per object, valid for all camera views of a scene, so that confusable pairs stay distinguishable to a CVD observer in each view, while appearance is preserved and protected objects are unchanged.
- **Semantic grouping is not part of the novelty and not part of the primary method.** "Logical object" = the named mesh (identity across views is exact by name). Sharing across the parts of an assembly (housing and lamps, post and plate) is an optional ablation (`A-group`), because it touches about 6% of confusable pair instances in the old scenes and its value is not demonstrable in this data.
- Simulated observers only. Synthetic scenes authored by us. No human data. Protan and deutan are the inference stratum; tritan exploratory (M2 and Vienot tritan unverified, see PREREG_V5).

## 2. Notation
- Scene `S`: objects `K = {1..n}`; views `V` (|V| = 6 by a fixed geometric rule, section 8 of the plan); optimisation views `V_opt` and test views `V_test` (disjoint, |V_opt| = |V_test| = 3).
- Observer `o` = (kind, severity). Optimisation simulator `M1` (Machado 2009 via colour-science, = S_MAC). Held-out scoring simulators `S_BRE`, `S_VIE` (never in any objective). `sim_o(.)` maps linear sRGB to linear sRGB.
- Authored reference colour `a_k` in [0,1]^3 (linear sRGB): GLB `baseColorFactor` for plain materials; **texture mean** for textured materials (the app's convention: "texture mean as albedo + tint"). Emissive, vertex-coloured and shape-less objects are not given a reference colour and are held.
- Per-view rendered median `m_{v,k}` (linear sRGB; eroded 3x3 id mask; visible iff >= 30 eroded pixels; ids loaded with the D27 flip fix).
- Index sets: `T` = Tier-1 (role status_indicator or wayfinding, emergency class words; `cells.corr_tier1` rule), `H` = held (emissive, vertex-coloured, state-dependent, not visible in any view), `Mv = K \ (T u H)` movable. Naturalness class `nat_k in {veg, light, free}` (`cells.corr_nat` rule).
- Decision variable: `x_k in R^3` (Oklab offset) for `k in Mv`; `x_k = 0` otherwise. Shared corrected material colour `c_k(x_k) = Gamut(Oklab^-1(Oklab(a_k) + x_k))`, projected by `repair_one(., Oklab(a_k), nat_k)`.
- Gain: `G_k(x_k) = c_k / max(a_k, 1e-4)` per channel. **Rendered colour of object k in view v under the correction:**
  `r_{v,k}(x_k) = clip( m_{v,k} * G_k(x_k), 0, 1 )`  (element-wise product).
  This equals `metrics2.recolour` applied with the shared target `a_k * G_k`, i.e. the median-ratio model already used by every Track-B score. It carries view-dependent lightness and colour of the illumination in `m_{v,k}`; it does **not** model specular terms, inter-reflection or shadows (section 6).

## 3. Pair-view set (per-view perceptual separation, not union scoring)
For each view v: `P_v = { (i,j): i<j, both visible in v, near (touching in the id buffer or centroid distance <= 0.25 x diagonal, objects.pairs_near rule), at least one of i,j in Mv }`.
Typical-vision difference in the original render: `typ_{v,ij} = dE00(m_{v,i}, m_{v,j})`.
Confusable pair-view set (computed once, from **original** colours): `Pi_conf = { (v,i,j): v in V_opt, (i,j) in P_v, typ_{v,ij} >= 10, dE00(M1(m_{v,i}), M1(m_{v,j})) < 12 }`.
Target (as in B1/B6, docs/CORRECTION_V2.md): `tau_{vij} = min(25, max(12, typ_{vij})) + 1`.
Per-view separation under the shared correction: `s_{vij}(x) = dE00( M1(r_{v,i}(x_i)), M1(r_{v,j}(x_j)) )`.
Deficit: `h_{vij}(x) = max(0, tau_{vij} - s_{vij}(x)) / tau_{vij}`.
This is the point of difference from a naive union view: the same material colour is evaluated in each view with that view's own rendered colours. Pairs that are non-confusable in the original are protected by a "never worse" floor term (as in `optim.build_loss`): for `(v,i,j)` in `Pi_clear` (typ >= 10, not confusable): `h^clear_{vij} = max(0, min(sim0_{vij}, tau_{vij}) - s_{vij}) / tau_{vij}`, weighted by `lam_r` (inherit B6 value from best_params.json).

## 4. Objective
Let `N = |Pi_conf|`, `Wc = |Pi_clear|`. Weights `w_{vij} = 1` (primary); area weights are ablation `A-weight` only.

**Preservation term (displacement cost):** `D(x) = (1/|Mv_act|) * sum_{k in Mv_act} ||x_k||_2^2`, where `Mv_act` = movable objects appearing in at least one pair of `Pi_conf` (objects outside confusable components are not moved, as in B1/B6; therefore false corrections of non-confusing objects are 0 by construction).

**Aggregations (the compared arms):**
1. `SMV-Mean`:  `J_mean(x) = (1/N) sum_{pi in Pi_conf} h_pi(x)^2 + lam_r (1/Wc) sum_{Pi_clear} h^clear^2 + lam_d D(x)`.
2. `SMV-CVaR` (primary), level `alpha` (default 0.25, chosen on DEV from {0.10, 0.25, 0.50}):
   `CVaR_alpha(h^2) = min_eta { eta + 1/(alpha N) sum_pi max(0, h_pi^2 - eta) }` (Rockafellar-Uryasev), i.e. the mean of the worst `alpha` fraction of squared deficits.
   `J_cvar(x) = (1-beta) * mean + beta * CVaR_alpha + clear-term + lam_d D(x)`, with `beta = 1` for the primary arm. (The convex combination `beta = 0.5` is run only as an ablation.)
3. `SMV-LSE` (exploratory worst-view): `J_lse(x) = (1/kappa) log( (1/N) sum_pi exp(kappa h_pi(x)) )` + clear-term + `lam_d D`, with `kappa = 10` fixed, not tuned. A hard max/min is **not** optimised (non-smooth, and per-view counts are quantised).

Why squared deficits: same hinge-squared form as B2/B3/B6 (`optim.build_loss`), so lam values transfer.

## 5. Constraints
- C1 Tier-1 / held protection (hard, exact): `x_k = 0` for `k in T u H`; verified after the solve: `max |r_{v,k} - m_{v,k}| <= 1e-6` for all v and `|c_k - a_k| <= 1e-6`.
- C2 Appearance preservation per object (hard, via `repair_one` relative to `a_k`): `|Delta L_ok| <= 0.25`, hue change <= 90 deg (minus the 1-degree margin), light classes hue <= 10 deg, vegetation hue band 85-175 deg (or within 5 deg of original), grey chroma cap, sRGB gamut, no NaN. (Same constants as `constraints.py`.)
- C3 Correction budgets: per object `||x_k||_inf` within the box of B6 (`box in [0.1, 0.4]` Oklab a,b; `DL <= 0.25`); **scene budget** `D_mean(x) = (1/|Mv_act|) sum ||x_k||_2 <= B_scene` (default 0.12, chosen on DEV from {0.08, 0.12, 0.18}; enforced by the same back-off as C4); and **sparsity** — only objects in confusable components move.
- C4 **Kendall floor (relationship preservation):** for each view `v in V_opt`, let `S_v` be the objects in `Pi_conf` pairs of view v (>= 3 objects), `d^A_v` the vector of typical-vision `dE00(m_{v,i}, m_{v,j})` over pairs in `S_v`, and `d^o_v(x)` the corresponding vector of `dE00(M1(r_{v,i}), M1(r_{v,j}))`. `kappa_v(x) = KendallTau(d^A_v, d^o_v(x))` (`metrics2.relationship` definition, per view). Floor: `mean_{v in V_opt} kappa_v(x) >= kappa_floor`, with `kappa_floor = min(0.56, kappa_0)` where `kappa_0` is the identity value (`x = 0`) of the same scene-observer cell, i.e. never required to beat identity. 0.56 is the PREREG_V4/V5 composite threshold (25th percentile of the rescored v3_2 Kendall).
  Enforcement (Kendall is not differentiable): (i) a smooth surrogate penalty `lam_k * max(0, kappa_floor - K~(x))` inside the refinement, with `K~ = mean_{pairs-of-pairs} sign(d^A_p - d^A_q) tanh((d^o_p - d^o_q)/2)`; (ii) **exact back-off**: after the solve, if the exact mean Kendall is below the floor, replace `x` by `theta x`, bisecting `theta in [0,1]` (14 steps; same device as the v2 solver's "back towards originals") until the floor holds; `theta = 0` is always feasible when `kappa_0 >= kappa_floor`. Back-off count and `theta` are logged per cell.
- C5 Never-worse floor on clear pairs: soft (term above) and audited (reported, not hard).

## 6. How lighting enters (design statement; evaluation in B7_METRIC_DEFINITIONS.md)
- **Decision variables and C1-C3 live in authored material space** (`a_k`, `c_k`): they do not depend on lighting.
- **Separation, Kendall and SSIM are computed on rendered colours** `r_{v,k}`: they depend on lighting through `m_{v,k}`. The model assumes `rendered = m_{v,k} * (c_k / a_k)`: exact for diffuse, spatially uniform shading per object; approximate for specular, coloured lights (`mixed_colour` scenes), textures (the texture mean stands in for the albedo), shadows. Per-channel gain (not a scalar) is used so coloured lights are partly covered.
- Previously measured on the old simple scenes (probe, not a result): per-object gain varies by about 25-39% (CV) across views but its channel proportions vary by only 2-5%. **Not measured on the richer scenes** (lighting variants, textures); this is a pre-implementation validation gate (plan, step V0).
- **Albedo consistency** (identical shared `c_k` in every view) holds by construction for SMV and is measurable for per-view methods from their albedo-space offsets. **Rendered-colour consistency** is a different quantity and is not zero even for a perfectly consistent method, because lighting differs per view. Metrics keep them apart (AC vs RC, plus the render-model error on a real-render validation subset).

## 7. Algorithm (pseudocode)
```
SMV(scene, observer o, params P):                       # all loads via fliploader; deterministic
  # 0. problem
  views = V_opt; for v in V: read A_v, ids_v -> m[v,k], visible[v,k]; read GLB -> a[k]; classes T,H,Mv,nat
  build Pi_conf, Pi_clear from ORIGINAL m under M1; tau, typ, sim0; if Pi_conf empty: return x=0
  comps = connected components of Mv-objects joined by Pi_conf pairs (as common.Prob.components)
  # 1. initial point (3 options; primary = REF-INIT)
  REF-INIT:  v* = argmax_{v in V_opt} |Pi_conf_v| (tie: smallest azimuth)
             out = B1(view_v*, o, frozen params)           # library call, unmodified
             G_k = out_k / max(m[v*,k],1e-4) for k visible in v*; x_k = ok(a_k*G_k) - ok(a_k); repair
  # 2. greedy multi-view coordinate descent (SMV-greedy)
  for pass in 1..P.passes:
     for k in order(comp) by (number of pair-views desc, then id):
         cand_k = Oklab grid around ok(a_k): (nL x nH x chroma-boost), repaired to C2, + current + zero
         for c in cand_k: evaluate J(x with x_k=c)         # pair-views touching k only; others cached
         x_k = argmin J + tie-break smaller ||x_k||
  # 3. refinement (SMV-hybrid only)
  x <- L-BFGS-B(J, x0 = x, bounds = C2 box, maxiter = P.iters)   # CVaR via RU auxiliary variable eta, or sort-based subgradient
  x <- repair_one for every k
  # 4. constraints
  enforce C3 scene budget (scale back to B_scene), C4 Kendall floor by exact back-off, verify C1
  return c_k for all k, plus log {theta, J, N, |Pi|, init, iterations, wall_time}

APPLY(c, view v):  r[v,k] = clip(m[v,k] * c_k / max(a_k,1e-4), 0, 1);  image = recolour(A_v, ids_v, r[v,.])  # ratio per object, shading kept
```
Complexity: pair-views per scene-observer about 50-1,000; candidate grid up to 9x9x2 per object; no GPU needed.

## 8. Single-view and multi-view relations
`SV-own` is `SMV` with `V_opt = {v}` and scoring on v only (oracle). `SV-ref` is `SMV` (or B1/B6 unchanged) with `V_opt = {v*}` applied to every view. `SV-consensus`: per-view solves on `V_opt` with unchanged B6, reconciled per object by the Oklab-offset geometric median (information parity with SMV). `SV-union-naive`: B1/B6 unchanged on the union view (diagnostic only). Details: B7_EXPERIMENT_PLAN_V2.md.

## 9. Reproducibility requirements for implementation (not done here)
Seeds fixed in the plan; deterministic solver (no random start; CVaR subgradient ties broken by id); every run written with `harness/registry.py`; unit tests in the same commit as the module (CLAUDE.md): (1) shared colour gives identical `c_k` in every view; (2) Tier-1/held exact; (3) identity when `Pi_conf` empty; (4) Kendall back-off monotone; (5) CVaR equals mean at `alpha = 1`; (6) with `|V_opt| = 1` SMV-Mean equals B6 up to the model difference (declared tolerance); (7) objective invariant to view order; (8) no import from B1/B6/B7 beyond read-only calls; (9) hash check that frozen files are unchanged.

## 10. Known limitations of the design
Albedo of textured objects is an approximation; rich scenes have 29/91 textured and 7/91 emissive meshes and only 3-7 of 12 planted pair endpoints are plain material (V5 scenes s01-s08), so eligibility and the render-model fit must be measured before freezing (plan V0). Only about half of the objects are movable (42/90 are Tier-1 in the rich scenes). View count 6 gives a coarse view-level quantile (hence the pair-view-level quantile). The render model, not the app, produces scored images unless the real-render subset is run.

## 11. Recommendation: NOT READY FOR IMPLEMENTATION
The design is specified, but these gates are open and each could stop the study:
1. Six-camera capture on the V4 generator's rich scenes is unverified (their manifests have 3 cameras; the harness may not accept six). Gate V1.
2. Render-model eligibility on rich scenes is unmeasured: only 3-7 of 12 planted pair endpoints per scene are plain material, and the gain model was probed only on the old simple scenes. Gate V0 (stop if eligibility < 30%).
3. `PREREG_SMV.md` (hypotheses, alpha, B_scene, seed block 20281100, split rule, code hashes) is not written or frozen, and DEV tuning on g06/g08/g09/g10/g15 has not been done.
4. The literature read list (B7_LITERATURE_GAP.md section 5, first of all the 2021 Biomedical Optics Express paper) is not done, so the novelty wording is provisional.
5. METRIC_DEFINITIONS 3b (RCn) needs one cleanup pass before freezing.
Even if all pass, without >= 18 valid new scenes the experiment is EXPLORATORY and no superiority claim is allowed. Once 1-5 are closed, the recommendation changes to READY.
