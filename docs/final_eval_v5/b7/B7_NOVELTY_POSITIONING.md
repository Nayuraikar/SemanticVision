# B7_NOVELTY_POSITIONING (SMV; positioning only)

Evidence base: B7_LITERATURE_GAP.md (non-exhaustive; mostly snippet-level T2; no database queries; "not found" is not "does not exist"). Update after the read list in that file is done.

## 1. What SMV is
An object-level, constraint-based CVD correction that chooses **one authored material colour per object for all camera views of a scene**, scores confusability **per view on that view's own rendered colours**, aggregates by mean or lower quantile, and enforces Tier-1 protection, a correction budget, appearance limits and a Kendall relationship floor. Evaluated against single-view and per-view baselines with held-out simulators and negative controls.

## 2. Contribution classification
| element | type | novelty status |
|---|---|---|
| Shared colour per object across views | formulation choice | NOT novel as an idea (consistency is a recognised recolouring criterion; shared mappings are standard in visualisation and NeRF recolouring). Application to CVD object assignment in 3D scenes: not found, unverified |
| Per-view gain-aware separation on a shared material colour | method detail | plausibly new in this setting; its necessity is the only evidence-backed point (exploratory probe: naive union collapsed on one cell); must be re-shown by ablation A-gain |
| Lower-quantile (CVaR) aggregation over pair-views | application of generic robust optimisation | NOT new as a technique; value for views unproven (ablation A-agg; may TIE) |
| Tier-1 lock + budget + Kendall floor as explicit constraints | integration | narrow; Kendall-floor with exact back-off is a design device, not a theory |
| Single-view vs multi-view fair protocol, controls (random, wrong observer, identity), oracle arm, held-out simulators, exposure accounting | evaluation | the most defensible contribution if executed as planned |
| Semantic grouping of assembly parts | ablation only | **not claimed** (about 6% of confusable pair instances in the audited scenes) |
Overall: an **integration and evaluation contribution with a small method extension**. It is not a new learning method and not a new simulator.

## 3. Differences from the nearest prior work (as far as read)
- Temporal recolouring (Ebelin 2023, LiteSTAR 2026 preprint): consistency over time within one view; SMV is across cameras, object-level, constrained. Unverified beyond abstracts.
- NeRF/3DGS palette editing (PaletteNeRF, RecolorNeRF and successors): obtain view consistency by editing a shared representation for aesthetic goals; no CVD, no confusability constraint, no protected set.
- Image/AR CVD recolouring (Hue4U, UIST 2024, Gillooly 2025, ColorAssist): per image/frame or global transforms; humans studies exist there and not here.
- Candidate closest overlap: the 2021 Biomedical Optics Express recolouring paper (title/authors not retrieved) whose snippet mentions consistency across photographs. **Must be read before submission.**
- The existing repo B7 ("spatially aware") is unrelated: single view, pair weights from boundary pixels and area.

## 4. Wording
Allowed: "To our knowledge, and within a non-exhaustive literature search, we did not find a CVD recolouring method that assigns one material colour per object jointly across camera views of a 3D scene and scores confusability on view-specific rendered colours with a protected set held fixed."
"We study whether joint multi-view assignment improves the lower-quartile held-out simulated separation relative to a single reference view, on newly generated authored scenes."
Not allowed: first/novel-without-qualifier; "consistency across views has not been considered"; semantic grouping as main novelty; "worst-view guarantee"; superiority over published methods; human benefit; real-scene generalisation; "perceptually consistent" (only albedo-space consistency is exact); any statement that depends on T2-only references.

## 5. Risks to the positioning
1. A reviewer can say shared per-object colour is the obvious baseline: answer with arms SV-ref and SV-consensus and with the effect size, and accept TIE as a result.
2. If H1 fails, the paper reports a negative result about multi-view joint solving; keep the evaluation contribution and drop the method claim.
3. CVaR may not beat mean: state that outcome.
4. Authored, same-generator scenes: no external validity; state it in the abstract-level limitations.
5. Name: SMV, not B7, to avoid confusion with the frozen v2 B7.
