# CGVR research materials

This subfolder contains the focused CVD research review and comparison artifacts for SemanticVision's colour vision deficiency work. The broader manuscript at [`../README.md`](../README.md) and the source evaluation reports remain authoritative for experiment methods, preregistered outcomes, and detailed results.

- [`literature_review.md`](literature_review.md): verified related work; IEEE Access publications are clearly identified.
- [`paper_comparison.csv`](paper_comparison.csv): study-by-study comparison with unavailable details marked “Not reported”.
- [`research_gap_matrix.csv`](research_gap_matrix.csv): evidence-linked gaps and project status.
- [`experiment_inventory.csv`](experiment_inventory.csv): configured benchmark experiments, frozen evaluation families, and explicit not-measured items.
- [`references.bib`](references.bib): selected academic references.

Legally accessible PDFs saved in the category folders:

- [2020 Li et al., saliency-based correction, *Computational Visual Media*](CVD_Correction/2020_Li_SaliencyBasedCorrection.pdf)
- [2021 Zhu and Mao, recolouring survey](CVD_Correction/2021_ZhuMao_CVDRecolorSurvey.pdf)
- [2022 Zhu et al., personalized recolouring](CVD_Correction/2022_Zhu_PersonalizedRecoloring.pdf)
- [2021 Cwierz et al., VR colour-test validity](3D_Visualisation_Accessibility/2021_Cwierz_VRColorValidity.pdf)

The IEEE Access Li et al. 2020 correction paper is CC BY 4.0 and its full text was inspected, but the publisher PDF endpoint returned HTTP 418 and the author-hosted endpoint returned HTTP 403; no local PDF was created. The local `CVD_Correction/2020_Li_SaliencyBasedCorrection.pdf` is the *Computational Visual Media* paper (DOI 10.1007/s41095-020-0172-x), not the IEEE Access paper. The Huang et al. metric paper's publisher endpoint returned 403 and repository endpoint failed; it remains DOI-linked. The remaining selected articles are linked in the bibliography. No paywall was bypassed, and no placeholders were created. See [`../MAIN_IEEE_ACCESS_PAPERS.md`](../MAIN_IEEE_ACCESS_PAPERS.md) for the verified shortlist.

## Authoritative implementation and result records

- [`docs/CGVR_RESEARCH.md`](../../docs/CGVR_RESEARCH.md): focused research chapter and complete experiment inventory.
- [`docs/RESULTS_FULL.md`](../../docs/RESULTS_FULL.md): frozen Track A and Track B results.
- [`paper/09_results_other_components.md`](../09_results_other_components.md): solver, allocator, lighting, calibration, stability, and other component experiments.
- [`paper/figures/`](../figures/): existing result figures; their data sources and labels are indexed in [`paper/14_figure_index.md`](../14_figure_index.md).
- [`paper/01_background_related_work.md`](../01_background_related_work.md), [`paper/12_novelty_claims_reviewer_matrix.md`](../12_novelty_claims_reviewer_matrix.md): audited citations and novelty ledger for the broader manuscript.
