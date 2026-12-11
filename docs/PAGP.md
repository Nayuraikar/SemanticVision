# PAGP research: parallel CIEDE2000 colour-distance computation

PAGP (Parallel Architecture and GPU Processing) is a **standalone kernel benchmark and research component**. It is not called by the live colour-correction solver. The `#/pagp` panel can benchmark copies of captured or live-frame workloads using a separate local service; those timings do not change a solver result. See [PAGP Demo](PAGP_DEMO.md), [kernel implementation notes](../native/README.md), and [the paper component record](../paper/03_components/pagp.md).

This chapter distinguishes implementation facts, published results, and SemanticVision measurements. Performance numbers are meaningful only with their workload and hardware conditions attached.

## 1. Introduction to Parallel Computing in SemanticVision

The PAGP kernel calculates perceived colour values and CIEDE2000 (`ΔE00`) distances for candidate palettes and simulated observers. Its input is shaped as candidates × palette entries × observers plus an indexed list of colour pairs. The output is a `ΔE00` value for each candidate, observer, and pair. Each output has a fixed index and can be computed independently after the corresponding colours have been transformed to CIELAB.

The repository confirms these backends: sequential C++20 reference; ARM NEON; OpenMP; Apple Metal; and hybrid CPU + Metal. Availability depends on the build target. NEON and Metal are not available in every build, and the native build provides stubs or omits features when unavailable.

## 2. Motivation for Parallel CIEDE2000 Computation

The measured distance is not a simple Euclidean RGB distance. PAGP applies optional chromatic adaptation, a colour-vision observer transform, conversion to CIELAB, then the CIEDE2000 formula. CIEDE2000 includes chroma compensation, hue angles and wrap rules, achromatic cases, and transcendental functions. For a large candidate palette set, the same stages recur over many candidate–observer–entry combinations and colour pairs.

That structure exposes parallel work, but does not guarantee a GPU win. A GPU call includes validation, host-side packing and conversion, command encoding and dispatch, synchronization, result conversion/readback, and rare CPU fallback work. For a small number of pairs, these costs can exceed the time saved by parallel execution. The kernel therefore measures workload sizes from hundreds of distances to several million and records the GPU stages separately.

## 3. IEEE Access Literature Review

The papers below establish relevant approaches to parallel numerical workloads, heterogeneous execution, and GPU evaluation. None of the three establishes that its kernel computes CIEDE2000 or performs CVD-aware colour correction. Their speedups are consequently context, not direct baselines.

### 3.1 Black et al., Euclidean distance transforms (2025)

**Research problem.** Exact Euclidean distance transforms (EDTs) are used in image processing, medical imaging, and graphics; the paper targets performance, implementation flexibility, and support across GPU vendors.

**Why parallelism is used.** Distance fields cover large 2D or 3D arrays. The work combines multithreaded CPU execution and massively parallel GPU processing to reduce transform time.

**Architecture and programming approach.** The authors describe a Julia implementation with Python bindings and GPU support for NVIDIA CUDA, AMD ROCm, Apple Metal, and Intel oneAPI. The published abstract also identifies applications in Hausdorff-distance loss for medical segmentation and distance-transform-based skeletonization. The full text (Table 1) reports an Intel Core i7-9700K CPU, an NVIDIA A100-PCIE-40GB, an AMD Radeon RX 7900 XTX, an Apple M1, and Intel Iris Xe Graphics.

**Hardware and evaluation.** The full text reports comparisons of 2D and 3D transforms against optimized CPU implementations. The tested 2D sizes run from 8×8 to 4096×4096 and the 3D volumes up to 256³. It reports 3.45× (64×64) to 215.38× (4096×4096) for 2D and up to 409.09× (256³) for 3D; the abstract rounds these to 250× and 400×. Application-level gains are 7.4× for the Hausdorff loss and up to 88× for skeletonization. These are distinct workloads and reported comparisons, not CIEDE2000 timings.

**Findings.** The work demonstrates the value of a portable backend strategy and reports that application-level gains differ from raw-kernel gains. A large transform-level speedup does not predict the speedup of a different metric or end-to-end application.

