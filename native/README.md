# PAGP kernel: sequential reference, OpenMP, ARM NEON, Metal, hybrid CPU+GPU (stages 1 to 3)

Standalone: the correction solver and server do not import or run it. The viewer's PAGP panel does run it, on copies
of live frames, through the separate local service `bench/pagp_live.py` (`docs/PAGP_DEMO.md`; its one-round times are
not benchmark results). Kernel speedups below say nothing about the whole solver.
CPU backends are bit-identical to the sequential reference; Metal and hybrid are within the same fixed tolerances.

## Kernel
For each candidate `b`, observer `m`, palette entry `e`:
1. White-point adjustment (optional): `rgb' = M_XYZ2RGB · C · M_RGB2XYZ · rgb`, with `C = M16⁻¹ · diag(D·wd/ws + 1 − D) · M16`,
   `ws = M16·white`, `wd = M16·D65`, `D = clip(F·(1 − e^((−L_A−42)/92)/3.6), 0, 1)`. Applied in linear RGB, not clipped here.
2. Observer: none → unchanged and **unclipped**. Otherwise `x = clip(rgb', 0, 1)`, `out = clip((1−blend)·x + blend·full, 0, 1)`:
   - matrix: `full = clip(M·x)`. Machado: `M` = the severity matrix, `blend = 1`. Viénot: `blend = severity`.
   - Brettel: `lms = M_RGB2LMS·x`; `P = plane1` if `sign(sep·lms) == sign1` else `plane2`; `full = clip(M_LMS2RGB·P·lms)`.
3. CIELAB (D65): `XYZ = M_RGB2XYZ·out`; `f(t) = cbrt(t)` if `t > (6/29)³` else `t/(3(6/29)²) + 4/29`.

Then for each pair `(i, j)`: CIEDE2000 (kL = kC = kH = 1) of `Lab[i]`, `Lab[j]`.

Reference: `Problem.distance_tensor` after `to_rgb` (`core/perception/{distance,cvd,color}.py`). Outside the kernel:
the solver's Lab projection, `to_rgb`, thresholds, capping, and resolving an observer into matrices (done by
`harness._observer_bytes` with `core.perception.cvd`).

## Data (`include/pagp/kernel.hpp`)
In: `Workload` = `rgb[B][E][3]` (double, linear), `observers[M]`, `pairs[P]` (entry indices; `i == j` allowed),
`adaptation{enabled, white_xyz, la, f}`. Out: `Result.de00[B][M][P]`; optionally Lab `[B][M][E][3]`.
Empty dimensions are valid. Refused with `KernelError`: wrong rgb size, NaN/Inf input, pair out of range, blend
outside [0,1], unknown model, white point without positive CAT16 responses, negative L_A, non-finite result.
Finite out-of-range colours are accepted (step 2 decides whether they are clipped).

## Files (little-endian)
Workload: `"PAGPW001"`; u32 `B, E, M, P, flags(1 = adapt), 0`; f64 `white[3], L_A, F`;
M × { u32 `model(0 none, 1 matrix, 2 brettel), 0`; f64 `blend, matrix[9], plane1[9], plane2[9], sep[3], sign1` };
P × { u32 `i, j` }; f64 `rgb[B·E·3]`. Matrices are row-major.
Result: `"PAGPD001"`; u32 `B, M, P, 0`; f64 `de00[B·M·P]`. `--lab` and `de00` files are raw f64.

## Architecture
| File | Contents |
|---|---|
| `src/kernel.cpp` | Sequential reference (the baseline), validation, scalar CIEDE2000 |
| `src/detail.hpp` | Constants and the per-colour step shared by all backends |
| `src/kernel_omp.cpp` | OpenMP; calls the same compiled per-colour and per-pair functions as the reference |
| `src/kernel_neon.cpp` | NEON, one thread |
| `src/missing_backends.cpp` | "not in this build" stubs |

Backends are selected at build time (`OPENMP=0`, `NEON=0`) and at run time (`--backend`). They are not combined.
Every file gets the same flags; only `kernel_omp.cpp` also gets `-Xpreprocessor -fopenmp`. The stage 2 refactor left
all 28 stage 1 sequential outputs byte-identical.

## OpenMP partitioning
One parallel region, two `collapse(2)` loops with `default(none)`:
1. perceive: (candidate, observer) tile × palette entry; iteration writes one slot of a shared Lab array;
2. distances: tile × pair; iteration writes `de00[tile*P + pair]`, reading Lab written in phase 1.

