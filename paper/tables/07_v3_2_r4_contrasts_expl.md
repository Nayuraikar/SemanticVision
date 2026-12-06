# 07_v3_2_r4_contrasts_expl

Source: docs/final_eval_v3/v3_2/tables/r4_contrasts_expl.tex
Status label: EXPLORATORY or pooled (old masks)
Caption (copied): [EXPLORATORY-V3.2] R4: B1 minus comparator per metric (sep=R_HO, kend, ssim, comp), mixed model and cluster-robust CIs, leave-one-scene-out survival.

| contrast | metric | n | n_scenes | diff | mm_ci | cr_ci | mm_p_holm | loso_survives | supported |
|---|---|---|---|---|---|---|---|---|---|
| B1-Enhanced | sep | 97 | 6 | 0.699 | [0.599,0.787] | [0.583,0.816] | 0.000 | True | True |
| B1-Standard | sep | 97 | 6 | 0.713 | [0.625,0.791] | [0.604,0.822] | 0.000 | True | True |
| B1-Kuhn08 | sep | 97 | 6 | 0.561 | [0.429,0.703] | [0.375,0.748] | 0.000 | True | True |
| B1-M | O10 | sep | 97 | 6 | 0.616 | [0.470,0.792] | [0.412,0.820] | 0.000 | True |
| B1-err_shift | sep | 97 | 6 | 0.629 | [0.535,0.739] | [0.501,0.758] | 0.000 | True | True |
| B1-random | sep | 97 | 6 | 0.166 | [0.115,0.222] | [0.094,0.239] | 0.000 | True | True |
| B1-hue_rot | sep | 97 | 6 | 0.643 | [0.531,0.785] | [0.471,0.815] | 0.000 | True | True |
| B1-Enhanced | kend | 97 | 6 | -0.200 | [-0.307,-0.092] | [-0.328,-0.071] | 0.001 | True | True |
| B1-Standard | kend | 97 | 6 | -0.180 | [-0.279,-0.071] | [-0.310,-0.050] | 0.003 | True | True |
| B1-Kuhn08 | kend | 97 | 6 | -0.157 | [-0.294,-0.011] | [-0.333,0.019] | 0.035 | False | False |
| B1-M | O10 | kend | 97 | 6 | -0.185 | [-0.323,-0.058] | [-0.342,-0.028] | 0.009 | True |
| B1-err_shift | kend | 97 | 6 | -0.158 | [-0.244,-0.073] | [-0.250,-0.067] | 0.001 | True | True |
| B1-random | kend | 97 | 6 | 0.471 | [0.407,0.534] | [0.392,0.550] | 0.000 | True | True |
| B1-hue_rot | kend | 97 | 6 | -0.295 | [-0.354,-0.235] | [-0.350,-0.240] | 0.000 | True | True |
| B1-Enhanced | ssim | 97 | 6 | -0.008 | [-0.014,0.001] | [-0.016,0.001] | 0.200 | False | False |
| B1-Standard | ssim | 97 | 6 | -0.014 | [-0.022,0.000] | [-0.025,-0.004] | 0.151 | True | False |
| B1-Kuhn08 | ssim | 97 | 6 | -0.008 | [-0.012,-0.003] | [-0.014,-0.003] | 0.008 | True | True |
| B1-M | O10 | ssim | 97 | 6 | 0.012 | [0.002,0.021] | [-0.000,0.024] | 0.089 | False |
| B1-err_shift | ssim | 97 | 6 | -0.000 | [-0.007,0.008] | [-0.009,0.009] | 0.949 | False | False |
| B1-random | ssim | 97 | 6 | 0.081 | [0.075,0.090] | [0.072,0.089] | 0.000 | True | True |
| B1-hue_rot | ssim | 97 | 6 | 0.015 | [0.008,0.022] | [0.006,0.024] | 0.000 | True | True |
| B1-Enhanced | comp | 97 | 6 | 0.505 | [0.388,0.622] | [0.368,0.642] | 0.000 | True | True |
| B1-Standard | comp | 97 | 6 | 0.505 | [0.368,0.633] | [0.340,0.670] | 0.000 | True | True |
| B1-Kuhn08 | comp | 97 | 6 | 0.660 | [0.512,0.787] | [0.494,0.825] | 0.000 | True | True |
| B1-M | O10 | comp | 97 | 6 | 0.660 | [0.512,0.787] | [0.494,0.825] | 0.000 | True |
| B1-err_shift | comp | 97 | 6 | 0.629 | [0.446,0.781] | [0.430,0.828] | 0.000 | True | True |
| B1-random | comp | 97 | 6 | 0.660 | [0.512,0.787] | [0.494,0.825] | 0.000 | True | True |
| B1-hue_rot | comp | 97 | 6 | 0.660 | [0.512,0.787] | [0.494,0.825] | 0.000 | True | True |