**Limitations for SemanticVision and lesson.** EDT is a spatial grid transform with different dependencies, arithmetic, data layout, and precision requirements from independent CIEDE2000 pair computations. Its reported speedups cannot be compared numerically with PAGP. SemanticVision can learn from explicit CPU/GPU comparisons, multiple workload sizes, and reporting downstream use separately from the microkernel.

**Difference from our work.** PAGP computes observer-conditioned CIELAB transformations and CIEDE2000 pair distances, has a CPU/GPU split backend, and validates output against a sequential double-precision reference. It is currently Apple Metal-specific for the GPU backend and does not demonstrate multi-vendor portability.

### 3.2 Hor et al., triangle collision detection in Unity3D (2025)

**Research problem.** The paper accelerates collision detection for moving 3D objects, using spatial subdivision to reduce candidate triangle checks while preserving precise triangle intersection tests.

**Why parallelism is used.** Candidate object and triangle checks create substantial work in complex scenes. An octree and axis-aligned bounding boxes (AABBs) reject disjoint regions; remaining checks can be processed concurrently.

**Architecture and programming approach.** The described method combines octree spatial slicing, AABB culling, and Möller triangle-intersection checks. Its GPU path uses Unity3D compute shaders written in HLSL. The article describes a CPU implementation as a single-thread program and a GPU-parallel implementation.

**Hardware and evaluation.** The full text (Table 3) reports Windows 10 Pro, an Intel Core i7-7700K at 3.6 GHz, an NVIDIA RTX 3070 Ti stated as having 24 GB VRAM, 32 GB RAM, Unity 2022.3.26f1, and HLSL Shader Model 5.0. The article reports CPU and GPU experiments using triangle-intersection performance and frame-rate measures across model sizes and octree levels. It reports performance improvements from 1.01× to 45.62× for its GPU collision-detection comparisons. The paper’s conclusion explicitly says that it does not provide an effective direct CPU-based versus GPU-based comparison because CPU computation could not be executed effectively for comparison. We therefore treat the 1.01–45.62 range as paper-reported algorithm results, not as a directly comparable device speedup.

**Findings.** Spatial culling and parallel execution can reduce the number and cost of independent geometric tests. More subdivision is not always better: the paper reports CPU performance can decline with overly detailed divide-and-conquer subdivision.

**Limitations for SemanticVision and lesson.** Collision tests use geometric pruning and irregular spatial structures; PAGP’s candidate-distance outputs do not use octrees or AABB culling. The CPU/GPU comparison caveat also highlights why benchmark baselines and device details matter. SemanticVision should report timed stages and avoid treating a fastest-algorithm comparison as a controlled backend comparison.

**Difference from our work.** PAGP runs a numeric perceptual colour metric over fixed indexed pairs. Its parallel partition is over candidate/observer/pair work, with a sequential CPU reference and numerical agreement checks. It does not solve triangle collision or spatial partitioning.

### 3.3 D’Orto et al., Newton–Raphson power flow (2021)

**Research problem.** Large electrical power-flow problems require repeated Newton–Raphson iterations. The paper identifies solving the linear equations at each iteration as a central computational cost.

**Why parallelism is used.** Large Jacobian systems motivate CPU, GPU, and heterogeneous execution, while different solver stages have different hardware and library characteristics.

**Architecture and programming approach.** The authors evaluate six direct linear-solver approaches: CPU, GPU, and hybrid variants using LU or QR factorization. Their best reported heterogeneous method assembles the Jacobian on the GPU, performs first-iteration preprocessing with KLU on the CPU, factors on the GPU, and solves on the CPU. This is staged heterogeneous placement rather than a simple fixed fraction of independent tasks.

**Hardware and evaluation.** The paper uses two hardware platforms: an Intel Xeon Gold 6132 with an NVIDIA V100 (32 GB HBM2), and an Intel Xeon Broadwell with an NVIDIA Tesla P100 (16 GB HBM2). It reports that CPU LU can beat GPU cuSOLVER, even on larger cases, while the best hybrid method reaches 9.6× on P100 and 13.1× on V100 versus the CPU baseline on a 25,000-bus case.

**Findings.** The fastest design depends on the algorithm stage and implementation, not simply whether the GPU is faster in isolation. CPU preprocessing or solving can remain beneficial, and GPU-only execution is not automatically the winner.