The implicit barrier orders phase 1 before phase 2; the only other shared writes are OpenMP reductions (error flags,
reported as exceptions after the region). Output position depends only on the indices, never on the thread. Collapsing
both levels gives work to all threads even when there are few tiles (e.g. 6 candidates, 1 observer). Memory: one extra
`B*M*E*24`-byte Lab array that the sequential code does not need.
Options: `--threads 1..256`, `--schedule static` (default; equal blocks) | `guided` (chunk 64) | `dynamic` (chunk 1,
for tests), `--min-parallel` (default 2000 colours+distances: below it the region runs on one thread). The cut-off was
chosen before benchmarking and not tuned.

## NEON strategy (hybrid, two doubles per register)
| Vectorised (IEEE-exact instructions) | Scalar libm, one call per lane |
|---|---|
| CAT16 / observer / Lab matrices, clipping, Brettel half-plane select, severity blend, L\*a\*b\* combination | `cbrt` and the Lab curve's branch |
| CIEDE2000: all sums, products, quotients, square roots; hue wrap, achromatic and 180° mean-hue branches (compare + bit select) | `hypot` ×4, `atan2` ×2, `cos` ×4, `sin` ×2, `exp` ×1, `pow(x,7)` per pair |

The kernel is **not** fully vectorised. No fused multiply-add, no estimate instructions, no vendor or home-made
transcendental approximations; operands and order match the scalar code, so output is bit-identical to it. Odd entry
and pair counts finish with the scalar functions. Vector maths libraries (e.g. Accelerate vForce) were not tried: their
accuracy would need its own validation.

## Correctness (`python -m native.verify`, stage 2 run)
14 workloads × 12 configurations (seq; neon; omp static 1,2,4,6,8,10 threads; guided 4,10; dynamic 10; omp 10 with the
default cut-off) = 168 runs, release and checked builds. OpenMP configurations force parallel execution.
All 168 bit-identical to sequential (max difference 0, ΔE00 and Lab). Against Python, unchanged tolerances:
max ΔE00 error 1.79e-11 (1e-9), near-neutral 2.07e-6 (1e-5), Lab within 1e-10. Guard Malloc: 28 NEON/OpenMP runs,
no fault, identical output.

**Race detection: none.** ThreadSanitizer segfaults with this toolchain even on a two-thread `std::thread` race. The
evidence is the partitioning argument above, `default(none)`, repeated byte comparisons (2, 7, 10, 16 threads; static,
guided, dynamic-1) and a check of every timed output. That cannot prove the absence of races.

## CPU benchmark (`python -m bench.pagp_cpu`)
Output: `bench/results/pagp_cpu/{samples,summary}.csv, env.json` (git-ignored). Timed: one backend call (validation,
result allocation, calculation) with `steady_clock`; not build, process start or file I/O. 3 rounds of separate
processes, seeded random interleaving; warm-up/measured calls per process: small 50/300, medium 3/20, large 2/7.
Calls are back to back (OpenMP threads awake); a cold first call is not measured. Gate: 115 workload/configuration
pairs bit-identical before timing; every timed output rechecked. The full run takes about 6 minutes.

**Conditions of the numbers below (2026-11-29):** M4 MacBook Air (4P+6E), macOS 26.5.2, Apple clang 17, `-O2
-ffp-contract=off -fno-fast-math`, **battery (50→49 %), Low Power Mode ON**, no thermal warning, load 2.4–3.3, no
thread pinning. Rerun with Low Power Mode off before quoting them as the machine's capability.

Median ms; speedup = sequential median / backend median; [worst–best] uses the slowest and fastest round median.

| Workload (distances) | seq med / p95 | NEON | OMP 2 | OMP 4 | OMP 10 static | OMP 10 guided |
|---|---|---|---|---|---|---|
| toy_b6 (36) | .0069 / .0080 | 1.23 | .94* | .94* | .94* | .94* |
| day_b1 (642) | .108 / .110 | 1.27 | .98* | .98* | .98* | .98* |
| day_b6 (3,852) | .645 / .649 | 1.27 | 1.82 | 3.17 [2.58–3.17] | 2.29 [2.11–2.36] | 2.61 |
| day_b27 (17,334) | 2.90 / 2.91 | 1.27 | 1.93 | 3.72 [3.22–3.72] | 5.32 | 5.00 [4.66–5.63] |
| night_b6 (38,220) | 6.54 / 6.55 | 1.26 | 1.95 | 3.84 [3.33–3.84] | 5.40 [5.34–5.91] | 6.81 [5.99–7.20] |
| night_b27 (171,990) | 29.5 / 29.6 | 1.26 | 1.97 | 3.91 | 8.14 | 8.54 [7.22–8.60] |
| day_all (385,842) | 64.3 / 64.5 | 1.27 | 1.96 | 3.90 | 7.71 [6.63–8.58] | 8.05 [6.06–8.96] |
| night_all (3,828,370) | 657 / 661 | 1.26 | 1.97 | 3.56 [3.54–3.81] | 6.14 | 6.22 |
| syn_large (4,128,768) | 809 / 814 | 1.18 | 1.97 | 3.51 [3.49–3.86] | 6.71 [6.43–9.37] | 6.54 |

