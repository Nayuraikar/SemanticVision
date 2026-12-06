# 07_v3_2_r4_contrasts_conf32

Source: docs/final_eval_v3/v3_2/tables/r4_contrasts_conf32.tex
Status label: CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists)
Caption (copied): [CONFIRMATORY-V3.2] R4: B1 minus comparator per metric (sep=R_HO, kend, ssim, comp), mixed model and cluster-robust CIs, leave-one-scene-out survival.

| contrast | metric | n | n_scenes | diff | mm_ci | cr_ci | mm_p_holm | loso_survives | supported |
|---|---|---|---|---|---|---|---|---|---|
| B1-Enhanced | sep | 87 | 6 | 0.648 | [0.562,0.727] | [0.538,0.758] | 0.000 | True | True |
| B1-Standard | sep | 87 | 6 | 0.673 | [0.594,0.748] | [0.580,0.767] | 0.000 | True | True |
| B1-Kuhn08 | sep | 87 | 6 | 0.698 | [0.581,0.875] | [0.492,0.904] | 0.000 | True | True |
| B1-M | O10 | sep | 87 | 6 | 0.527 | [0.229,0.775] | [0.171,0.883] | 0.000 | True |
| B1-err_shift | sep | 87 | 6 | 0.644 | [0.480,0.761] | [0.473,0.815] | 0.000 | True | True |
| B1-random | sep | 87 | 6 | 0.185 | [0.106,0.251] | [0.085,0.286] | 0.000 | True | True |
| B1-hue_rot | sep | 87 | 6 | 0.762 | [0.658,0.831] | [0.680,0.843] | 0.000 | True | True |
| B1-Enhanced | kend | 87 | 6 | -0.100 | [-0.204,-0.008] | [-0.237,0.037] | 0.069 | False | False |
| B1-Standard | kend | 87 | 6 | -0.105 | [-0.184,-0.030] | [-0.207,-0.003] | 0.025 | True | True |
| B1-Kuhn08 | kend | 87 | 6 | -0.188 | [-0.310,-0.110] | [-0.320,-0.056] | 0.000 | True | True |
| B1-M | O10 | kend | 87 | 6 | -0.102 | [-0.194,0.003] | [-0.251,0.047] | 0.069 | False |
| B1-err_shift | kend | 87 | 6 | -0.146 | [-0.263,-0.043] | [-0.302,0.010] | 0.025 | True | False |
| B1-random | kend | 87 | 6 | 0.448 | [0.290,0.572] | [0.234,0.662] | 0.000 | True | True |
| B1-hue_rot | kend | 87 | 6 | -0.191 | [-0.317,-0.087] | [-0.359,-0.023] | 0.003 | True | True |
| B1-Enhanced | ssim | 87 | 6 | -0.009 | [-0.020,0.000] | [-0.022,0.004] | 0.238 | False | False |
| B1-Standard | ssim | 87 | 6 | -0.014 | [-0.022,-0.006] | [-0.024,-0.004] | 0.003 | True | True |
| B1-Kuhn08 | ssim | 87 | 6 | -0.015 | [-0.028,-0.003] | [-0.035,0.004] | 0.087 | True | False |
| B1-M | O10 | ssim | 87 | 6 | 0.006 | [-0.014,0.024] | [-0.025,0.037] | 1.000 | False |
| B1-err_shift | ssim | 87 | 6 | -0.007 | [-0.025,0.011] | [-0.036,0.022] | 1.000 | False | False |
| B1-random | ssim | 87 | 6 | 0.073 | [0.064,0.084] | [0.059,0.087] | 0.000 | True | True |
| B1-hue_rot | ssim | 87 | 6 | 0.006 | [-0.008,0.021] | [-0.015,0.028] | 1.000 | False | False |
| B1-Enhanced | comp | 87 | 6 | 0.322 | [-0.024,0.592] | [-0.154,0.797] | 0.070 | True | False |
| B1-Standard | comp | 87 | 6 | 0.345 | [0.062,0.570] | [-0.041,0.730] | 0.030 | True | False |
| B1-Kuhn08 | comp | 87 | 6 | 0.483 | [0.244,0.703] | [0.108,0.858] | 0.000 | True | True |
| B1-M | O10 | comp | 87 | 6 | 0.483 | [0.244,0.703] | [0.108,0.858] | 0.000 | True |
| B1-err_shift | comp | 87 | 6 | 0.471 | [0.230,0.698] | [0.091,0.851] | 0.000 | True | True |
| B1-random | comp | 87 | 6 | 0.483 | [0.244,0.703] | [0.108,0.858] | 0.000 | True | True |
| B1-hue_rot | comp | 87 | 6 | 0.483 | [0.244,0.703] | [0.108,0.858] | 0.000 | True | True |