**Limitations for SemanticVision and lesson.** Sparse linear algebra has dependencies and data movement unlike PAGP’s independent pair calculations. Its bus-scale benchmark and hardware cannot be compared directly to colour distances. It nevertheless motivates measuring the whole hybrid call, identifying stage costs, and treating heterogeneous distribution as an empirical scheduling problem.

**Difference from our work.** PAGP partitions whole candidate batches between CPU and GPU, runs them concurrently, then concatenates corresponding output slices. Its current policy uses a tuned GPU fraction and minimum GPU-work threshold rather than algorithm-specific placement of separate solver stages.

## 4. Research Gap Analysis

The following statements distinguish what the cited sources say from the comparison we draw for SemanticVision.

| Category | Evidence and interpretation |
|---|---|
| Explicitly identified in cited papers | The EDT paper motivates performance, flexibility, and cross-platform compatibility. The collision paper notes CPU cost may rise with overly detailed subdivision and acknowledges it lacks an effective direct CPU/GPU comparison. The power-flow paper reports CPU LU outperforming GPU cuSOLVER in its tested cases and a hybrid pipeline outperforming its CPU baseline. |
| Inferred by comparing those methods with SemanticVision | These three publications do not establish performance for CIEDE2000, observer-conditioned colour transformations, or CVD-aware palette correction. CIEDE2000 has hue/chroma logic and transcendental operations that differ materially from EDT and triangle intersection. PAGP repeats comparisons across candidate palettes, observers, and pairs, so workload shape affects scheduling. GPU dispatch and synchronization can dominate small cases. Heterogeneous scheduling needs to account for batch size and CPU/GPU overlap. Small numerical deviations near hue boundaries or near-neutral colours can alter correction decisions. These are scope differences, not claims that no other relevant literature exists. |
| Demonstrated by this implementation | A sequential C++20 reference, explicit two-lane ARM NEON implementation, OpenMP CPU parallelism, Apple Metal GPU kernel using double-float arithmetic, CPU fallback for selected numerically delicate GPU pairs, and candidate-level CPU+GPU partition are implemented. CPU outputs are bit-identical to the reference in recorded validation; GPU outputs are checked against fixed tolerances. Captured workloads span hundreds to millions of distances. |
| Not demonstrated | PAGP does not establish cross-vendor GPU support, generalization beyond the tested Apple hardware, end-to-end solver speedup, user-perceived correction quality improvement caused by the kernel, or a universal optimal scheduling threshold. The live solver remains separate. |

This is a bounded gap statement based on the three specified papers and the project’s implementation audit. It is not a systematic review of all CIEDE2000, colour science, GPU, or colour-vision research.

## 5. Research Objectives

1. Implement a correct reference CIEDE2000 pipeline for observer-conditioned palette comparisons.
2. Compare scalar, CPU SIMD, CPU multithreading, GPU, and heterogeneous execution on the same workloads.
3. Preserve numerical trust through explicit CPU and GPU validation gates.
4. Measure small, medium, and large workloads so dispatch costs and workload crossover behavior remain visible.
5. Document the scope boundary between kernel performance and the live correction solver.

## 6. Proposed PAGP Architecture

The native workload stores linear RGB values for each candidate and palette entry, observer parameters, indexed colour pairs, and optional adaptation parameters. The output layout is candidate × observer × pair. The reference and optimized paths implement the same perception stages, but use different execution mechanisms.

The work is parallelisable because, once the input and observer parameters are fixed, each candidate/observer perceived colour can be calculated independently; after those Lab values exist, each requested pair distance is independent. Results are written to deterministic index-derived positions. Sequential execution provides the reference order and output layout.

```mermaid
flowchart LR
  W[RGB candidates + observers + pairs] --> P[Adaptation / observer transform / CIELAB]
  P --> L[Indexed Lab values]
  L --> D[Independent CIEDE2000 pair distances]
  D --> O[Ordered result array]
  P -. CPU NEON / OpenMP / Metal .-> L
  D -. CPU NEON / OpenMP / Metal .-> O
```