\* below the cut-off: ran on one thread. Medians: p95 / median stays within 1.01 for seq and NEON on medium/large; for
OpenMP 10 it reaches 2.18 (day_all static, 8.3 / 18.2 ms). Large "all" workloads are concatenations of solver batches,
not one live call. p95 of the large ones rests on 21 samples.

Parallel efficiency (static), 2 / 4 / 6 / 8 / 10 threads: night_b27 .98/.98/.88/.85/.81; day_all .98/.98/.80/.77/.77;
night_all .98/.89/.76/.69/.61; syn_large .98/.88/.79/.95/.67. At 6+ threads round medians differ by up to 1.45×
(syn_large 10 threads: 86–126 ms; 8 threads: 106–141 ms), so the non-monotonic values there are not a trend.

Overheads:
- OpenMP code path on one thread vs sequential: 1–2 % slower (6 % at 36 distances).
- Forced parallel at 36 distances: 4 threads 4.9× slower, 10 threads 22× slower than sequential.
- The 2000 cut-off is not optimal: day_b1 (681 work units) stayed serial although forced 4 threads gave 1.68×
  (forced 10 threads: 0.65×). Left as chosen; no tuning pass.
- Guided vs static, 10 threads: better on day_b6 and night_b6, about equal on large.
- NEON by stage (large; perception = same workload with 0 pairs): perception 1.41×, CIEDE2000 stage 1.26× (night_all)
  and 1.18× (syn_large). Perception is only about 1 % of sequential time; CIEDE2000 dominates, and its libm calls stay
  scalar. Why syn_large gains less was not investigated.
- Compiler auto-vectorisation: a build without it was not slower (about 1 % faster), so the baseline gains nothing
  from it.

Which to use (these measurements only): at 36 distances NEON (any forced parallelism is far slower); at 642, OpenMP
forced to 4 threads (1.68×) beat NEON (1.27×), but the default cut-off keeps it serial and forced 10 threads lost
(0.65×), so there NEON is the better default; at ~3,900, OpenMP 4 (3.17×); from ~17,000 up, OpenMP with 8–10 threads
(5.3–8.5× on medians). NEON and OpenMP were not combined, and no crossover size was searched for.

## Metal backend (stage 3)
Files: `metal/kernel.metal` (shaders), `metal/shared_types.h` (structs and routing constants shared with the host),
`src/metal_backend.mm` (Objective-C++ host), `include/pagp/gpu.hpp`. The Makefile embeds the shader source in the
binary; it is compiled at run time (`newLibraryWithSource`), so the `metal` command-line tool is not needed.

### Precision: double-float
MSL has no 64-bit float, and 32-bit float cannot meet the tolerances (audit: a float32 dE00 was off by up to 4.2e-5;
limit 1e-9). Every value is two floats (high + low, about 48 bits) with error-free two-sum and FMA two-product.
`sqrt, cbrt, exp, sin, cos, atan2, hypot` start from a float estimate or a series after argument reduction and are
refined in double-float; all 12 GPU operations are tested against double (relative error about 1e-14; sin, cos, atan2
absolute about 1e-14). The CAT16 matrix, observer matrices and every constant are computed in double on the host and
converted, not retyped. **Safe math is mandatory:** measured on this GPU over 1,048,576 random pairs, safe math gives
exact two-sum and two-product; fast math breaks two-sum in 962,053 of them.

