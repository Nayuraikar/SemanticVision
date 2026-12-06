# B7_METRIC_DEFINITIONS (SMV; DESIGN ONLY, nothing computed)

Notation as in B7_DESIGN_V2.md. All metrics are computed by NEW functions in a new module; existing `metrics2` functions are called read-only and reproduced by a unit test (new function with |V|=1 must equal `metrics2.separability`/`relationship` to 1e-9). Ids loaded with `fliploader.install()`.

## 0. Clarification that supersedes DESIGN C4
Kendall is `metrics2.relationship` exactly: over **all object pairs inside S_v** (the objects that take part in at least one confusable pair of view v, |S_v| >= 3), `u` = typical-vision dE00 of original colours, `w` = dE00 of observer-simulated corrected colours, `kendall_sub = tau(u, w)`. DESIGN C4's "pairs in S_v" means this. Where the metric is undefined (|S_v| < 3) the view is excluded from the Kendall mean and counted.

## 1. Pair-view sets and the unit of analysis
- Test views `V_test` (3 views never used in optimisation); also `V_all` (6 views) reported. Confusable pair-views are defined **per scoring simulator s in {S_BRE, S_VIE}** from ORIGINAL renders: `Pi_s(v) = {(i,j) in P_v : movable-not-both-Tier-1, typ_dE00 >= 10, dE00(s(m_i), s(m_j)) < 12}` as `view.conf_pairs`. (The optimiser used M1; S_BRE/S_VIE are held out. M1 is reported separately and is not evidence.)
- **Unit of analysis = scene x observer cell** (observer = kind x severity). Views are within-cell replicates, never independent samples. Cells with no confusable pair-view in `V_test` are not in the test (listed).

## 2. Separation (per-view; primary family)
- Rendered colour after correction: `r_{v,k} = clip(m_{v,k} * c_k / max(a_k,1e-4), 0, 1)` (= `metrics2.recolour` median-ratio model). For per-view methods: `r_{v,k}` from that view's own output.
- Per-view `R_s(v) = (1/|Pi_s(v)|) sum_{(i,j) in Pi_s(v)} 1[ dE00(s(r_{v,i}), s(r_{v,j})) >= T_MAIN ]` (`metrics2.separability`, T_MAIN as frozen there). Worst case over simulators: `R_HO(v) = min(R_BRE(v), R_VIE(v))` (PREREG_V5 "pass_worst" convention).
- Cell-level aggregates over `V_test` (views with `|Pi| >= 1`):
  - **Mean:** `R_mean = mean_v R_HO(v)`. (Primary endpoint 1.)
  - **Lower quantile (primary endpoint 2):** `R_Q25 = mean of the lowest ceil(0.25 |V_valid|) values of R_HO(v)` (CVaR form, 1 view when |V_valid|<=4, 2 when 5-6). The 0.25 quantile with 3 views is the minimum, hence for V_test endpoint 2 is reported **also on V_all** (6 views, 2 lowest) where it is less degenerate. Pair-view-level variant `Rpv_Q25`: mean of the lowest 25% of per-pair-view **continuous** margins `m_pi = clip((s_pi - s0_pi)/(T_MAIN - s0_pi), 0, 1)` pooled over `V_test` (s0 = original simulated dE), which has >= 20 elements per cell; this is the lower-quantile endpoint used for inference, `R_Q25(view)` is descriptive.
  - **Worst view (EXPLORATORY ONLY):** `R_min = min_v R_HO(v)`; no inference, no claim, no Holm family. Reported with the quantisation caveat (steps of 1/|Pi|).
- Pair-persistence stratification (descriptive): pairs seen in 1 view vs >= 2 views of `V_test`.
- Gain vs identity: `dR = R_agg(method) - R_agg(identity)`; random control: 3 seeds, scene-level random colours at matched mean displacement under the same constraints; `Rrand` = mean of the 3 seeds; success level `R_s >= Rrand_s + 0.5 (1 - Rrand_s)` as PREREG_V5 (thresholds copied, not re-derived).

## 3. Consistency (two separate quantities; never merged)
**3a. Albedo consistency (lighting-free) AC.** For a method that outputs per-view targets `t_{v,k}` (a rendered-colour target in view v), convert to material space: `c^v_k = a_k * t_{v,k} / max(m_{v,k},1e-4)` (the inverse of the render model; for SMV `c^v_k = c_k` for all v, so AC = 0 by construction, reported only as a check, 1e-9). `AC = mean_k mean_{v<w, k visible in v,w} dE00(c^v_k, c^w_k)` over moved objects (those with `||x||>1e-3` in some view), in dE00 between authored-albedo colours, which depends on no lighting. Also `AC_move = fraction of moved objects whose moved status differs between views` (moved in some views and not others; the exploratory finding was 79% for shipped-style per-view output).
**3b. Rendered-colour consistency RC (lighting-dependent).** `RC = mean_k mean_{v<w} | L^* - difference |` is NOT used. Instead the **lighting-normalised rendered consistency**: `RCn = mean_k mean_{v<w} dE00( r_{v,k}/m_{v,k} , r_{w,k}/m_{w,k} )` over per-channel gains converted via a fixed reference grey (0.5 grey times gain, Oklab to dE00); equals AC-like quantity in gain space and is 0 for SMV. And the **raw rendered consistency** `RCraw = mean_k mean_{v<w} dE00(r_{v,k}, r_{w,k})`, which includes lighting; reported for the identity render too so that `RCraw - RCraw(identity)` isolates what the correction adds. This is the quick2 CVC concept restated; **identity CVC was 6.32 there, so raw rendered consistency is dominated by lighting and is never used as the consistency endpoint.** The consistency endpoints are AC and RCn. No claim that consistent albedo implies consistent perception (see section 6).

