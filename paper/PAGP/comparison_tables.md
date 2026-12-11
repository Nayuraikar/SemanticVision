# PAGP comparison tables A-D

Tables A-D keep published work and SemanticVision measurements in separate columns. Published speedups are not ranked against PAGP speedups: the algorithms, baselines, hardware, and workloads differ.

## Table A. Literature versus implementation

| dimension | Black et al. 2025 (IEEE Access) | Hor et al. 2025 (IEEE Access) | D'Orto et al. 2021 (IEEE Access) | SemanticVision PAGP |
|---|---|---|---|---|
| Problem | Exact 2D/3D Euclidean distance transform | Real-time triangle collision detection in Unity3D | Sparse linear solve inside Newton-Raphson power flow | Observer-conditioned CIEDE2000 pair distances |
| Parallel unit | Array/voxel grid | Triangle pair after octree/AABB culling | Solver stage (assembly, factorisation, solve) | Candidate / observer / palette pair |
| CPU | Single- and multi-threaded EDT | Single-thread path; not directly compared | LU/QR CPU solvers; KLU | Sequential C++20, ARM NEON, OpenMP |
| GPU | CUDA, ROCm, Metal, oneAPI | HLSL compute shader | cuSOLVER / GLU, V100 and P100 | Apple Metal with double-float arithmetic |
| Hybrid | Not reported as a hybrid execution result | CPU/GPU roles described; no direct comparison | Staged CPU/GPU placement; 9.6x P100, 13.1x V100 | Candidate-level CPU+GPU split; M1 14.15x, M5 18.96x on `night_all` |
| Workload size | 8x8 to 4096x4096 (2D); 1^3 to 256^3 (3D) | Mesh-dependent; 400/2,500 frames | Up to 25,000 buses | 642 to 4,128,768 distances |
| Numerical gate | Exact EDT and application accuracy | Precise intersection; tolerances not reported | Solver comparisons; tolerances not used here | CPU bit-identical; GPU dE00 <= 1e-9, near-neutral <= 1e-5, Lab <= 1e-10 |
| Headline result | Up to 215.38x (2D), 409.09x (3D) in tested sizes; abstract 250x/400x | 1.01x-45.62x FPS from bounding-box relation; explicitly not a CPU-vs-GPU speedup | Hybrid 9.6x/13.1x; CPU LU can beat GPU cuSOLVER | M1 v3 14.15x; M5 18.96x (separate runs; not pooled) |
| Main limitation for PAGP | Different metric and data layout | Different workload and baseline | Different data dependencies | Single machine; Metal-only GPU; kernel only |

## Table B. Backend performance (same-run medians)

M1 v3 and M5 are separate sessions. Do not compare rows across the two blocks as a device-generation benchmark.

### B1. M1 v3, 2026-12-05, `night_all` (3,828,370 distances, held out)

| backend | median (ms) | speedup vs same-run sequential | notes |
|---|---:|---:|---|
| Sequential C++ | 586.988 | 1.00x | 35 samples |
| ARM NEON | 447.524 | 1.31x | single-thread SIMD |
| OpenMP-10-guided | 134.031 | 4.38x | best CPU multi-thread row in this run |
| Apple Metal | 56.899 | 10.32x | max abs dE00 2.32e-12 |
| Hybrid-75 | 41.473 | 14.15x | selected policy setting |
| Hybrid-policy | 41.835 | 14.03x | policy chose hybrid-75 |

### B2. M5, 2026-12-09, `night_all` (3,828,370 distances, held out)

| backend | median (ms) | speedup vs same-run sequential | notes |
|---|---:|---:|---|
| Sequential C++ | 284.001 | 1.00x | 15 samples |
| ARM NEON | 234.524 | 1.21x | single-thread SIMD |
| OpenMP-10-guided | 44.803 | 6.34x | best CPU multi-thread row in this run |
| Apple Metal | 18.936 | 15.00x | correctness gate passed |
| Hybrid-75 | 14.979 | 18.96x | fixed 75% GPU fraction |
| Hybrid-policy | 24.619 | 11.54x | selected hybrid-50 policy |

### B3. Small-workload regime, 642 distances (`day150_b1`)

| run | sequential | NEON | Metal | Hybrid-75 | interpretation |
|---|---:|---:|---:|---:|---|
| M1 v3 | 0.091 ms | 0.068 ms (1.34x) | 0.418 ms (0.22x) | 0.407 ms (0.22x) | GPU dispatch cost dominates |
| M5 | 0.050 ms | 0.038 ms (1.31x) | 0.243 ms (0.21x) | 0.256 ms (0.20x) | launch+sync about 0.197 ms in the report |

## Table C. Architecture and scheduling

| dimension | Published work | PAGP implementation |
|---|---|---|
| Parallel decomposition | EDT grid; collision triangle pairs after spatial culling; power-flow solver stages | Independent candidate/observer/entry transforms, then independent pair distances |
| Scheduling | Multi-thread CPU; per-stage CPU/GPU placement; compute-shader dispatch | Tuned minimum-distance threshold plus GPU fraction; whole candidates are assigned to CPU or GPU |
| Synchronisation | GPU kernels and solver-stage hand-offs | GPU submit, concurrent CPU slice, wait, ordered concatenation |
| Dispatch overhead handling | Reported as size-dependent; not modelled universally | Measured crossover; small workloads stay on CPU below the policy threshold |
| Precision strategy | Not the focus | CPU double reference; GPU double-float with safe math and CPU fallback |
| Integration | Inside the target application | Standalone; not imported by the live correction solver |

## Table D. Contribution matrix

| dimension | Black 2025 | Hor 2025 | D'Orto 2021 | PAGP |
|---|---|---|---|---|
| CPU parallelisation | Demonstrated | Not reported (single-thread CPU path) | Demonstrated | Demonstrated |
| SIMD optimisation | Not reported | Not reported | Discussed; SIMD evidence not established here | Demonstrated (NEON, two doubles) |
| GPU acceleration | Demonstrated (multi-vendor) | Demonstrated (HLSL) | Demonstrated | Demonstrated (Metal) |
| Hybrid CPU-GPU execution | Not reported as a hybrid result | Roles described; direct comparison absent | Demonstrated | Demonstrated |
| Workload-aware scheduling | Demonstrated across sizes | Spatial culling / octree levels | Stage placement across solver variants | Tuned threshold and fraction |
| CIEDE2000-specific acceleration | Not applicable | Not applicable | Not applicable | Demonstrated |
| Numerical correctness gate | Partially demonstrated | Partially demonstrated | Partially demonstrated | Demonstrated |
| Small-workload evaluation | Demonstrated | Demonstrated | Demonstrated | Demonstrated |
| Large-workload evaluation | Demonstrated | Demonstrated | Demonstrated | Demonstrated |
| Integration with CVD correction | Not applicable | Not applicable | Not applicable | Not integrated; kernel workload only |