### Host to GPU and back (one call)
1. validate; refuse `|rgb| > 1e4` (double-float has float's exponent range);
2. grow shared-storage buffers if needed (kept between calls). Unified memory: no bus copy, but a conversion pass;
3. upload: double → double-float for colours; parameters, observers, pairs; result buffer pre-filled with NaN;
4. one command buffer: encoder 1 `pagp_perceive`, one thread per (candidate, observer, entry), writes Lab;
   encoder 2 `pagp_distance`, one thread per (candidate, observer, pair), reads Lab, writes dE00 and a flag.
   Grids are issued in slices of 2^20 threads. A later encoder sees all writes of the earlier one;
5. commit, then `waitUntilCompleted`; check the status;
6. readback: double-float → double into the same `[b][m][p]` layout as the reference;
7. **fallback:** flagged pairs are recomputed on ONE CPU thread with the sequential reference functions, in double;
8. any value still NaN (a work item that never ran) is an error.

### Which pairs fall back, and why
Flagged when double-float cannot be relied on (`shared_types.h`): hue within 1e-7° of a CIEDE2000 discontinuity; a
chroma below 1e-6 (hue is rounding noise); or chroma ratio above 156 (a Lab error d moves dE00 by up to about
√(Cmax/Cmin)·d; budget: a quarter of the 1e-9 tolerance for a GPU Lab error ≤ 2e-11; largest seen 1.9e-11, little
headroom in that assumption).
**History:** the first rule had only the fixed 1e-6 chroma limit and FAILED 2 of 15,625 values of `syn_edges_unadapted`
(1.13e-9: white, chroma 1.9e-5, against cyan). The ratio rule was derived from the error model after that failure, then
checked on stress inputs not used to derive it. Tolerances did not change.
Without the fallback (`--fallback off`, diagnostic): up to **10.5 dE00** wrong at exact hue boundaries, and up to 443
values per stress set outside tolerance (`python -m native.verify --gpu-edges`).

## Hybrid CPU + GPU (`src/kernel_hybrid.cpp`)
Unit of work: one candidate. `n_gpu = round(fraction * B)`; candidates `[0, B-n_gpu)` go to the CPU (unchanged
sequential, OpenMP or NEON backend), `[B-n_gpu, B)` to Metal. Order: slice → submit GPU (returns at once) → run CPU part
→ wait for GPU → append CPU slice then GPU slice. Disjoint and complete by construction. `--min-gpu N` keeps workloads
below N distances entirely on the CPU. A single candidate cannot be split. NEON and OpenMP are not combined.
Verified for every ratio: CPU slice bit-identical to sequential, GPU slice bit-identical to the pure Metal result.
Output therefore depends on the ratio at the 1e-11 level; for a fixed ratio, repeated runs are byte-identical.

## GPU correctness
`python -m native.verify`: 14 workloads × (12 CPU + 9 GPU/hybrid configurations) = **294 runs, all pass**, release
and UBSan host builds. Metal vs sequential: max dE00 difference 2.5e-11, Lab 1.4e-11; vs Python 2.5e-11 (near-neutral
2.1e-6, from pairs computed in double). Hybrid slice checks 14/14 for every configuration. Stage 2 sequential outputs:
28/28 byte-identical. `--gpu-edges` (hue boundaries + 4.2 M ill-conditioned distances): max 3.5e-11 with fallback.
Tests also run Metal API and GPU shader validation (both confirmed active) on edge and odd-sized inputs.
Share of pairs sent back to the CPU: app scenes 0–11 % (fog 10.8 %), stress sets 15–56 %.

## GPU benchmark (`python -m bench.pagp_gpu`)
Each run writes a new folder `bench/results/pagp_gpu/<timestamp>/` (git-ignored; `summary.csv` has every stage time).
Two full sessions on 2026-11-29, 3 min 48 s each, both **battery 46→44 %, Low Power Mode ON**, no thermal warning.
Stage 2 results are untouched (`pagp_cpu/`, copy in `pagp_cpu_stage2_lowpower/`). CPU figures differ between stage 2
and this stage for some workloads (night_all OpenMP-10: 106 ms then, 88–89 ms median here, rounds 73–107 ms).

### READ FIRST: how repeatable these numbers are
A later check (`pagp_gpu_repeat/20261129-181442`: AC power, Low Power Mode still on, load 6.4 just after a test run) gave
max/min 1.14-1.79x over the same four settings on night_b6 and night_all. The text below describes the earlier check.

The two sessions agree well with each other in most rows, and rounds within a session were often tight. **That
overstates repeatability.** `python -m bench.pagp_gpu --repeat-check` run afterwards (8 processes per identical
setting, same power state) gave process medians in ms, min / median / max (max÷min):

| | OpenMP 10 guided | Metal | hybrid 90 % GPU | hybrid 100 % GPU |
|---|---|---|---|---|
| night_b6 | .906 / .910 / .994 (1.10) | .496 / .498 / .715 (1.44) | .441 / .446 / .582 (1.32) | .582 / .762 / 1.270 (2.18) |
| night_all | 72.9 / 110.5 / 112.0 (1.54) | 24.6 / 32.5 / 39.7 (1.61) | 27.5 / 48.9 / 57.3 (2.08) | 36.3 / 37.4 / 39.9 (1.10) |

Identical settings differ by up to 2.2×. The cause was not established (no thermal warning; Low Power Mode and its clock
management are a guess). **Differences smaller than about 2× between backends should not be treated as established**,
unless noted as holding even worst-against-best. It also showed inside a session: in session 2, `hybrid-90` and
`hybrid-policy` were the same setting on night_all and measured 29.8 and 23.2 ms.
What survives worst-against-best here: night_all Metal beats OpenMP (39.7 vs 72.9, 1.8×); night_b6 Metal beats OpenMP
(.715 vs .906, 1.3×).

End-to-end median ms, session 1 / session 2 (speedup over sequential). "best" columns pick the fastest configuration
per workload after the fact, which flatters them; "policy" is the only fixed hybrid choice, on held-out scenes.

| Workload (distances) | set | Sequential | NEON | OpenMP (best) | Metal | Hybrid (best fixed) | Hybrid policy |
|---|---|---|---|---|---|---|---|
| toy_b6 (36) | held | 0.007 / 0.007 | 0.006 / 0.006 (1.2x / 1.2x) | 0.007 / 0.007 (0.9x / 0.9x) | 0.267 / 0.271 (0.0x / 0.0x) | 0.273 / 0.274 (0.0x / 0.0x) | 0.008 / 0.008 (0.9x / 0.9x) |
| day150_b1 (642) | tune | 0.108 / 0.108 | 0.085 / 0.085 (1.3x / 1.3x) | 0.110 / 0.110 (1.0x / 1.0x) | 0.467 / 0.381 (0.2x / 0.3x) | 0.111 / 0.111 (1.0x / 1.0x) | — |
| day150_b3 (1,926) | tune | 0.323 / 0.323 | 0.254 / 0.254 (1.3x / 1.3x) | 0.115 / 0.115 (2.8x / 2.8x) | 0.273 / 0.373 (1.2x / 0.9x) | 0.414 / 0.272 (0.8x / 1.2x) | — |
| day150_b6 (3,852) | tune | 0.645 / 0.645 | 0.508 / 0.508 (1.3x / 1.3x) | 0.203 / 0.230 (3.2x / 2.8x) | 0.418 / 0.484 (1.5x / 1.3x) | 0.378 / 0.295 (1.7x / 2.2x) | — |
| day384_b6 (5,010) | held | 0.839 / 0.838 | 0.661 / 0.660 (1.3x / 1.3x) | 0.253 / 0.253 (3.3x / 3.3x) | 0.664 / 0.489 (1.3x / 1.7x) | 0.457 / 0.392 (1.8x / 2.1x) | 0.266 / 0.269 (3.2x / 3.1x) |
| night_b1 (6,370) | held | 1.09 / 1.09 | 0.871 / 0.871 (1.3x / 1.3x) | 0.300 / 0.296 (3.7x / 3.7x) | 0.302 / 0.307 (3.6x / 3.6x) | 0.294 / 0.294 (3.7x / 3.7x) | 0.295 / 0.295 (3.7x / 3.7x) |
| day150_b12 (7,704) | tune | 1.29 / 1.29 | 1.02 / 1.02 (1.3x / 1.3x) | 0.325 / 0.330 (4.0x / 3.9x) | 0.483 / 0.490 (2.7x / 2.6x) | 0.377 / 0.370 (3.4x / 3.5x) | — |
| day150_b27 (17,334) | tune | 2.90 / 2.90 | 2.29 / 2.29 (1.3x / 1.3x) | 0.511 / 0.513 (5.7x / 5.7x) | 0.583 / 0.827 (5.0x / 3.5x) | 0.448 / 0.408 (6.5x / 7.1x) | — |
| day384_b27 (22,545) | held | 3.77 / 3.77 | 2.98 / 2.98 (1.3x / 1.3x) | 0.604 / 0.606 (6.2x / 6.2x) | 0.647 / 0.667 (5.8x / 5.6x) | 0.520 / 0.574 (7.3x / 6.6x) | 0.649 / 0.562 (5.8x / 6.7x) |
| day150_b54 (34,668) | tune | 5.80 / 5.80 | 4.57 / 4.57 (1.3x / 1.3x) | 0.808 / 0.804 (7.2x / 7.2x) | 0.520 / 0.503 (11.1x / 11.5x) | 0.598 / 0.601 (9.7x / 9.6x) | — |
| night_b6 (38,220) | held | 6.54 / 6.54 | 5.20 / 5.21 (1.3x / 1.3x) | 0.917 / 0.922 (7.1x / 7.1x) | 0.612 / 0.498 (10.7x / 13.1x) | 0.708 / 0.714 (9.2x / 9.2x) | 1.29 / 1.17 (5.1x / 5.6x) |
| night_b27 (171,990) | held | 29.5 / 29.5 | 23.4 / 23.4 (1.3x / 1.3x) | 3.44 / 3.44 (8.6x / 8.6x) | 1.39 / 1.66 (21.2x / 17.8x) | 2.08 / 1.42 (14.2x / 20.8x) | 1.97 / 2.35 (14.9x / 12.5x) |
| fog_all (354,590) | held | 58.4 / 58.4 | 45.7 / 45.7 (1.3x / 1.3x) | 6.88 / 6.93 (8.5x / 8.4x) | 11.0 / 10.9 (5.3x / 5.4x) | 7.38 / 7.43 (7.9x / 7.9x) | 11.1 / 10.4 (5.3x / 5.6x) |
| day150_all (385,842) | tune | 64.4 / 64.4 | 50.7 / 50.7 (1.3x / 1.3x) | 7.70 / 7.50 (8.4x / 8.6x) | 3.50 / 3.54 (18.4x / 18.2x) | 3.64 / 3.58 (17.7x / 18.0x) | — |
| day384_all (501,835) | held | 83.8 / 83.8 | 66.2 / 66.1 (1.3x / 1.3x) | 9.88 / 9.76 (8.5x / 8.6x) | 7.35 / 7.36 (11.4x / 11.4x) | 6.91 / 6.97 (12.1x / 12.0x) | 7.63 / 7.88 (11.0x / 10.6x) |
| night_all (3,828,370) | held | 656.8 / 656.9 | 521.3 / 521.7 (1.3x / 1.3x) | 88.4 / 89.4 (7.4x / 7.3x) | 25.3 / 25.3 (26.0x / 25.9x) | 28.9 / 29.8 (22.7x / 22.0x) | 28.1 / 23.2 (23.3x / 28.3x) |
| syn_large (4,128,768) | tune | 812.2 / 810.6 | 686.5 / 684.7 (1.2x / 1.2x) | 124.1 / 123.4 (6.5x / 6.6x) | 36.5 / 34.0 (22.3x / 23.8x) | 35.9 / 29.0 (22.6x / 28.0x) | — |

**Tail latency (P95, s1/s2, ms)** can reverse a median ranking: day150_b54 Metal 1.26/1.21 vs best OpenMP 0.88/0.83;
fog_all 14.5/16.3 vs 8.2/8.2; night_b27 2.19/4.34 vs 3.64/3.96; night_all 26.1/26.4 vs 105/107. Medium/large P95 rests
on 15 samples.

**Crossover (pure Metal vs best CPU, session medians, provisional):** on the tuning sizes up to 8k the CPU won; 17k–23k
is mixed or a CPU win; from 35k Metal's median was lower on every measured workload EXCEPT fog_all (355k), where the CPU
was lower. There is no single size: it depends on the share of pairs that fall back. Only these sizes were measured, and
margins under about 2× (35k, day384_all, fog_all) are within the variation above. Metal's large leads (night_b27, 
day150_all, night_all, syn_large: about 2–3.5× against the best CPU) are the firmer results.

