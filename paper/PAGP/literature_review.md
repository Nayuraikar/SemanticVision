# PAGP related work and verified evidence comparison

## Scope and search outcome

This review covers the three IEEE Access papers specified for the PAGP audit. They were selected because they demonstrate CPU/GPU/hybrid execution, workload-dependent speedups, or GPU scheduling on numerically intensive workloads. None computes CIEDE2000, performs observer-conditioned colour transforms, or evaluates colour-vision-deficiency correction. They are methodological context, not performance baselines.

A broader search found no IEEE Access paper that reports a parallel CIEDE2000 kernel for CVD-aware palettes. Absence of a hit is not proof that no such work exists, and this is not a systematic review.

Verification method: bibliographic metadata was checked against Crossref and OpenAlex records; full text was read from the publisher PDFs where legally accessible. All three IEEE Access papers are gold open access under CC BY 4.0, and their publisher PDFs are stored in [`IEEE_Access_Papers/`](IEEE_Access_Papers/). Retrieval date: 2026-12-11. No paywall was bypassed.

## 1. Black et al. (2025): hardware-agnostic Euclidean distance transforms

**Record.** D. Black, W. Li, Q. Zhang, and S. Molloi, "Accelerating Euclidean Distance Transforms: A Fast and Flexible Approach With Multi-Vendor GPU, Multi-Threading, and Multi-Language Support," *IEEE Access*, vol. 13, pp. 44636-44649, 2025. DOI [10.1109/ACCESS.2025.3548563](https://doi.org/10.1109/ACCESS.2025.3548563). IEEE Xplore document 10912438. Received 14 February 2025; accepted 2 March 2025; published 5 March 2025.

**Problem and method.** Exact Euclidean distance transforms (EDTs) are used in image processing, medical imaging, and graphics. The authors implement Felzenszwalb-style exact EDTs in Julia with Python bindings and a hardware-agnostic backend layer supporting NVIDIA CUDA, AMD ROCm, Apple Metal, and Intel oneAPI. They compare against single- and multi-threaded CPU EDT implementations and apply the transform to a Hausdorff-distance loss and to skeletonization.

**Verified hardware (Table 1 of the paper).** Intel Core i7-9700K CPU; NVIDIA A100-PCIE-40GB (CUDA); AMD Radeon RX 7900 XTX (AMDGPU/ROCm); Apple M1 (Metal); Intel Iris Xe Graphics (oneAPI). Benchmarks cover 2D arrays from 8x8 to 4096x4096 and 3D volumes from 1^3 to 256^3 voxels.

**Reported results (paper-reported, not reproduced here).** For 2D, speedups range from 3.45x at 64x64 to 215.38x at 4096x4096 versus the fastest CPU method; the abstract summarises this as up to 250x. For 3D, the CUDA path reaches 409.09x at 256^3 versus multi-threaded Felzenszwalb; the abstract summarises up to 400x. Application-level gains are 7.4x for the Hausdorff-loss use and up to 88x for skeletonization. These are different workloads and baselines.

**Limitations stated by the authors.** A hardware-agnostic layer may sacrifice vendor-specific optimisations (CUDA libraries/intrinsics, HIP/ROCm features, Metal Performance Shaders). Metal and oneAPI are slower than CUDA/AMDGPU in their tests. GPU dispatch overhead can dominate for small arrays, and large data can exceed VRAM. Direct GPU implementations in Python are provided only for CUDA. The generic algorithm may be slower than a GPU-specific algorithm.

**Relevance to PAGP.** Strongest match for the portability and workload-size argument: it reports genuine multi-vendor GPU support, compares against CPU baselines, and separates kernel speedup from application speedup. It also shows that a GPU is not uniformly faster. It does not compute CIEDE2000 and its speedups must not be numerically compared with PAGP's.

## 2. D'Orto et al. (2021): CPU/GPU/hybrid Newton-Raphson power flow

**Record.** M. D'Orto, S. Sjöblom, L. S. Chien, L. Axner, and J. Gong, "Comparing Different Approaches for Solving Large Scale Power-Flow Problems With the Newton-Raphson Method," *IEEE Access*, vol. 9, pp. 56604-56615, 2021. DOI [10.1109/ACCESS.2021.3072338](https://doi.org/10.1109/ACCESS.2021.3072338). IEEE Xplore document 9399417. Received 22 March 2021; accepted 4 April 2021; published 9 April 2021.

**Problem and method.** Newton-Raphson power flow spends most of its time solving linear systems at each iteration. The authors implement six direct-solver approaches: two CPU-only, two GPU-only, and two hybrid, using LU or QR factorisation. The best hybrid assembles the Jacobian on the GPU, performs first-iteration preprocessing with KLU on the CPU, factorises on the GPU, and solves on the CPU.

**Verified hardware and data.** Platform 1: Kebnekaise/HPC2N node with Intel Xeon Gold 6132 CPU and NVIDIA V100 with 32 GB HBM2; GCC 8.3.0, CUDA 10.1.243. Platform 2: Intel Xeon Broadwell CPU with 128 GB DDR4 and NVIDIA Tesla P100 with 16 GB HBM2. Inputs are MATPOWER cases; the largest has 25,000 buses. Six fixed Newton iterations are used for comparison.

**Reported results (paper-reported).** CPU LU can outperform GPU cuSOLVER even for larger cases. The best hybrid reaches 9.6x on the P100 and 13.1x on the V100 versus the baseline CPU version for 25,000 buses. Against the CPU KLU solver the maximum hybrid gain is 4.8x. Peak measured double-precision performance on the V100 is 687.1 GFlop/s. The paper reports that hybrid versions perform best across its cases.

**Limitations stated by the authors.** Only two hardware platforms and cases up to 25,000 buses are tested. The study uses fixed iteration counts and does not compare against iterative linear solvers or other direct-solver libraries. The authors call for larger problems and more hardware.

**Relevance to PAGP.** Closest conceptual match for heterogeneous scheduling: it shows that stage-level CPU/GPU placement, not "GPU everywhere", can win, and that a CPU path can beat a GPU library. PAGP instead partitions independent candidate batches by a tuned threshold and fraction. The workloads and data dependencies differ, so the 9.6x/13.1x values are not PAGP baselines.

## 3. Hor et al. (2025): octree/AABB triangle collision detection in Unity3D

**Record.** K. Hor, N.-J. Sung, J. Ma, M.-H. Choi, and M. Hong, "A Fast Parallel Processing Algorithm for Triangle Collision Detection Based on AABB and Octree Space Slicing in Unity3D," *IEEE Access*, vol. 13, pp. 4759-4773, 2025. DOI [10.1109/ACCESS.2024.3525025](https://doi.org/10.1109/ACCESS.2024.3525025). IEEE Xplore document 10820353. Received 3 November 2024; accepted 29 December 2024; published 2 January 2025.

**Problem and method.** Real-time collision detection must reject disjoint objects cheaply and then test the remaining triangle pairs precisely. The authors combine octree spatial slicing, axis-aligned bounding boxes (AABBs), and Möller triangle-intersection tests. The GPU path uses Unity3D compute shaders written in HLSL; the CPU path is described as a single-thread program.

**Verified hardware (Table 3 of the paper).** Windows 10 Pro; Intel Core i7-7700K at 3.6 GHz; NVIDIA RTX 3070 Ti with 24 GB VRAM as stated in the paper; 32 GB RAM; Unity 2022.3.26f1; HLSL Shader Model 5.0. The stated 24 GB VRAM does not match common RTX 3070 Ti specifications, but it is what the paper reports and is not corrected here.

**Reported results (paper-reported).** The paper reports frame-rate improvements from 1.01x to 45.62x when the Tri-level2 bounding-box relation is applied versus no bounding box. Examples: sphere 477.29 vs 471.19 fps (1.01x), torus 410.14 vs 35.93 fps, Stanford bunny 372.8 vs 21.8 fps, Stanford armadillo 229.05 vs 5.02 fps. It reports real-time (>=30 fps) simulation of 265 sphere, 88 torus, 52 bunny, and 30 armadillo models with GPU compute.

**Limitations stated by the authors.** The conclusion explicitly says the study does not provide an effective direct CPU-versus-GPU comparison because the CPU implementation could not be executed effectively at the compared scale. Results depend on GPU VRAM and hardware. The headline 1.01x-45.62x range is therefore a bounding-box/algorithm comparison, not a controlled device speedup. More octree subdivision is not always faster on CPU.

**Relevance to PAGP.** Useful for spatial pruning and concurrent primitive testing, and as a cautionary example about baseline definition: a "fastest configuration" range is not a CPU/GPU speedup. PAGP has no spatial structure and uses a sequential reference plus explicit numerical gates, so the two cannot be compared numerically.

## Comparison with PAGP

| work | parallel approach | verified hardware | workload | reported result | what it does not establish |
|---|---|---|---|---|---|
| Black et al. 2025 | Multithreaded CPU plus CUDA/ROCm/Metal/oneAPI GPU backends in Julia/Python | i7-9700K; A100 40 GB; RX 7900 XTX; Apple M1; Intel Iris Xe | 2D/3D EDT, Hausdorff loss, skeletonization | Up to 215.38x (2D) and 409.09x (3D) in the tested sizes; abstract rounds to 250x/400x; 7.4x and up to 88x at application level | No CIEDE2000, no observer transform, no colour-correction decision |
| D'Orto et al. 2021 | CPU, GPU, and staged hybrid LU/QR direct solvers | Xeon Gold 6132 + V100 32 GB; Xeon Broadwell + P100 16 GB | MATPOWER power flow up to 25,000 buses | Hybrid 9.6x (P100) and 13.1x (V100) vs CPU; CPU LU can beat GPU cuSOLVER | No colour metric; sparse solve dependencies differ from independent pairs |
| Hor et al. 2025 | Octree/AABB culling plus HLSL compute-shader triangle tests | i7-7700K; RTX 3070 Ti (24 GB stated); 32 GB RAM | Unity3D rigid-body collision, several mesh sizes | 1.01x-45.62x FPS improvement from bounding-box relation; explicit no direct CPU-vs-GPU comparison | Not a device speedup; no colour metric |
| PAGP M1 v3 | Sequential / NEON / OpenMP / Metal / candidate-level hybrid | Apple M1 MacBook Air, 4P+4E, 8 GB | `night_all`, 3,828,370 CIEDE2000 distances | 586.988 ms sequential; hybrid-75 41.473 ms (14.15x) | Single machine; kernel only; no end-to-end solver or human outcome |
| PAGP M5 | Same backends, newly tuned policy | Apple M5 MacBook Air, 4P+6E, 16 GB | `night_all`, 3,828,370 CIEDE2000 distances | 284.001 ms sequential; hybrid-75 14.979 ms (18.96x); selected hybrid-50 24.619 ms (11.54x) | Separate run; not pooled with M1; no cross-device claim |

## What the three-paper set does not establish

- No paper computes CIEDE2000 or an observer-conditioned colour transform.
- No paper reports CVD palette correction or a perceptual-validity endpoint.
- No paper provides a speedup that can be used as a PAGP baseline.
- The set does not cover the full parallel-colour literature, GPU colour-difference libraries, or non-IEEE-Access CIEDE2000 implementations.
- The set does not validate PAGP's numerical tolerances or its hybrid scheduling policy.

## Selection rationale

- **Black et al. 2025** is the strongest IEEE Access match for multi-vendor GPU portability, CPU/GPU comparison, and workload-size-dependent gains.
- **D'Orto et al. 2021** is the strongest match for staged CPU/GPU hybrid placement and for reporting cases where the CPU wins.
- **Hor et al. 2025** is retained as the third paper because it demonstrates GPU compute in a 3D engine and explicitly exposes the baseline problem; it is not used as a speedup baseline.

The two CGVR papers are reviewed separately in [`../CGVR/literature_review.md`](../CGVR/literature_review.md) and are not mixed into this performance review.