The live solver does not import or execute this kernel. `bench/pagp_live.py` builds a separate workload from a copied frame and reports timings through its own service. Those timings are diagnostic and transient; they must not be mixed with saved benchmark runs.

## 7. Parallel Execution Backends

| Backend | Verified role and implementation |
|---|---|
| Sequential C++20 | Scalar double-precision reference, validation, and baseline. |
| ARM NEON | Single-thread CPU SIMD; processes two doubles per vector for arithmetic and branch selection. Some transcendental operations remain scalar libm calls per lane. |
| OpenMP | CPU parallelism across candidate/observer/entry perception work and candidate/observer/pair distance work. An implicit barrier orders perception before distance evaluation. Supports static, guided, and dynamic schedules. |
| Apple Metal | GPU perception and distance passes using shared storage and two-float double-float arithmetic. Host code converts data, dispatches and synchronizes, reads results, and invokes selected CPU fallbacks. |
| Hybrid CPU + GPU | Splits whole candidates into disjoint CPU and Metal slices, submits GPU work, computes the CPU slice concurrently, waits, then concatenates outputs in candidate order. CPU side can use sequential, NEON, or OpenMP. |

CPU SIMD and OpenMP are separate backends, not stacked in the benchmark. Hybrid scheduling combines one selected CPU backend with Metal. The whole-candidate unit means a single candidate cannot be divided across CPU and GPU.

## 8. Hybrid Scheduling Strategy

The policy is run-specific. In the M1 v3 data, `policy.json` records `η = 24,514` distances and GPU fraction `g = 0.75`; the chosen setting was tuned using the designated tuning split and evaluated on held-out workloads. In the newer M5 run, the saved policy is `η = 11,556`, `g = 0.50`. These are separate experimental policies, not a universal constant.

The scheduler rounds `g × candidate_count` to a whole number of GPU candidates. If total distances are below the configured `min_gpu_distances`, it assigns no candidates to the GPU. A threshold is needed because GPU validation, buffer preparation, command submission, synchronization, conversion, and readback have fixed costs. Small workloads can finish sooner on CPU, and a split can make the CPU and GPU portions too small to amortize scheduling overhead. Large workloads can expose enough independent candidates to overlap CPU and GPU work.

The threshold and fraction must be tuned for a specific device, workload mix, and benchmark policy. The newer M5 run chose a different threshold/fraction than the M1 run, which is direct evidence against calling either setting generally optimal.

## 9. Experimental Setup

Two saved full benchmark sessions are used below, kept separate:

| Session | Hardware and conditions | Workload protocol |
|---|---|---|
| M1 v3, 2026-12-05 18:38 | Apple M1 MacBook Air, 4 performance + 4 efficiency CPU cores, 8 GB; macOS 27.2.1; Apple clang 21; AC at start, battery at end; Low Power Mode off; no thermal warning; load average rose from 1.53 to 8.90 during the run. | Seed 20261201; 7 rounds; measured workloads include tuning and held-out splits. Large rows have 35 samples, with workload-specific sampling in the saved CSV. |
| M5, 2026-12-09 13:58 | Apple M5 MacBook Air, 4 performance + 6 efficiency CPU cores, 16 GB; macOS 27.0; Apple clang 21; battery power, Low Power Mode off; no thermal warning; load average 2.10–2.61. | Seed 20261201; 3 rounds; same benchmark family and recorded tuning/held-out labels. Large rows have 35 samples. |

The benchmark times a native backend call; process startup and workload-file I/O are excluded. Reported GPU and hybrid `median_us` are end-to-end backend-call medians in this harness, including their backend-specific host and synchronization work. Stage columns are separately recorded. The M1 workload and M5 workload use the same number of distances for named cases, but their timing conditions and devices differ and must not be pooled.

## 10. Benchmark Methodology

The benchmark first checks backend correctness, then measures each configuration repeatedly in seeded/interleaved order. It records medians, tail summaries, environmental state, GPU stage times, and correctness deviation. CPU and GPU samples in a given session use the same native workload and reference baseline. Speedup is `sequential median ÷ backend median` from that same run and workload. The saved summary CSV contains computed speedups; times below are converted from microseconds to milliseconds (derived unit conversion), while speedups are copied from the same CSV.