**Where the GPU time goes (Metal, medians, ms):**

| Workload | end-to-end | GPU kernel only | launch+sync | upload | readback | CPU fallback (pairs) | up / down MB |
|---|---|---|---|---|---|---|---|
| day150_b1 | 0.38–0.47 | 0.09–0.11 | 0.29–0.35 | 0.001 | 0.000 | 0.001 (1) | .01 / .01 |
| night_b27 | 1.39–1.66 | 0.83–0.95 | 0.30–0.45 | 0.02 | 0.05 | 0.08 (0) | .04 / 1.55 |
| day384_all | 7.35 | 2.36 | 0.77 | 0.11 | 0.14 | 3.65 (13,732) | .66 / 4.52 |
| fog_all | 10.9–11.0 | 1.7–2.0 | 0.7–0.9 | 0.07 | 0.10 | 7.85 (38,440) | .54 / 3.19 |
| night_all | 25.3 | 17.7 | 0.95 | 1.1 | 1.4 | 2.0 (546) | .69 / 34.5 |
| syn_large | 34.0–36.5 | 19.2–20.2 | 0.9 | 1.2 | 1.5–1.7 | 7.4–7.7 (19,580) | .41 / 37.2 |

Kernel-only speedup over sequential is 29–42x on medium/large workloads; end-to-end 5.3–26x. The largest gap is the
single-threaded fallback (up to 72 % of end-to-end, fog). Parallelising it was not attempted.
Encoding is ≤ 0.044 ms; buffers are reused, so allocation is zero in measured calls.
**Cold start:** Metal setup (shader compile + pipelines) 21.6–28.7 ms per process, plus the first call: e.g. night_all
71–74 ms cold vs 25 ms warm (sequential 660 ms), night_b27 31–34 ms vs 1.4–1.7 ms (OpenMP 4.7 ms). macOS may cache
compiled shaders; a first-ever compile of new shader source was not measured separately.

