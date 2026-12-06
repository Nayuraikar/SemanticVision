# EXPERIMENTAL_PROTOCOL (frozen: config/frozen_config.json, sha256 in config/frozen_config.sha256, frozen_at.txt)

## Reconciliation of evaluation versions
| version | status here | reason |
|---|---|---|
| eval_v2 (g01-g15, DEV/VAL/TEST, tuning of B1/B3/B6 params) | NOT reused as evidence | measured on vertically flipped id masks (D27, docs/final_eval_v4/CORRECTION_NOTICE.md). Only its frozen parameters (best_params.json) are used |
| v3 (g16-g21) | development only | thresholds partly derived from it |
| v3.2 (g22-g27) | family R: EXPLORATORY replication, rescored rows | results were seen in earlier sessions |
| v3.3 (g28-g33) | family P: held-out test family, rescored rows (D27 loader) | generated after tuning; PREREG_V3_3 frozen earlier; methods/observers/metrics identical to this protocol |
| v4 (1 scene), v5 (14 captures, STOPPED, never scored) | not used | incomplete |
| quick2/quick3 (g28 only, B3 non-reproducible) | superseded by the object-level collection here (all 6 scenes, B3 excluded) | |
Incompatible datasets/versions are never pooled, except the EXPLORATORY pooled replication (v3.3 + v3.2, shared methods, severities 0.4/1.0, labelled as such).

## What was reused / what was run
Reused (read-only): rescored rows v33 (324 cells x ~34 conditions) and v32. Newly run in this evaluation: (E1) object-level colour collection, g28-g33, severity 1.0, all methods but B3 (FCR, selectivity, CVC, CAM16); (E2) B1 component ablation, 36 jobs; (E3) Enhanced-port ablation, 12 jobs; (E4) timing run; all analyses/figures/tables.

## Design (see frozen_config.json for the complete list)
- Experimental unit: **scene** (n=6 per family). Cells (camera x kind x severity) are clustered; objects/pixels are not independent.
- Strata: PD (protan+deutan; held-out simulators S_BRE,S_VIE), TRI (tritan; S_BRE and M2 separately), in-model M1 flagged.
- Observers: protan/deutan/tritan x severity 0.4/0.7/1.0 (simulated only). Cells with >=1 movable confusable pair (PAIR_TYP 10, T 12 dE2000, not both Tier-1): P 216 PD + 108 TRI cells; R 144 PD + 70 TRI.
- Methods: identity, random (10 seeds), Kuhn08, M&O10, error-shift, Standard, Enhanced, B1, B6. Excluded: B3 (non-reproducible), hue rotation (no frozen implementation; X1 legacy approximation shown only in Table 3), SMV (not implemented).
- No tuning: all methods use repository-frozen parameters. No train/val/test split exists *within* this evaluation because nothing is fitted; B1/B6 parameters were fitted earlier on eval_v2 DEV (M1, misaligned masks) and are held fixed. B1/B6 optimise under M1 and are scored under held-out S_BRE/S_VIE (PD).
- Statistics: per-scene means; 10 000-resample scene bootstrap (seed 20270601); exact two-sided sign-flip test (n=6 -> min p 0.03125); Holm within metric family; Hedges dz; k/n scenes. One prespecified confirmatory contrast: **B1 vs Enhanced, R_HO, PD**. Everything else exploratory.
- Ablation scope was cut to severities 0.4/1.0 (and port: PD, severity 1.0) under the 5-minute rule; the B1 ablation still took ~8 min wall (36 jobs, 6 workers) and the timing run ~9 min.

## Deviations
See DEVIATIONS_IEEE.md.
