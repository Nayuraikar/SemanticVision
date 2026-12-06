| Constant | Our value | Source | Verified | Evidence |
|---|---|---|---|---|
| Machado 2009 matrices, Protanomaly, severities 0..1 step 0.1 (core/perception/_machado_table.py) | max |ours - page| over 11x9 entries = 0.00e+00 | Machado, Oliveira, Fernandes, IEEE TVCG 15(6) 2009 (Vis 2009); matrices table on the authors' page www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html | yes | authors' page fetched (sources/machado_cvd_page.html), tables parsed programmatically, 33 matrices compared; paper PDF not fetched |
| Machado 2009 matrices, Deuteranomaly, severities 0..1 step 0.1 (core/perception/_machado_table.py) | max |ours - page| over 11x9 entries = 0.00e+00 | Machado, Oliveira, Fernandes, IEEE TVCG 15(6) 2009 (Vis 2009); matrices table on the authors' page www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html | yes | authors' page fetched (sources/machado_cvd_page.html), tables parsed programmatically, 33 matrices compared; paper PDF not fetched |
| Machado 2009 matrices, Tritanomaly, severities 0..1 step 0.1 (core/perception/_machado_table.py) | max |ours - page| over 11x9 entries = 0.00e+00 | Machado, Oliveira, Fernandes, IEEE TVCG 15(6) 2009 (Vis 2009); matrices table on the authors' page www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html | yes | authors' page fetched (sources/machado_cvd_page.html), tables parsed programmatically, 33 matrices compared; paper PDF not fetched |
| Machado matrices Protanomaly vs colour-science matrix_cvd_Machado2009 (used by eval/observers.m1_apply, sims_v3.s_mac) | max diff 0.00e+00 | colour-science (installed library; reference implementation of the same table) | yes | reference implementation output (colour.blindness.matrix_cvd_Machado2009), 0.0..1.0 step 0.1 |
| Machado matrices Deuteranomaly vs colour-science matrix_cvd_Machado2009 (used by eval/observers.m1_apply, sims_v3.s_mac) | max diff 0.00e+00 | colour-science (installed library; reference implementation of the same table) | yes | reference implementation output (colour.blindness.matrix_cvd_Machado2009), 0.0..1.0 step 0.1 |
| Machado matrices Tritanomaly vs colour-science matrix_cvd_Machado2009 (used by eval/observers.m1_apply, sims_v3.s_mac) | max diff 0.00e+00 | colour-science (installed library; reference implementation of the same table) | yes | reference implementation output (colour.blindness.matrix_cvd_Machado2009), 0.0..1.0 step 0.1 |
| Vienot RGB->LMS matrix [[17.8824,43.5161,4.11935],[3.45565,27.1554,3.86714],[0.0299566,0.184309,1.46709]] (core/perception/cvd.py VIENOT_RGB2LMS; eval_v2/observers2 V99_RGB2LMS; sims_v3 V_RGB2LMS) | max diff vs daltonlens comment block 0.0e+00 | Vienot, Brettel, Mollon 1999, Color Res Appl 24(4), eq. 4 (as reproduced in daltonlens convert.py comments, attributed to Fidaner 2005 and Vienot 1999) | yes (matches reference-implementation text; paper not fetched) | sources/daltonlens_convert.py.txt, LMSModel_sRGB_SmithPokorny75 comment |
| Vienot dichromat projection coefficients, protan: [2.02344, -2.52581] (cvd.py VIENOT_COEF) | max diff vs plane-normal derivation 4.1e-06 | Vienot 1999 eq. 5 (protan, deutan); tritan is not in the paper (daltonlens: 'not accurate for tritanopia') | yes (re-derived with reference algorithm; printed paper values not fetched) | algorithm = Simulator_Vienot1999 in sources/daltonlens_simulate.py.txt (n = cross(LMS(yellow),LMS(blue)); tritan: red x cyan), evaluated on our RGB->LMS |
| Vienot dichromat projection coefficients, deutan: [0.494207, 1.24827] (cvd.py VIENOT_COEF) | max diff vs plane-normal derivation 1.8e-06 | Vienot 1999 eq. 5 (protan, deutan); tritan is not in the paper (daltonlens: 'not accurate for tritanopia') | yes (re-derived with reference algorithm; printed paper values not fetched) | algorithm = Simulator_Vienot1999 in sources/daltonlens_simulate.py.txt (n = cross(LMS(yellow),LMS(blue)); tritan: red x cyan), evaluated on our RGB->LMS |
| Vienot dichromat projection coefficients, tritan: [-0.395913, 0.801109] (cvd.py VIENOT_COEF) | max diff vs plane-normal derivation 7.3e-01 | Vienot 1999 eq. 5 (protan, deutan); tritan is not in the paper (daltonlens: 'not accurate for tritanopia') | NO | algorithm = Simulator_Vienot1999 in sources/daltonlens_simulate.py.txt (n = cross(LMS(yellow),LMS(blue)); tritan: red x cyan), evaluated on our RGB->LMS |
| Vienot gamut-domain reduction eq. 2 constants (0.992052, 0.003974) protan; (0.957237, 0.0213814) deutan (sims_v3.V_SCALE) | as coded | Vienot 1999 eq. 2 | UNVERIFIED | no fetched source contains these constants (0 hits); not derivable from fetched text; they were typed from memory |
| Brettel anchor wavelengths 475/575 nm (protan, deutan) and 485/660 nm (tritan) (core/perception/cvd.py _ANCHORS; eval/observers.py M2; sims_v3 _ANCH) | 475, 575, 485, 660 | Brettel, Vienot, Mollon 1997 JOSA A 14(10), Sec. 3 (anchors) | yes (wavelengths appear in reference implementation; paper text not fetched) | sources/daltonlens_simulate.py.txt docstring (475, 575, 485, 660 nm) and xyz anchors; wavelength identity only, not the paper's own LMS values |
| M2 = Brettel-style projection in Stockman-Sharpe 2-deg cone space, LMS from least-squares fit to CIE 1931 CMFs (eval/observers.py _cones/_m2_full; relabelled M3 in eval_v2 observers2) | no printed constants; anchors from S&S table at 475/575/485/660 nm | Brettel 1997 algorithm + Stockman & Sharpe 2000 fundamentals (colour-science data) | UNVERIFIED (as the paper's model); numerical agreement with reference implementation reported in cross_check | reference-implementation output only: see cross_check rows vs daltonlens Brettel1997/StockmanSharpe2000 (different anchor XYZs and LMS fit, so equality is not expected) |
| M2 in eval_v2/observers2.py = Vienot-style dichromat projection ('constants from memory' per its own docstring) | uses V99_RGB2LMS and V99 rows above | Vienot 1999 | yes for protan/deutan constants via rows above; tritan row: NOT in paper | see Vienot rows; tritan plane is a Vienot-style approximation (reference implementation warns inaccurate) |

Cross-check against reference implementation (random seeded colours, linear sRGB, uint8-quantised input):

| ours | reference | kind | mean abs | p95 | frac<0.02 |
|---|---|---|---|---|---|
| core brettel (cvd.py) | daltonlens Brettel1997/SmithPokorny75 | protan | 0.0181 | 0.0564 | 0.659 |
| core brettel (cvd.py) | daltonlens Brettel1997/SmithPokorny75 | deutan | 0.0115 | 0.0348 | 0.793 |
| core brettel (cvd.py) | daltonlens Brettel1997/SmithPokorny75 | tritan | 0.0060 | 0.0170 | 0.977 |
| core brettel (cvd.py) | daltonlens Brettel1997/StockmanSharpe2000 | protan | 0.0709 | 0.2210 | 0.345 |
| core brettel (cvd.py) | daltonlens Brettel1997/StockmanSharpe2000 | deutan | 0.2896 | 0.7225 | 0.080 |
| core brettel (cvd.py) | daltonlens Brettel1997/StockmanSharpe2000 | tritan | 0.3890 | 0.8791 | 0.050 |
| S_BRE (sims_v3) | daltonlens Brettel1997/SmithPokorny75 | protan | 0.0074 | 0.0282 | 0.929 |
| S_BRE (sims_v3) | daltonlens Brettel1997/SmithPokorny75 | deutan | 0.0075 | 0.0242 | 0.922 |
| S_BRE (sims_v3) | daltonlens Brettel1997/SmithPokorny75 | tritan | 0.0123 | 0.0515 | 0.862 |
| S_BRE (sims_v3) | daltonlens Brettel1997/StockmanSharpe2000 | protan | 0.0904 | 0.2831 | 0.260 |
| S_BRE (sims_v3) | daltonlens Brettel1997/StockmanSharpe2000 | deutan | 0.3012 | 0.7559 | 0.076 |
| S_BRE (sims_v3) | daltonlens Brettel1997/StockmanSharpe2000 | tritan | 0.3891 | 0.8748 | 0.043 |
| M2 (eval/observers.m2_apply) | daltonlens Brettel1997/SmithPokorny75 | protan | 0.0064 | 0.0241 | 0.938 |
| M2 (eval/observers.m2_apply) | daltonlens Brettel1997/SmithPokorny75 | deutan | 0.0067 | 0.0211 | 0.944 |
| M2 (eval/observers.m2_apply) | daltonlens Brettel1997/SmithPokorny75 | tritan | 0.0304 | 0.1437 | 0.621 |
| M2 (eval/observers.m2_apply) | daltonlens Brettel1997/StockmanSharpe2000 | protan | 0.0903 | 0.2773 | 0.259 |
| M2 (eval/observers.m2_apply) | daltonlens Brettel1997/StockmanSharpe2000 | deutan | 0.3012 | 0.7522 | 0.076 |
| M2 (eval/observers.m2_apply) | daltonlens Brettel1997/StockmanSharpe2000 | tritan | 0.3952 | 0.8931 | 0.041 |
| core vienot (cvd.py) | daltonlens Vienot1999/SmithPokorny75 | protan | 0.0029 | 0.0067 | 1.000 |
| core vienot (cvd.py) | daltonlens Vienot1999/SmithPokorny75 | deutan | 0.0029 | 0.0065 | 1.000 |
| core vienot (cvd.py) | daltonlens Vienot1999/SmithPokorny75 | tritan | 0.1991 | 0.5031 | 0.056 |
| S_VIE (sims_v3) | daltonlens Vienot1999/SmithPokorny75 | protan | 0.0034 | 0.0066 | 1.000 |
| S_VIE (sims_v3) | daltonlens Vienot1999/SmithPokorny75 | deutan | 0.0086 | 0.0186 | 0.977 |