**Hybrid policy (rule fixed in `bench/pagp_gpu.py` before measuring).** Tuning: day frame 150 prefixes + syn_large.
Both sessions chose threshold 11,556 distances, but different splits: session 1 pure Metal, session 2 90 % GPU (scores
12.3 vs 10.4, and 12.7 vs 11.5): **the best ratio is not stable.** On the 6 held-out workloads above the threshold:

| vs best CPU backend per workload | session 1 | session 2 |
|---|---|---|
| Hybrid policy: geometric-mean speedup / wins / worst | 1.19x / 3 of 6 / 0.62x | 1.26x / 4 of 6 / 0.66x |
| Pure Metal: geometric-mean speedup / wins / worst | 1.47x / 4 of 6 / 0.62x | 1.48x / 4 of 6 / 0.64x |

**Does hybrid help?** **No benefit has been demonstrated.** Even choosing the best fixed ratio after the fact, a hybrid
was more than 5 % ahead of both the best CPU and Metal in both sessions on only 3 of 17 workloads: day150_b27
(1.14–1.26x), day384_b27 (1.06x), day384_all at 75 % GPU (1.06x). All three margins are far inside the process-to-process
variation. On night_all the fixed-ratio hybrids' session medians were all slower than Metal's. The best after-the-fact
ratio ranged from 25 % to 90 % by workload, the policy's chosen split changed between sessions, and its held-out
medians were behind pure Metal's. At low GPU shares the CPU part dominates the time.

