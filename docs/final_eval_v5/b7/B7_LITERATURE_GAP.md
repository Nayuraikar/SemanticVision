# B7 LITERATURE GAP (research only; 2026-12-06)

Builds on `docs/final_eval_v5/research_audit/LITERATURE_REVIEW.md` (read its section 0 on verification limits: most publisher full texts were blocked; evidence tiers T1 = page read, T2 = search snippet only; no DOI was resolved on a publisher page). Four extra searches were run for this gate (multi-view/multi-image CVD recolouring; minimax/worst-case palettes across viewing conditions; consistent colour across multiple visualisations; view-consistent 3D colour editing). **"Not found" means not found by this search, not "does not exist".** No database queries (IEEE Xplore, ACM DL, Scopus) were possible.

## 1. Question
Does prior work already (a) correct colours for CVD jointly over several camera views of a 3D scene, (b) assign one shared material colour per object across views under confusability constraints, or (c) optimise worst-view / lower-quantile separation across views?

## 2. What was found

### 2a. Multi-view or multi-image CVD correction: nothing direct found
- No paper was found that targets multi-view 3D scenes or photo collections with a shared CVD colour mapping (the search engine's own summary says the same).
- Related statements (T2, snippets only; not read in full):
  - A 2021 Biomedical Optics Express paper (DOI string `10.1364/BOE.439324` as shown by the search listing; title and authors not obtained) treats recolouring as gamut mapping and is described as noting that earlier single-image work did not guarantee consistent colour perception when an object appears in multiple photographs. **Closest conceptual overlap; must be read.**
  - A patent (USPTO 12620145, "Luminance-preserving and temporally stable daltonization") describes remapping that is consistent across additional images in a sequence. Patents are not literature; Ebelin et al. (Eurographics 2023, T1 abstract read) is the corresponding paper: temporal stability of a per-pixel colour transform.
  - Ribeiro and Gomes (ACM Computing Surveys 2019, T2) are reported to list colour consistency among three perceptual requirements for recolouring; consistency is an established evaluation criterion, not a new one.
  - LiteSTAR (arXiv 2611.32140, 24 Nov 2026, preprint, T1 partial): temporal consistency in video; temporal, not cross-camera.
- Hue4U (T1 partial) and the UIST 2024 AR system (T1 partial) operate per frame or with a global transform; no cross-view objective found.

### 2b. Worst-case / robust palette optimisation: generic, not view-based
- No paper with a minimax or lower-quantile objective over camera views for CVD was found. A patent snippet describes adjusting palette colours against several colour-blindness conditions at once (a max-min style objective in spirit, over observers, not views), and ColorMaker (arXiv 2401.15032) optimises accessible colormaps by simulated annealing (T2). Robust optimisation across conditions is a generic technique; applying it across views is not shown in anything found, but the technique itself is not new.

### 2c. View-consistent recolouring exists outside CVD
- PaletteNeRF (arXiv 2212.12871, T1 partial), RecolorNeRF (ACM MM 2023, DOI `10.1145/3581783.3611957`, T1 partial; user study; its stated motivation is that per-view editing is view-inconsistent), TVCG 2022 exemplar colour transfer for 3D models (T2; combines results rendered from multiple views), VIRGi (arXiv 2603.02986) and a 2026 palette-3DGS paper (arXiv 2609.03897) (T1 partial). Multi-view consistency in editing is therefore well established; its metrics are mostly qualitative, PSNR/SSIM/LPIPS, or learned consistency losses and CLIP scores (arXiv 2511.22228, DGE 2404.18929 per search summaries, T2). None involves CVD or confusability constraints.

### 2d. Shared colour assignment across views in visualisation
- Fixing each category's colour once in a shared mapping across charts is standard practice and a stated design goal (EU Data Visualisation Guide, vendor documentation, a 2024 arXiv hierarchical-grid paper that names per-level independent assignment as the problem, and SemanticColor, EuroVis 2013 which predates the 2019 window) (T2). None addresses CVD confusability under varying view-dependent rendering.

### 2e. Semantic / logical-object grouping
- Nothing found tying CVD correction to logical-object (assembly) sharing. Object-based recolouring is advocated in a survey (T2, unverified) and in one segmentation-guided method on paintings (EANN 2020, T2).

## 3. Does B7 add something technically distinct?
| element | prior art found | distinct? |
|---|---|---|
| Shared colour per object across views | consistency criterion in recolouring surveys (T2); shared category colours in visualisation; palette/layer sharing in NeRF recolouring | **No as an idea.** Distinct only in the CVD setting of fixed objects under view-dependent rendering |
| Gain-aware pair-view separation (confusability evaluated on view-specific rendered colours of one shared material colour) | not found | **Plausibly distinct; unverified.** It is also what makes the formulation necessary (probe: naive union collapses on g17 deutan: R_M3 0.34 vs 0.83 single-view-applied) |
| Aggregating over views (mean, lower quantile, worst view) | generic robust optimisation; multi-condition palette patent (observers, not views) | **Not new as a technique;** application to views not found |
| Preservation-constrained solve with hard Tier-1 lock | Tier-1 not found in the literature (see review); constrained recolouring (naturalness/contrast) is standard | Tier-1 combination: unchecked, narrow |
| Logical-object (part) sharing | nothing found | no data support here (6% of pairs), cannot be demonstrated |
| Evaluation: single-view vs multi-view fairness protocol with controls | no CVD multi-view protocol found; random/wrong-observer controls shown in this repo to matter | contribution is evaluative |
**Net:** B7 is an integration and evaluation contribution with a small method extension. A defensible technical distinction, if the experiment succeeds, is the gain-aware shared-material formulation with robust aggregation under a Tier-1 constraint, *to our knowledge*.

## 4. Statements allowed and not allowed
Allowed (conditional on the manual read list below): "To our knowledge, and within a non-exhaustive search, we did not find a CVD recolouring method that assigns one material colour per object jointly across camera views of a 3D scene while evaluating confusability on view-specific rendered colours and keeping a protected set unchanged."
Not allowed: "first multi-view CVD method"; "consistency across views has not been considered" (consistency is a stated criterion in the recolouring literature found, and the BOE 2021 snippet suggests an object-across-photographs consistency concern); "no worst-case formulation exists"; any claim that B7 beats published CVD methods (none were compared); any human-benefit claim; any citation of items marked T2 without reading them; any statement that depends on arXiv-only 2026 preprints as peer-reviewed.

## 5. Read before the plan is frozen
1. The 2021 Biomedical Optics Express recolouring paper (confirm title, authors, DOI, and what it says about objects across multiple photographs).
2. Ribeiro and Gomes 2019 (colour consistency criterion; object-based recolouring statements).
3. The 2021 Visual Computer survey (`10.1007/s00371-021-02240-0`) and CVD-MET (Optics Express 2022).
4. Ebelin et al. 2023 full text; Gillooly et al. 2025 and ColorAssist 2025 (do they use scene or multi-image context?).
5. Manual searches on IEEE Xplore, ACM DL and Springer for: "colour vision deficiency" with "multi-view", "multiple views", "3D scene", "consistent", "camera", "game", "VR".