The 2026-12-05 v3 policy was selected on a tuning split and evaluated on held-out workloads; the reported `night_all` and `day384_*` values are marked held-out, while `syn_large` is marked tuning. The 2026-12-09 session is a later fresh run with a newly tuned policy. Do not read a tuning-set best configuration as held-out evidence.

## 11. Numerical Correctness and Validation

The C++ sequential double-precision kernel is the reference. Acceptance tolerances in `native/tolerances.py` are `ΔE00 ≤ 1e-9`, near-neutral `ΔE00 ≤ 1e-5` when reference chroma is below `1e-6`, and per-component Lab `≤ 1e-10`; the published Sharma test values use a separate `5e-5` tolerance. CPU backends are required to be bit-identical to sequential. Metal and hybrid are checked against both sequential and the Python reference under those tolerances.

The Metal Shading Language path does not provide 64-bit floating point. PAGP therefore represents values as high+low float pairs, uses error-free two-sum/two-product operations and refined transcendental functions, and requires safe math. It flags hue discontinuity neighborhoods, near-achromatic pairs, and high chroma ratios for sequential CPU recomputation. This fallback exists because small Lab errors can be amplified by CIEDE2000’s hue/chroma behavior; ordinary float32 was measured to exceed tolerance.

The repository’s archived v3 release verification reports 294 runs passing, including CPU equality, GPU tolerance checks, and hybrid slice checks. Across those tests the maximum reported Metal `ΔE00` difference was approximately `2.5e-11`; this is a maximum from that validation campaign, not the maximum for every session. In the M1 benchmark session, individual recorded `night_all` GPU rows show `2.32e-12`, and `syn_large` hybrid shows `8.76e-12`. These should not be substituted for one another. Perceptual correction can make discrete candidate/threshold decisions, so a numerically plausible but incorrect distance could change which palette is selected.

## 12. Performance Results

### 12.1 M1, 2026-12-05: held-out large workload

`night_all` is 3,828,370 distances. The times and speedups below are from the same M1 summary CSV; times are shown in milliseconds after converting the recorded microseconds. CPU and GPU correctness gates passed.

| Backend | Median time (ms) | Speedup vs seq |
|---|---:|---:|
| Sequential | 586.988 | 1.00× |
| ARM NEON | 447.524 | 1.31× |
| OpenMP 10 guided | 134.031 | 4.38× |
| Metal | 56.899 | 10.32× |
| Hybrid 75% GPU | 41.473 | 14.15× |
| Hybrid policy | 41.835 | 14.03× |

The supplied D13 figures (579.8 ms sequential, 37.2 ms hybrid, 15.60×) do **not** match this preserved M1 v3 result. They are excluded as unverified rather than silently substituted. The earlier `docs/PAGP.md` 2026-12-02 session is yet another run, recorded under load and Low Power Mode, and is not combined with these values.

### 12.2 Large synthetic workload

For `syn_large` (4,128,768 distances) in the M1 v3 **tuning** data, the recorded sequential median is 687.900 ms and hybrid-75 median is 45.958 ms; the summary’s same-run speedup is 14.97×. Thus the previously suggested 16.07× is not supported by this result file. It is a tuning-set result, not held-out evidence.

The newer M5 run records `syn_large` sequential 349.972 ms, Metal 22.406 ms, and hybrid-75 18.247 ms (speedups 15.62× and 19.18× respectively), also from the tuning split. Do not compare those speedups as though the machine were unchanged.

### 12.3 M5: representative small and large workloads

`day150_b1` has 642 distances and is a captured tuning workload, **not** a persisted live-panel measurement. `night_all` has 3,828,370 distances and is held out. These two rows from the same M5 session show why a single workload size is insufficient.