**Provisional guidance from these runs:** under about 1k distances NEON; about 2k–8k OpenMP; 17k–35k no clear winner;
large workloads with little fallback, Metal; fog (fallback-heavy), OpenMP had the lower median.

## Build and run (M4 Mac, from the repository root)
Needs Apple clang (`/usr/bin/clang++`, Command Line Tools), Homebrew `libomp` (for OpenMP; other location:
`LIBOMP=...`) and `.venv`. The Makefile names the compiler because the `clang` on PATH may be another toolchain;
override with `make -C native CXX=...`.

    make -C native                      # native/build/pagp_kernel (seq, omp, neon, metal, hybrid)
    make -C native METAL=0              # pagp_kernel_nometal   (no Metal/hybrid)
    make -C native OPENMP=0             # pagp_kernel_noomp     (no libomp needed)
    make -C native NEON=0               # pagp_kernel_noneon
    make -C native NOVEC=1              # pagp_kernel_novec     (no compiler auto-vectorisation)
    make -C native SAN=1                # pagp_kernel_san       (UBSan + libc++ bounds checks)
    .venv/bin/python -m native.verify   # every backend vs Python and vs sequential -> native/build/verify_report.csv
    .venv/bin/python -m native.verify --san
    .venv/bin/python -m pytest tests/test_pagp_kernel.py tests/test_pagp_parallel.py tests/test_pagp_bench.py -q
    .venv/bin/python -m bench.pagp_cpu  # stage 2 CPU benchmark; OVERWRITES pagp_cpu/: copy it first
    .venv/bin/python -m native.verify --gpu-edges     # hue boundaries + stress, fallback on and off
    # export results, start the live service (:8010, unless in use) and the viewer; report page #/pagp and the
    # panel (docs/PAGP_DEMO.md). The correction server (:8000) is started separately.
    .venv/bin/python -m bench.pagp_report demo
    .venv/bin/python -m pytest tests/test_pagp_gpu.py tests/test_pagp_gpu_bench.py -q
    .venv/bin/python -m bench.pagp_gpu  # five-backend benchmark -> bench/results/pagp_gpu/<timestamp>/ (--quick: smoke)
    .venv/bin/python -m bench.pagp_gpu --repeat-check  # variation of identical settings across processes

    native/build/pagp_kernel run $W native/build/out.bin --backend metal
    native/build/pagp_kernel run $W native/build/out.bin --backend hybrid --gpu-fraction 0.75 --hybrid-cpu omp \
        --threads 10 --schedule guided --min-gpu 11556
    native/build/pagp_kernel metal-probe 9 pairs.bin out.bin      # GPU atan2 on pairs of doubles
    MTL_DEBUG_LAYER=1 MTL_SHADER_VALIDATION=1 native/build/pagp_kernel run $W native/build/out.bin --backend metal

