**Table 4. Baseline comparison, measured by our own experiments on identical scenes/observers (no numbers taken from the original papers)**

| Method | Reference | Implementation | Dataset | Protan R | Deutan R | Tritan R (S_BRE) | Preservation (Kendall PD) | Runtime/view | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Identity | -- | exact | v3.3 g28-g33 (6 scenes) | 0.170 [0.152, 0.189] | 0.168 [0.135, 0.192] | 0.381 [0.361, 0.402] | 0.721 [0.674, 0.767] | ~0 | control |
| Random (10 seeds) | -- | control: per-object random colour, Oklab L within 0.25, chroma kept | v3.3 g28-g33 (6 scenes) | 0.851 [0.836, 0.863] | 0.839 [0.826, 0.852] | 0.877 [0.866, 0.891] | 0.175 [0.140, 0.213] | ~0 | own control |
| Kuhn08 | Kuhn, Oliveira, Fernandes, IEEE TVCG 14(6) 2008 (full text not read; abstract only) | reproduced (palette-level core; image steps replaced by object palette; Verlet step untuned) | v3.3 g28-g33 (6 scenes) | 0.267 [0.123, 0.427] | 0.273 [0.157, 0.418] | 0.402 [0.331, 0.472] | 0.587 [0.522, 0.656] | 6.0 ms (p95 6.7) | own measurement |
| M&O10 | Machado & Oliveira, CGF 29(3) / EuroVis 2010 (author page + tutorial only; full text not read) | reproduced at image level, partial (dichromat model only; view-order sign continuity) | v3.3 g28-g33 (6 scenes) | 0.403 [0.320, 0.471] | 0.380 [0.255, 0.492] | 0.542 [0.450, 0.639] | 0.689 [0.622, 0.743] | 148.1 ms (p95 183.4) | own measurement |
| Error-shift | Daltonisation, Fidaner et al. 2005 (matrix not in source) | approximation under own name | v3.3 g28-g33 (6 scenes) | 0.313 [0.273, 0.356] | 0.329 [0.256, 0.402] | n/a | 0.695 [0.662, 0.736] | 18.0 ms (p95 20.4) | own measurement |
| Standard (C2) | SemanticVision shipped corrector v2 | own method (captured from running app) | v3.3 g28-g33 (6 scenes) | 0.323 [0.288, 0.353] | 0.241 [0.206, 0.276] | 0.519 [0.459, 0.579] | 0.673 [0.616, 0.718] | n/a (app corrector: see T09) | own measurement |
| Enhanced (C3) | SemanticVision shipped corrector v2.1 | own method (captured from running app) | v3.3 g28-g33 (6 scenes) | 0.369 [0.332, 0.408] | 0.334 [0.301, 0.368] | 0.554 [0.510, 0.589] | 0.624 [0.568, 0.668] | n/a (app corrector: see T09) | own measurement |
| B1 | SemanticVision experimental variant | own method (reference Python) | v3.3 g28-g33 (6 scenes) | 0.955 [0.941, 0.969] | 0.948 [0.935, 0.961] | 0.882 [0.835, 0.924] | 0.425 [0.368, 0.472] | ~0 | own measurement |
| B6 | SemanticVision research variant (B1 + L-BFGS-B) | own method | v3.3 g28-g33 (6 scenes) | 0.966 [0.944, 0.982] | 0.972 [0.950, 0.987] | 0.801 [0.757, 0.840] | 0.511 [0.438, 0.576] | ~0 | own measurement |

Published results reported by the original authors are NOT reproduced here (different data, protocols). Rasche05, Huang07 and 2018+ methods were not implemented (no reproducible text/code); see BASELINE_COMPARISON.md.