| Workload | Backend | Median (ms) | Speedup vs same-workload seq |
|---|---|---:|---:|
| day150_b1 (642) | Sequential | 0.050 | 1.00× |
| day150_b1 (642) | NEON | 0.038 | 1.31× |
| day150_b1 (642) | OpenMP 10 guided | 0.048 | 1.04× |
| day150_b1 (642) | Metal | 0.243 | 0.21× |
| day150_b1 (642) | Hybrid 75% GPU | 0.256 | 0.20× |
| night_all (3.83M) | Sequential | 284.001 | 1.00× |
| night_all (3.83M) | NEON | 234.524 | 1.21× |
| night_all (3.83M) | OpenMP 10 guided | 44.803 | 6.34× |
| night_all (3.83M) | Metal | 18.936 | 15.00× |
| night_all (3.83M) | Hybrid 75% GPU | 14.979 | 18.96× |

The M5 session’s selected policy is hybrid-50, so the fixed-policy result is distinct from the hybrid-75 row: for `night_all`, hybrid-policy is 24.619 ms (11.54×). This illustration deliberately labels the GPU fraction for each strategy. For `day150_b1`, the report attributes about 0.197 ms to launch plus synchronization, against a 0.050 ms sequential call; with only one candidate, hybrid-75 rounds to one GPU candidate and zero CPU candidates. That observed fixed cost and candidate granularity explain why the small hybrid call did not benefit from splitting.

The proposed live-panel values (16.9 ms sequential, 2.28 ms hybrid, etc.) were not found in a saved result file. The live endpoint reports transient per-request timings, and the repository warns that one-round live values are not benchmark results. They are not included here.

### 12.4 Workload-size crossover evidence

In the M5 tuning rows, Metal is slower than sequential at 642 and 1,926 distances (0.21× and 0.29× speedup), remains slower at 3,852 (0.73×), and becomes faster by 7,704 (1.25×). OpenMP and NEON have different crossovers: at 642, NEON is 1.31× and OpenMP guided is 1.04×; at 3,852, OpenMP guided is 1.67×. This is measured evidence for the dispatch-overhead motivation, not a continuous curve or a universal threshold. The threshold used in that M5 policy is 11,556 distances, based on tuning choices and candidate granularity.

![Measured M5 PAGP execution times for a 642-distance workload and a 3.83-million-distance workload.](figures/pagp_m5_benchmarks.svg)

The chart uses only the saved M5 summary rows above; it does not interpolate between workload sizes. A tracked snapshot preserves the original run's [summary](../paper/data/pagp_m5_20261209/summary.csv), [raw timed samples](../paper/data/pagp_m5_20261209/samples.csv), [environment](../paper/data/pagp_m5_20261209/env.json), [policy](../paper/data/pagp_m5_20261209/policy.json), and [run report](../paper/data/pagp_m5_20261209/report.txt); the original files remain in the git-ignored `bench/results/pagp_gpu/20261209-135810/` directory. The M1 dataset is [v3 summary CSV](../paper/data/final_eval_v3__data__pagp_gpu_v3__20261205-183839__summary.csv), with [environment](../paper/data/final_eval_v3__data__pagp_gpu_v3__20261205-183839__env.json) and [policy](../paper/data/final_eval_v3__data__pagp_gpu_v3__20261205-183839__policy.json).

## 13. Published Research vs Our Results

