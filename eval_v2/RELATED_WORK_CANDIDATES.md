# Related-work candidates (Track B). EVERY entry: **verify citation**. Written from memory; none was fetched or checked. No DOIs, page numbers or volumes are given because none were verified. Do not cite from this list without checking the source.
## CVD simulation and recolouring (used as models, baselines or context)
- Brettel, Vienot, Mollon, 1997, JOSA A: dichromat colour-appearance simulation (basis of M3's projection; M3 is an approximation in Stockman-Sharpe cone space).
- Vienot, Brettel, Mollon, 1999, Color Research and Application: dichromat colourmaps for display legibility (M2 and the Vienot-style daltonisation X5/C4; constants in the code are from memory: verify).
- Machado, Oliveira, Fernandes, 2009, IEEE TVCG: physiologically based CVD simulation with severity (M1; colour-science provides the matrices).
- Kuhn, Oliveira, Fernandes, 2008, IEEE TVCG: naturalness-preserving recolouring for dichromats by mass-spring optimisation (X2 is an approximation at palette level).
- Machado and Oliveira, 2010, Computer Graphics Forum (EuroVis): real-time temporal-coherent colour contrast enhancement for dichromats (X3 approximation, no temporal term).
- Rasche, Geist, Westall, 2005 (IEEE Computer Graphics and Applications / Eurographics; venue uncertain): detail-preserving reproduction of colour images for monochromats and dichromats (X4 approximation).
- Huang et al., IEEE Signal Processing Letters, around 2007: information-preserving colour transformation for protanopia and deuteranopia (X1 approximation; year and authors uncertain).
- Fidaner, Lin, Ozguven, 2005 (unpublished project report): "Analysis of Color Blindness", the usual reference for error-redistribution daltonisation (C4, X5).
- Flatla and Gutwin, CHI 2012: situation-specific models of colour differentiation for recolouring (SSMRecolor); Flatla et al., CHI 2013: SPRWeb (X6 approximation, described from memory).
- supplied01 (eval/refs/supplied.bib): Personalized Image Recoloring for Color Vision Deficiency Compensation, IEEE Trans. Multimedia 24, 2022. NOT implemented: needs the paper at eval_v2/refs/supplied01.*. No supplied01 result exists.
## Colour science and image metrics
- CIEDE2000: Sharma, Wu, Dalal, 2005, Color Research and Application (implementation notes); CIE 142-2001.
- Oklab: Ottosson, 2020 (web article, not peer reviewed). CAM16-UCS: Li et al., 2017, Color Research and Application.
- Stockman and Sharpe, 2000, Vision Research: cone fundamentals (colour-science dataset).
- SSIM: Wang, Bovik, Sheikh, Simoncelli, 2004, IEEE TIP. MS-SSIM: Wang, Simoncelli, Bovik, 2003. S-CIELAB: Zhang and Wandell, 1997.
- kim2024localcontrast (supplied.bib): layered difference representation for local contrast; used only as inspiration for the local-contrast preservation metric (not a reimplementation).
## Statistics and optimisation
- Wilcoxon 1945; Holm 1979 (Scandinavian Journal of Statistics); Friedman 1937; Nemenyi 1963 (thesis); Demsar 2006 (JMLR) on comparing methods over multiple data sets.
- Efron bootstrap (1979); cluster (scene-level) bootstrap as a general practice.
- L-BFGS-B: Byrd, Lu, Nocedal, Zhu, 1995. CMA-ES: Hansen and Ostermeier (2001) and the `cma` package.
## Gaps (no candidate named; do not invent)
- A fitted psychometric curve for colour-difference detection (the Weibull in the code is hand-set).
- Published human evaluations of recolouring in 3D scenes; none is cited here.
