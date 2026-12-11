# Main IEEE Access papers for SemanticVision

Audit date: 2026-12-11. This file selects the strongest IEEE Access papers for the two research components and records what was verified. CGVR (colour-vision-deficiency simulation, correction, and perception) and PAGP (parallel CIEDE2000 computation) are kept separate. No performance number is treated as a perceptual result, and no perceptual result is treated as a performance baseline.

Verification rule: bibliographic metadata was checked against Crossref, OpenAlex, and the publisher record; full text was read from a publisher PDF or an accessible full-text view. No paper, DOI, result, hardware configuration, or human study was invented. Where a detail could not be verified, it is marked **not verified**.

## Selection summary

| component | rank | paper | why it is selected | DOI | local copy |
|---|---|---|---:|---|---|
| PAGP | 1 | Black, Li, Zhang, Molloi (2025), multi-vendor Euclidean distance transforms | Strongest IEEE Access match for CPU/GPU comparison, multi-vendor GPU portability, and workload-size-dependent gains | [10.1109/ACCESS.2025.3548563](https://doi.org/10.1109/ACCESS.2025.3548563) | [PDF](PAGP/IEEE_Access_Papers/2025_Black_EuclideanDistanceTransforms.pdf) |
| PAGP | 2 | D'Orto, Sjöblom, Chien, Axner, Gong (2021), hybrid Newton-Raphson power flow | Strongest match for staged CPU/GPU placement and for reporting cases where the CPU beats the GPU | [10.1109/ACCESS.2021.3072338](https://doi.org/10.1109/ACCESS.2021.3072338) | [PDF](PAGP/IEEE_Access_Papers/2021_DOrto_PowerFlowNewtonRaphson.pdf) |
| PAGP | 3 | Hor, Sung, Ma, Choi, Hong (2025), octree/AABB collision detection in Unity3D | GPU compute in a 3D engine plus an explicit warning that a fastest-configuration range is not a CPU-vs-GPU speedup | [10.1109/ACCESS.2024.3525025](https://doi.org/10.1109/ACCESS.2024.3525025) | [PDF](PAGP/IEEE_Access_Papers/2025_Hor_TriangleCollisionUnity3D.pdf) |
| CGVR | 1 | Li, Feng, Fan (2020), saliency-consistency image re-colourization | Direct CVD correction with a subjective study and objective saliency metrics; closest IEEE Access correction paper | [10.1109/ACCESS.2020.2993300](https://doi.org/10.1109/ACCESS.2020.2993300) | no local PDF; see note |
| CGVR | 2 | Cwierz, Díaz-Barrancas, Gil Llinás, Pardo (2021), VR colour-test validity | Human validation of a VR colour-vision test; directly relevant to display-condition caveats | [10.1109/ACCESS.2021.3118438](https://doi.org/10.1109/ACCESS.2021.3118438) | [PDF](CGVR/3D_Visualisation_Accessibility/2021_Cwierz_VRColorValidity.pdf) |

No other IEEE Access paper from 2020 onward was found that both (a) directly addresses CVD correction or simulation and (b) provides enough verified evidence for a meaningful comparison. This is a bounded search result, not a systematic review.

## PAGP papers

### 1. Black et al. (2025): hardware-agnostic Euclidean distance transforms

**Record.** D. Black, W. Li, Q. Zhang, and S. Molloi, "Accelerating Euclidean Distance Transforms: A Fast and Flexible Approach With Multi-Vendor GPU, Multi-Threading, and Multi-Language Support," *IEEE Access*, vol. 13, pp. 44636-44649, 2025. DOI [10.1109/ACCESS.2025.3548563](https://doi.org/10.1109/ACCESS.2025.3548563). IEEE Xplore 10912438. CC BY 4.0.

**Method.** Exact 2D/3D Euclidean distance transforms implemented in Julia with Python bindings. A backend layer supports NVIDIA CUDA, AMD ROCm, Apple Metal, and Intel oneAPI. The paper compares against single- and multi-threaded CPU implementations and applies the transform to a Hausdorff-distance loss and skeletonization.

**Verified hardware (Table 1).** Intel Core i7-9700K; NVIDIA A100-PCIE-40GB; AMD Radeon RX 7900 XTX; Apple M1; Intel Iris Xe Graphics. Workloads: 2D arrays 8x8 to 4096x4096; 3D volumes up to 256^3.

**Reported findings.** 2D speedups from 3.45x at 64x64 to 215.38x at 4096x4096 versus the fastest CPU method; the abstract rounds this to 250x. 3D up to 409.09x at 256^3; the abstract rounds to 400x. Application-level gains: 7.4x for Hausdorff loss and up to 88x for skeletonization. These are distinct workloads and baselines.

**Limitations.** Hardware-agnostic code may lose vendor-specific optimisations; Metal and oneAPI are slower than CUDA/AMDGPU in the tests; small arrays are dispatch-bound; VRAM limits large data; Python direct GPU support is CUDA-only.

**Relevance.** Best available IEEE Access evidence that multi-vendor GPU portability is feasible and that speedups depend on array size and application level. It does not compute CIEDE2000 and is not a PAGP baseline.

### 2. D'Orto et al. (2021): hybrid CPU/GPU power-flow solve

**Record.** M. D'Orto, S. Sjöblom, L. S. Chien, L. Axner, and J. Gong, "Comparing Different Approaches for Solving Large Scale Power-Flow Problems With the Newton-Raphson Method," *IEEE Access*, vol. 9, pp. 56604-56615, 2021. DOI [10.1109/ACCESS.2021.3072338](https://doi.org/10.1109/ACCESS.2021.3072338). IEEE Xplore 9399417. CC BY 4.0.

**Method.** Six direct linear-solver approaches (two CPU-only, two GPU-only, two hybrid) using LU or QR factorisation. The best hybrid assembles the Jacobian on the GPU, performs first-iteration preprocessing with KLU on the CPU, factorises on the GPU, and solves on the CPU.

**Verified hardware.** Intel Xeon Gold 6132 + NVIDIA V100 32 GB HBM2 (Kebnekaise/HPC2N; GCC 8.3.0, CUDA 10.1.243); Intel Xeon Broadwell + 128 GB DDR4 + NVIDIA Tesla P100 16 GB HBM2. MATPOWER cases up to 25,000 buses; six fixed Newton iterations.

**Reported findings.** Best hybrid: 9.6x on P100 and 13.1x on V100 versus the CPU baseline; 4.8x versus the CPU KLU solver; 687.1 GFlop/s peak double precision on V100. CPU LU can outperform GPU cuSOLVER even for larger cases.

**Limitations.** Two platforms, cases up to 25,000 buses, fixed iteration count, no iterative-solver comparison, no larger problems or other hardware.

**Relevance.** Supports the PAGP design choice of measuring the whole hybrid call and treating CPU/GPU placement as an empirical scheduling problem. The workloads are sparse solves, not independent colour distances.

### 3. Hor et al. (2025): octree/AABB collision detection in Unity3D

**Record.** K. Hor, N.-J. Sung, J. Ma, M.-H. Choi, and M. Hong, "A Fast Parallel Processing Algorithm for Triangle Collision Detection Based on AABB and Octree Space Slicing in Unity3D," *IEEE Access*, vol. 13, pp. 4759-4773, 2025. DOI [10.1109/ACCESS.2024.3525025](https://doi.org/10.1109/ACCESS.2024.3525025). IEEE Xplore 10820353. CC BY 4.0.

**Method.** Octree spatial slicing + AABB culling + Möller triangle-intersection tests. The GPU path uses Unity3D compute shaders in HLSL; the CPU path is a single-thread program.

**Verified hardware (Table 3).** Windows 10 Pro; Intel Core i7-7700K at 3.6 GHz; NVIDIA RTX 3070 Ti with 24 GB VRAM as stated in the paper; 32 GB RAM; Unity 2022.3.26f1; HLSL Shader Model 5.0. The stated 24 GB VRAM does not match common published RTX 3070 Ti specifications; it is reported as stated, not corrected.

**Reported findings.** 1.01x-45.62x frame-rate improvement from the Tri-level2 bounding-box relation versus no bounding box. Examples: sphere 477.29 vs 471.19 fps, torus 410.14 vs 35.93 fps, bunny 372.8 vs 21.8 fps, armadillo 229.05 vs 5.02 fps. Real-time simulation of 265 sphere / 88 torus / 52 bunny / 30 armadillo models at >=30 fps with GPU compute.

**Limitations.** The authors explicitly state that the study does not provide an effective direct CPU-vs-GPU comparison because the CPU implementation could not be run effectively at the compared scale. Results are VRAM-dependent. The 1.01x-45.62x range is a bounding-box/algorithm comparison, not a device speedup.

**Relevance.** Useful for spatial pruning and concurrent primitive testing, and as a baseline-clarity warning. PAGP has no spatial structure and uses a sequential reference with numerical gates.

## CGVR papers

### 1. Li, Feng, and Fan (2020): saliency-consistency image re-colourization

**Record.** J. Li, X. Feng, and H. Fan, "Saliency Consistency-Based Image Re-Colorization for Color Blindness," *IEEE Access*, vol. 8, pp. 88558-88574, 2020. DOI [10.1109/ACCESS.2020.2993300](https://doi.org/10.1109/ACCESS.2020.2993300). IEEE Xplore 9090216. CC BY 4.0.

**Method.** Image retrieval selects a semantically similar image set. Co-saliency detection compares standard and CVD-simulated images. An image whose salient region is stable across the two views is chosen as a reference; the target image is grayscaled and recoloured using that reference's colour scheme, so the recoloured image and its CVD simulation keep saliency closer to the standard view.

**Evaluation.** Three image examples (flowers, puppets, natural landscape) with saliency AUC/AP/F-measure and RMS/MAE comparisons. Experiments used an Intel i7 at 3.6 GHz, 16 GB RAM, a GTX 980, and MATLAB R2018a. The subjective study recruited 7 green-blind participants (5 male, 2 female; age 36.4 +/- 15.2) and 7 standard-vision participants (4 male, 3 female; age 37.6 +/- 14.3). Fourteen images were shown for 3 seconds each on a colour-corrected 1366x768 display; participants pointed to salient regions. The paper reports M5 (their method) at 0.8163 +/- 0.0263 mean accuracy on the simple-background group, with M5 ranked best among five methods in both groups.

**Limitations.** Image-domain saliency, not dynamic 3D scenes or object/task semantics. The exact simulator provenance is not fully specified. The study is small and single-site. The objective saliency metrics are example-specific, not a pooled general effect. The local file [`CGVR/CVD_Correction/2020_Li_SaliencyBasedCorrection.pdf`](CGVR/CVD_Correction/2020_Li_SaliencyBasedCorrection.pdf) is the *Computational Visual Media* paper (DOI 10.1007/s41095-020-0172-x), not this IEEE Access paper.

**Access note.** The IEEE Access article is CC BY 4.0. The publisher PDF endpoint returned HTTP 418 in this environment and the author-hosted endpoint returned HTTP 403; no local PDF was stored. Bibliographic metadata was verified via Crossref, OpenAlex, and DOAJ, and the article text was inspected through an accessible full-text view. This is a local-file gap, not a metadata gap.

**Relevance.** Closest IEEE Access correction paper and the only selected one with a CVD subjective study. It supports saliency/attention as an evaluation dimension but does not establish 3D object-level accessibility or a CIEDE2000 benefit.

### 2. Cwierz et al. (2021): validity of a VR colour-vision test

**Record.** H. Cwierz, F. Díaz-Barrancas, J. Gil Llinás, and P. J. Pardo, "On the Validity of Virtual Reality Applications for Professional Use: A Case Study on Color Vision Research and Diagnosis," *IEEE Access*, vol. 9, pp. 138215-138224, 2021. DOI [10.1109/ACCESS.2021.3118438](https://doi.org/10.1109/ACCESS.2021.3118438). IEEE Xplore 9606610. CC BY 4.0.

**Method.** A virtual Farnsworth-Munsell 100 Hue test is compared with the physical test on the same observers. The HMD is an HTC Vive; the virtual scene is chromatically characterised. Twenty observers (14 men, 6 women; ages 20-56) took part, including 17 classified normal and 3 classified defective; each observer completed the test five times in randomised order across different days.

**Reported findings.** Physical and virtual scores correlate at Pearson r = 0.98 (99% confidence, p < 0.001). Mean CIEDE2000 colour difference between 12 physical and virtual FM-100 caps is 1.5 with standard deviation 0.4, which the authors treat as accurate reproduction. Diagnosis is equivalent, but there is a slight scale difference indicating greater difficulty with the HMD.

**Limitations.** Small sample (20 observers, 3 with CVD). The method depends on prior chromatic characterisation of the VR hardware/software. It validates a test, not a correction algorithm. It does not evaluate SemanticVision-style object recolouring or dynamic scenes.

**Relevance.** Direct evidence that display/VR conditions must be validated before colour-vision conclusions are drawn. It supports the CGVR limitation that simulated observer outputs are not automatically valid in a new display environment. It is not a correction baseline.

## Component separation

| question | CGVR | PAGP |
|---|---|---|
| What is measured? | Colour separation, preservation, task proxies, calibration, simulated observer behaviour | Kernel latency, speedup, numerical deviation |
| Primary metric | CIEDE2000; CAM16-UCS as an alternative check | Wall-clock time; same-run sequential ratio |
| Evidence type | Seeded simulation studies and image/scene metrics; no human correction study | Seeded benchmark runs on Apple laptops; no human data |
| Published IEEE Access anchors | Li 2020; Cwierz 2021 | Black 2025; D'Orto 2021; Hor 2025 |
| Claims not made | Human CVD benefit; real-world generalisation; NSGA-II result | End-to-end solver speedup; cross-vendor portability; perceptual benefit |

The two tracks share methodological standards (seeded runs, explicit baselines, held-out sets, negative results, traceable files) but not metrics. A faster PAGP kernel is not evidence of better correction, and a better CIEDE2000 separation is not evidence of a faster kernel.

## Traceability

- PAGP values: [`PAGP/benchmark_evidence_index.csv`](PAGP/benchmark_evidence_index.csv), [`PAGP/paper_comparison.csv`](PAGP/paper_comparison.csv), [`PAGP/comparison_tables.md`](PAGP/comparison_tables.md).
- CGVR values: [`CGVR/literature_review.md`](CGVR/literature_review.md), [`CGVR/paper_comparison.csv`](CGVR/paper_comparison.csv), [`CGVR/research_gap_matrix.csv`](CGVR/research_gap_matrix.csv).
- Combined map: [`RESEARCH_MAP.md`](RESEARCH_MAP.md).
- Combined result index: [`RESULTS_TRACEABILITY.csv`](RESULTS_TRACEABILITY.csv).