| Research | Parallel approach | Hardware/platform | Workload | Reported performance | Relevance to SemanticVision |
|---|---|---|---|---|---|
| Black et al. (2025), EDT | Multithreaded CPU plus GPU implementations behind Julia/Python interfaces; CUDA, ROCm, Metal, oneAPI support | Intel Core i7-9700K; NVIDIA A100-PCIE-40GB; AMD Radeon RX 7900 XTX; Apple M1; Intel Iris Xe Graphics (full text, Table 1) | 2D/3D EDT; Hausdorff loss; skeletonization | Paper reports up to 250× (2D), 400× (3D), 7.4× for Hausdorff loss, and up to 88× for skeletonization; different baselines/workloads | GPU portability and application-vs-kernel evaluation are relevant. Not a CIEDE2000 comparison. |
| Hor et al. (2025), collision detection | Octree/AABB culling plus HLSL Unity compute-shader execution | Windows 10 Pro; Intel Core i7-7700K; NVIDIA RTX 3070 Ti (24 GB VRAM as stated); 32 GB RAM; Unity 2022.3.26f1 (full text, Table 3) | Triangle collision detection across object models and octree levels | Paper reports 1.01×–45.62× results, while its conclusion says it does not provide an effective direct CPU-vs-GPU comparison | Shows spatial workload pruning and the importance of baseline clarity. Not a directly comparable device speedup or colour metric. |
| D’Orto et al. (2021), power flow | CPU, GPU, and staged hybrid LU/QR linear solver approaches | Intel Xeon Gold 6132 + NVIDIA V100 32 GB; Intel Xeon Broadwell + NVIDIA Tesla P100 16 GB (full text) | Newton–Raphson power flow, largest case 25,000 buses | Best hybrid 9.6× on P100 and 13.1× on V100 vs CPU baseline, as reported by the paper | Supports workload-aware heterogeneous placement. Different algorithm, hardware, and metric. |
| SemanticVision PAGP, M1 v3 (2026-12-05) | Sequential / NEON / OpenMP / Metal / hybrid-75 | Apple M1 MacBook Air, 8 GB; loaded run, see experimental setup | `night_all`, 3,828,370 CIEDE2000 distances | 586.988 ms sequential; hybrid-75 41.473 ms; 14.15× (same-session summary) | Directly evaluates this project’s CIEDE2000 kernel; single-machine evidence. |
| SemanticVision PAGP, M5 (2026-12-09) | Sequential / NEON / OpenMP / Metal / hybrid-75 and hybrid-50 policy | Apple M5 MacBook Air, 16 GB; battery, low-power off; see experimental setup | `night_all`, 3,828,370 CIEDE2000 distances | 284.001 ms sequential; hybrid-75 14.979 ms (18.96×); hybrid policy 24.619 ms (11.54×) | Newer run and different tuned policy. Not pooled with M1. |

The 250×/400× EDT results must not be ranked against PAGP’s 14.15× or 18.96×: the algorithms, devices, workloads, and baselines differ. Where a cited work does not report a directly comparable metric or platform detail, this table says so rather than filling in assumptions.

## 14. Research Contribution Matrix

Labels describe what is documented in the cited paper or implementation, not overall research quality.

| Dimension | EDT paper | Collision paper | Power-flow paper | SemanticVision PAGP |
|---|---|---|---|---|
| CPU parallelisation | Demonstrated | Not reported (CPU path described as single-thread) | Demonstrated | Demonstrated |
| SIMD optimisation | Not reported | Not reported | Partially demonstrated (vectorized methods are discussed; specific SIMD evidence not established here) | Demonstrated (NEON arithmetic on two doubles) |
| GPU acceleration | Demonstrated | Demonstrated | Demonstrated | Demonstrated |
| Hybrid CPU-GPU execution | Not reported as a hybrid execution result | Partially demonstrated (CPU and GPU roles are described; direct comparison caveat) | Demonstrated | Demonstrated |
| Workload-aware scheduling | Partially demonstrated (multiple dimensions and applications) | Demonstrated (spatial culling/octree partition) | Demonstrated (stage placement and solver variants) | Demonstrated (tuned threshold and fraction; candidate-level split) |
| CIEDE2000-specific acceleration | Not applicable | Not applicable | Not applicable | Demonstrated |
| Numerical correctness validation | Partially demonstrated (exact EDT and application accuracy are described) | Partially demonstrated (precise intersection algorithm; numeric tolerance details not verified) | Partially demonstrated (numerical study; tolerance details not verified) | Demonstrated (reference comparison and fixed tolerances) |
| Small-workload performance evaluation | Demonstrated (array-size range in paper figures) | Demonstrated (varying object/model sizes) | Demonstrated (multiple power-flow cases) | Demonstrated (642+ distances and further sizes) |
| Large-workload performance evaluation | Demonstrated | Demonstrated | Demonstrated | Demonstrated |
| Integration with CVD-aware colour-correction pipeline | Not applicable | Not applicable | Not applicable | Partially demonstrated (kernel workload is derived from the domain, but live solver integration is explicitly absent) |

## 15. Discussion

The records support three bounded conclusions. First, CPU SIMD offers modest gains in these runs, while OpenMP and Metal are more effective as the independent workload grows. Second, Metal is substantially slower than the CPU reference for the smallest recorded workload, making dispatch and synchronization relevant to practical scheduling. Third, hybrid performance is workload- and device-dependent: it improves the largest cases in the M1 and M5 runs but does not win for every medium or small case, and the selected fraction differs across runs.

