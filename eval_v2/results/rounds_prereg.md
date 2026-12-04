# Round hypotheses (written 2026-12-04 before any tune.py run; order fixed in the pre-registration: R1 B1, R2 B2, R3 B3, R4 B4, R5 B6, R6 B7; B5, B8, cue augmentation not attempted)
- R1 B1 maximin palette assignment. H: raises robust rate (R_M2, R_all) and neighbour gain over Enhanced at similar S-CIELAB; may lower Kendall tau (discrete assignment ignores relationships).
- R2 B2 constrained L-BFGS-B. H: raises neighbour gain and R_all more than B1 (continuous search), with the displacement term controlling S-CIELAB; slower.
- R3 B3 CMA-ES. H: global search escapes B2's local minima, higher R_all than B2; slower; Pareto set over the fidelity weight reported.
- R4 B4 MDS stress. H: higher Kendall tau and task AUC (structure preserving), lower R_M2 than B2.
- R5 B6 hybrid (B1 init, B2 refine). H: at least as good as the better of B1 and B2 on R_all.
- R6 B7 spatially aware weights. H: lower S-CIELAB and higher task AUC than B2 at equal R by spending the separation budget on large, adjacent pairs.
