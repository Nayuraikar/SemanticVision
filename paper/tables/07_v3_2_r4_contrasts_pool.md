# 07_v3_2_r4_contrasts_pool

Source: docs/final_eval_v3/v3_2/tables/r4_contrasts_pool.tex
Status label: EXPLORATORY or pooled (old masks)
Caption (copied): [EXPLORATORY-V3.2] R4: B1 minus comparator per metric (sep=R_HO, kend, ssim, comp), mixed model and cluster-robust CIs, leave-one-scene-out survival.

| contrast | metric | n | n_scenes | diff | mm_ci | cr_ci | mm_p_holm | loso_survives | supported |
|---|---|---|---|---|---|---|---|---|---|
| B1-Enhanced | sep | 184 | 12 | 0.675 | [0.609,0.731] | [0.607,0.743] | 0.000 | True | True |
| B1-Standard | sep | 184 | 12 | 0.694 | [0.635,0.745] | [0.634,0.755] | 0.000 | True | True |
| B1-Kuhn08 | sep | 184 | 12 | 0.626 | [0.541,0.750] | [0.503,0.749] | 0.000 | True | True |
| B1-M | O10 | sep | 184 | 12 | 0.574 | [0.416,0.723] | [0.408,0.739] | 0.000 | True |
| B1-err_shift | sep | 184 | 12 | 0.636 | [0.551,0.714] | [0.550,0.723] | 0.000 | True | True |
| B1-random | sep | 184 | 12 | 0.175 | [0.131,0.218] | [0.125,0.226] | 0.000 | True | True |
| B1-hue_rot | sep | 184 | 12 | 0.699 | [0.618,0.781] | [0.602,0.796] | 0.000 | True | True |
| B1-Enhanced | kend | 184 | 12 | -0.152 | [-0.228,-0.079] | [-0.239,-0.066] | 0.000 | True | True |
| B1-Standard | kend | 184 | 12 | -0.145 | [-0.209,-0.076] | [-0.220,-0.069] | 0.000 | True | True |
| B1-Kuhn08 | kend | 184 | 12 | -0.172 | [-0.261,-0.099] | [-0.264,-0.080] | 0.000 | True | True |
| B1-M | O10 | kend | 184 | 12 | -0.146 | [-0.226,-0.062] | [-0.239,-0.053] | 0.001 | True |
| B1-err_shift | kend | 184 | 12 | -0.152 | [-0.216,-0.088] | [-0.225,-0.080] | 0.000 | True | True |
| B1-random | kend | 184 | 12 | 0.460 | [0.375,0.530] | [0.370,0.550] | 0.000 | True | True |
| B1-hue_rot | kend | 184 | 12 | -0.246 | [-0.318,-0.181] | [-0.325,-0.166] | 0.000 | True | True |
| B1-Enhanced | ssim | 184 | 12 | -0.008 | [-0.014,-0.002] | [-0.015,-0.002] | 0.031 | True | True |
| B1-Standard | ssim | 184 | 12 | -0.014 | [-0.020,-0.007] | [-0.020,-0.008] | 0.000 | True | True |
| B1-Kuhn08 | ssim | 184 | 12 | -0.012 | [-0.019,-0.004] | [-0.020,-0.003] | 0.007 | True | True |
| B1-M | O10 | ssim | 184 | 12 | 0.009 | [-0.002,0.019] | [-0.004,0.022] | 0.258 | False |
| B1-err_shift | ssim | 184 | 12 | -0.003 | [-0.013,0.006] | [-0.015,0.009] | 0.499 | False | False |
| B1-random | ssim | 184 | 12 | 0.077 | [0.072,0.084] | [0.070,0.084] | 0.000 | True | True |
| B1-hue_rot | ssim | 184 | 12 | 0.011 | [0.003,0.019] | [0.001,0.021] | 0.031 | True | True |
| B1-Enhanced | comp | 184 | 12 | 0.418 | [0.178,0.550] | [0.215,0.622] | 0.000 | True | True |
| B1-Standard | comp | 184 | 12 | 0.429 | [0.252,0.552] | [0.255,0.604] | 0.000 | True | True |
| B1-Kuhn08 | comp | 184 | 12 | 0.576 | [0.407,0.697] | [0.402,0.750] | 0.000 | True | True |
| B1-M | O10 | comp | 184 | 12 | 0.576 | [0.407,0.697] | [0.402,0.750] | 0.000 | True |
| B1-err_shift | comp | 184 | 12 | 0.554 | [0.383,0.682] | [0.374,0.734] | 0.000 | True | True |
| B1-random | comp | 184 | 12 | 0.576 | [0.407,0.697] | [0.402,0.750] | 0.000 | True | True |
| B1-hue_rot | comp | 184 | 12 | 0.576 | [0.407,0.697] | [0.402,0.750] | 0.000 | True | True |