Published papers reinforce the methodological point that a GPU does not win every phase or workload. PAGP’s own data also show why one aggregate speedup is insufficient: the small captured case and the multi-million-distance case lead to different backend rankings.

## 16. Limitations

- Benchmark timing evidence is from Apple laptops and does not establish performance on other CPUs, GPUs, operating systems, or display hardware.
- The M1 v3 run experienced substantial system load during the run; the M5 run is a separate and newer machine condition, not a controlled same-device replication.
- Run-to-run comparison across machines is not a controlled architecture study. Do not infer generational device speedup from these two runs.
- GPU execution is Metal-specific; multi-vendor portability like that in the EDT paper is not implemented.
- The benchmark measures the kernel call, not the full live correction solver. PAGP is disconnected from that solver.
- Live-panel timings are request-local and not persisted as comparable repeated benchmark samples.
- Current hybrid policy tuning is specific to the tested machine and workload split. A broader cross-device tuning study remains undone.
- The literature review is limited to the three requested publications. Other relevant colour-science and parallel-computing work may exist.
- Full text and hardware tables for the three IEEE Access papers were verified from their CC BY publisher PDFs (stored in `paper/PAGP/IEEE_Access_Papers/`). The collision paper states 24 GB VRAM for an RTX 3070 Ti, which does not match common device specifications; it is reported as stated rather than corrected.

## 17. Conclusion

SemanticVision PAGP provides a verified set of CPU, SIMD, GPU, and hybrid implementations for observer-conditioned CIEDE2000 distance workloads. Its contribution demonstrated here is an implementation and benchmark study with fixed numerical gates, multiple workload sizes, and explicit separation from the live solver. The M1 v3 result records 14.15× for hybrid-75 on a held-out 3.83-million-distance workload; a newer M5 run records 18.96× for hybrid-75 on the same named workload under different conditions. Neither figure is a universal speedup or a direct comparison to the cited papers.

## 18. IEEE References

1. D. Black, W. Li, Q. Zhang, and S. Molloi, “Accelerating Euclidean Distance Transforms: A Fast and Flexible Approach With Multi-Vendor GPU, Multi-Threading, and Multi-Language Support,” *IEEE Access*, vol. 13, pp. 44636–44649, 2025. [doi:10.1109/ACCESS.2025.3548563](https://doi.org/10.1109/ACCESS.2025.3548563). [IEEE Xplore](https://ieeexplore.ieee.org/document/10912438/). [Publisher PDF](../paper/PAGP/IEEE_Access_Papers/2025_Black_EuclideanDistanceTransforms.pdf), CC BY 4.0.
2. K. Hor, N.-J. Sung, J. Ma, M.-H. Choi, and M. Hong, “A Fast Parallel Processing Algorithm for Triangle Collision Detection Based on AABB and Octree Space Slicing in Unity3D,” *IEEE Access*, vol. 13, pp. 4759–4773, 2025. [doi:10.1109/ACCESS.2024.3525025](https://doi.org/10.1109/ACCESS.2024.3525025). [IEEE Xplore](https://ieeexplore.ieee.org/document/10820353/). [Publisher PDF](../paper/PAGP/IEEE_Access_Papers/2025_Hor_TriangleCollisionUnity3D.pdf), CC BY 4.0.
3. M. D’Orto, S. Sjöblom, L.-S. Chien, L. Axner, and J. Gong, “Comparing Different Approaches for Solving Large Scale Power-Flow Problems With the Newton-Raphson Method,” *IEEE Access*, vol. 9, pp. 56604–56615, 2021. [doi:10.1109/ACCESS.2021.3072338](https://doi.org/10.1109/ACCESS.2021.3072338). [IEEE Xplore](https://ieeexplore.ieee.org/document/9399417/). [Publisher PDF](../paper/PAGP/IEEE_Access_Papers/2021_DOrto_PowerFlowNewtonRaphson.pdf), CC BY 4.0; [DiVA author manuscript](https://www.diva-portal.org/smash/get/diva2%3A1556443/FULLTEXT01.pdf).