(Define `W` as below first. Needs the Command Line Tools SDK with the Metal and Foundation frameworks; macOS 15 or
later for `mathMode`.)

After `native.verify` has written the workload files:

    native/build/pagp_kernel info native/build/workloads/app_viewer_traffic_150.workload.bin
    native/build/pagp_kernel run  native/build/workloads/app_viewer_traffic_150.workload.bin native/build/out.bin
    native/build/pagp_kernel constants

Per backend (same `run`; `bench` adds `--warmup N --reps N` and prints one `ns=` line per call):

    W=native/build/workloads/app_viewer_traffic_150.workload.bin
    native/build/pagp_kernel run $W native/build/out.bin --backend seq
    native/build/pagp_kernel run $W native/build/out.bin --backend neon
    native/build/pagp_kernel run $W native/build/out.bin --backend omp --threads 10 --schedule static
    native/build/pagp_kernel bench $W native/build/out.bin --warmup 3 --reps 20 --backend omp --threads 4
    native/build/pagp_kernel backends

`run` also accepts `--lab <file>`; `de00` accepts `--backend neon`. Exit code: 0 ok, 1 refused input, 2 usage.

Each `native.verify` and `--gpu-edges` run also saves its report to a new folder
`bench/results/pagp_verify/<time>-<verify|gpu-edges>[-checked]/` (`report.csv`, `meta.json`); the study page reads the
newest of each.

## Workloads (`workloads.py`, seeded)
Synthetic: grid-sized (27) and refinement-sized (6) batches, every observer model with and without adaptation, a
4.1 M-distance case, and hand-made edge colours with every ordered pair.
Captured: two viewer requests and five recorded adapter streams (`tests/fixtures`). Scenes, palettes, pairs, white
points and observers come from them. The candidate batches come from re-running the real, deterministic solver (first
8 active entries, `max_iter=2`, no deadline) and recording what `distance_tensor` received and returned. They are **not**
the batches of the original live sessions.

## Tolerances
`tolerances.py`, written before the kernel.

## Limits
- Captured workloads use only Machado observers (the solver optimises train observers); Viénot and Brettel are covered
  by synthetic workloads only.
- Colour constants are copied literals (a test compares them with Python); observer matrices are computed in Python.
- CIEDE2000 is discontinuous at a hue difference of exactly 180°; tested constructed cases agree, which does not prove
  it for every input, especially at lower precision.
- AddressSanitizer is unusable with this toolchain (an empty program hangs) and ThreadSanitizer crashes: the checked
  build has neither.
- NEON is a hybrid; most CIEDE2000 time stays in scalar libm calls. NEON + OpenMP is not implemented.
- Metal: double-float, not IEEE double. Correctness depends on the CPU fallback and on a GPU Lab error bound that was
  measured, not proven (largest seen 1.9e-11 against the assumed 2e-11); other inputs could need a stricter ratio.
  Inputs above 1e4 are refused. One GPU, one OS version. The fallback is single-threaded. One job at a time per process.
- Hybrid splits by candidate only; one candidate cannot be split; no dynamic load balancing.
- Spec section 9 "quality at equal compute budget" is not covered (it needs the frozen solver).
- All benchmarks: one machine, Low Power Mode on, no core pinning (macOS may place threads on either core type; not
  measured), GPU clocks not controlled, no utilisation, power or memory-pressure measurements. In-application latency
  was not benchmarked; the live panel gives one-round spot checks only.
- CPU benchmark (stage 2): one session, on battery. Cold-start was not measured.
- GPU benchmark (stage 3): two sessions, on battery; repeat checks on battery and on AC power. Metal setup and first
  call were measured; a first-ever compile of new shader source was not measured separately.
- Verified on one machine with one compiler. File readers load the whole file into memory.