## 4. Preservation
- **Tier-1 changed count:** `T1 = #{k in T u H : max_v |r_{v,k} - m_{v,k}| > 1e-6 or |c_k - a_k| > 1e-6}`; must be 0 (hard failure).
- **Naturalness violations** `viol_nat` (`constraints.violations`) on `c_k` relative to `a_k`; must be 0.
- **Displacement:** mean Oklab `||x_k||_2` over moved objects, `D_mean`; max `|Delta L|`; budget `D_mean <= B_scene`.
- **Kendall:** `kendall_sub(v)` per view in `V_test`; cell value = mean over valid views; also the minimum. Pass: `>= 0.56` (PREREG_V5 composite threshold, copied) **or** not below identity's value when identity itself is below 0.56 (disclosed as the floor definition `min(0.56, kappa_0)` in DESIGN C4; the PREREG composite uses 0.56 strictly and is reported in parallel as `pass_composite`).
- **SSIM** `F` (`metrics2.ssim_ab`) of corrected vs original render per view; composite pass `>= 0.96` (copied).
- **False-correction rate** among objects not in any confusable pair: moved count / count (0 by design; audited).
- Never-worse audit on clear pairs: fraction of `Pi_clear` pair-views whose separation fell by more than 2 dE00 under S_BRE/S_VIE.
- **Composite pass (cell, method)** exactly as PREREG_V5 s3 but with the scene-level aggregate: `R_agg >= Rrand + 0.5(1-Rrand)` under both S_BRE and S_VIE **and** `T1 = 0 and viol_nat = 0 and kendall >= 0.56 and SSIM >= 0.96` for every view in `V_test`.

## 5. Render-model validity (the lighting caveat made measurable)
- **Gain model check (offline, V0, no captures):** for each object and view pair, compare `m_{v,k}` to the GLB base colour: `rho_k = std_v(log gain)` (view-dependence) and per-channel proportion deviation `delta_k = std_v( g_{v,k,c} / mean_c g_{v,k,c} )`. Eligibility: objects with plain material, non-emissive, `delta_k <= 0.10`; others are held (like Tier-1) and **counted**, not silently dropped. Lighting variants (day, dusk, indoor_warm, mixed_colour) reported separately.
- **Real-render validation subset (V6):** a pre-declared random 4 scenes x 1 observer x {SMV-CVaR, SV-ref} are rendered through the viewer with the material overrides (as V5 did), captured, and compared with the model: per-object Pearson r and median |dE00| between modelled and captured corrected medians. Reporting only; rendered-claim language is allowed only if `r >= 0.95` and median dE00 `<= 3` (thresholds fixed now, loosely based on the 0.986 WebGL agreement previously observed for B1 on simple scenes, not on rich scenes).

## 6. What lighting does and does not affect
| quantity | depends on lighting? | note |
|---|---|---|
| authored albedo `a_k`, shared `c_k`, offsets `x_k`, AC | no | exact |
| `m_{v,k}`, `r_{v,k}`, R, Kendall, SSIM | yes | through the per-view gain; modelled as a per-channel multiplier |
| RCraw | strongly | differs between views even for identical albedo |
| RCn | partly removed | normalises the per-object gain, remaining error is the model's non-multiplicative part |
| perceptual consistency for a human | not measured | no human data; only a simulated observer |

## 7. Statistical definitions
- Cell-level difference `d_cell = E_method - E_comparator` per endpoint, paired by cell. Scene-cluster-robust OLS intercept (CR1, t with G-1 df), one-sided test of `H0: d <= delta` with margins `delta_sup = 0.05` for pass-rates and `0.03` for R endpoints (stated before data; no basis other than PREREG_V5's 0.05 convention, disclosed). 95% cluster-robust CI, mixed-model (scene random intercept) CI, leave-one-scene-out, per-scene table, **bootstrap over scenes (10,000 draws, seed 20281001)** as a robustness CI.
- Holm family: the primary family is defined in B7_EXPERIMENT_PLAN_V2.md section 5. Everything else is unadjusted and labelled.
- Ties: TIE if the 90% CI is inside +-delta; otherwise inconclusive; a non-rejection is not evidence of no difference.
- Tritan: exploratory, S_BRE only, no inference.
