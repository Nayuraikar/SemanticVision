# SemanticVision research map: CGVR and PAGP

This map shows how the two research tracks relate without merging their methods, metrics, or evidence. CGVR asks whether observer-conditioned colour correction preserves distinguishability and scene meaning. PAGP asks how fast an observer-conditioned CIEDE2000 distance kernel can run. Neither track substitutes for the other.

## 1. Two-track overview

```mermaid
flowchart TB
  subgraph CGVR[CGVR: colour-vision simulation, correction, perception]
    O[Simulated observer profiles] --> S[3D scene / lighting / camera]
    S --> P[Perceived colour + CIEDE2000 or CAM16]
    P --> C[Correction solver / allocator]
    C --> E[Separation, preservation, task proxies, calibration]
  end
  subgraph PAGP[PAGP: parallel CIEDE2000 kernel]
    W[Candidate x palette x observer x pair workload] --> K[CPU / NEON / OpenMP / Metal / hybrid]
    K --> T[Latency, speedup, numerical deviation]
  end
  P -. same distance definition .-> W
  K -. could accelerate, not currently integrated .-> C
```

The dashed links are conceptual only. The live correction solver does not call PAGP, and PAGP timings do not enter CGVR results.

## 2. What each track contributes

| dimension | CGVR | PAGP |
|---|---|---|
| Research question | Does correction preserve distinguishability and scene/task meaning for simulated observers? | How fast and how correctly can the CIEDE2000 kernel run across CPU/GPU/hybrid backends? |
| Unit of analysis | Scene, object pair, observer, correction variant | Candidate, observer, palette entry, pair, backend call |
| Primary outcome | CIEDE2000 separation and preservation; CAM16-UCS check; task proxies; calibration error | Median latency and same-run speedup; numerical deviation |
| Evidence base | Seeded simulation studies, synthetic/authors' scenes, image metrics, simulated observers | Seeded benchmark runs on Apple M1 and M5 laptops |
| Human data | None; all observers simulated | None |
| Published IEEE Access anchors | Li 2020; Cwierz 2021 | Black 2025; D'Orto 2021; Hor 2025 |
| Main limitation | No human correction study; limited scene generator; simulated observer validity | Single-vendor GPU; single-machine evidence; kernel only |

## 3. Shared methodological standards

Both tracks use:

- seeded, scripted runs rather than manually entered numbers;
- explicit baselines and named source files;
- held-out or tuning/held-out splits where applicable;
- correctness gates before headline results;
- negative and weak results kept beside the claims they qualify;
- separation of exploratory, confirmatory, and not-measured items.

These are standards, not shared metrics. A CGVR result is not a PAGP result merely because both use CIEDE2000.

## 4. Complementarity and non-integration

**Complementary.** PAGP computes the same kind of observer-conditioned CIEDE2000 distance that CGVR uses when scoring candidate palettes. A verified fast kernel is a plausible future building block for scaling correction or evaluation. The published hybrid-scheduling evidence (D'Orto 2021) and the multi-vendor evidence (Black 2025) motivate that direction.

**Not integrated.** The live correction solver does not import PAGP. PAGP's benchmark workload is derived from the domain, but no end-to-end correction run has been timed with PAGP. The current evidence therefore supports two separate claims:

1. CGVR: certain correction strategies change simulated separation/preservation under controlled conditions.
2. PAGP: certain backends compute the kernel faster under named workloads and pass numerical gates.

It does not support "PAGP improves correction quality" or "CGVR proves the kernel is useful".

## 5. Combined research questions

| id | question | current evidence | status |
|---|---|---|---|
| RQ1 | Can a parallel CIEDE2000 kernel accelerate the correction solver end to end? | PAGP is standalone; no end-to-end timing | Not tested |
| RQ2 | Does the GPU/hybrid crossover observed on Apple laptops generalise to other CPUs/GPUs? | M1 and M5 runs only; different policies | Not established |
| RQ3 | Does a numerically tiny kernel deviation ever flip a palette decision? | Kernel tolerance gates pass; decision-level effect unmeasured | Not tested |
| RQ4 | Does better simulated separation correspond to better human CVD accessibility? | No human correction study; Li 2020 and Cwierz 2021 are adjacent human evidence | Not established |
| RQ5 | Do display/VR conditions change the validity of simulated observer results? | Cwierz 2021 shows a scale difference with an HMD but equivalent diagnosis | Supported for that test; not for this pipeline |
| RQ6 | Can the correction solver scale to large candidate sets without losing numerical trust? | PAGP shows kernel-level speed; solver-level scaling not measured | Not tested |

## 6. Result traceability

### PAGP

| claim | value | source |
|---|---|---|
| M1 v3 `night_all` sequential | 586.988 ms | `paper/data/final_eval_v3__data__pagp_gpu_v3__20261205-183839__summary.csv` |
| M1 v3 `night_all` hybrid-75 | 41.473 ms, 14.15x | same file |
| M1 v3 small `day150_b1` Metal | 0.418 ms, 0.22x | same file |
| M5 `night_all` sequential | 284.001 ms | `paper/data/pagp_m5_20261209/summary.csv` |
| M5 `night_all` hybrid-75 | 14.979 ms, 18.96x | same file |
| M5 selected hybrid-50 | 24.619 ms, 11.54x | same file |
| M5 small `day150_b1` Metal | 0.243 ms, 0.21x | same file |
| M1 policy | eta=24514, g=0.75 | `paper/data/final_eval_v3__data__pagp_gpu_v3__20261205-183839__policy.json` |
| M5 policy | eta=11556, g=0.50 | `paper/data/pagp_m5_20261209/policy.json` |
| Numerical gate | CPU bit-identical; GPU max about 2.5e-11 in campaign | `native/tolerances.py`; `docs/PAGP.md` section 11 |

Full index: [`PAGP/benchmark_evidence_index.csv`](PAGP/benchmark_evidence_index.csv). M1 and M5 are separate runs and are not pooled.

### CGVR

| claim | value | source | qualification |
|---|---|---|---|
| SH-L2 vs albedo F1, v3 12 seeds | 0.736 vs 0.631; diff 0.105, 95% CI [0.057, 0.156], raw p .0024, Holm .0073 | `docs/final_eval_v3/data/bench_contrasts.csv`; `paper/data/final_eval_v3__data__bench__k3_ablation__k3_ablation_summary.csv` | Confirmatory v3 result; seeded |
| Calibration prediction error, 4-seed legacy run | .107 prior -> .066 @10 -> .050 @20 -> .041 @40; random @40 .055 | `paper/data/final_eval__data__bench__calibration_recovery__calibration_recovery_summary.csv` | 4 seeds; the .107->.041 figures are this run |
| Calibration prediction error, v3 12 seeds | .105 prior -> .064 @10 -> .057 @20 -> .044 @40; random @40 .051 | `paper/data/final_eval_v3__data__bench__calibration_recovery__calibration_recovery_summary.csv` | 12 seeds; do not substitute for the 4-seed values |
| NSGA-II | configured in `bench/pareto.py` | no verified result artifact | No NSGA-II result is claimed |
| Human correction benefit | none | no human correction study | Not claimed |

The two calibration runs are different experiments. The CGVR narrative quotes the 4-seed `.107 -> .041` values; the v3 12-seed values are `.105 -> .044`. Both are kept rather than overwriting one with the other.

## 7. Combined gap matrix

| gap | CGVR status | PAGP status | joint implication |
|---|---|---|---|
| No human correction study | Simulated observers only | No human data | Neither track can claim CVD-user benefit |
| Limited observer validity | Multiple simulated models; calibration simulated | Kernel is observer-parameterised but not validated against people | Simulator and kernel validity are separate open problems |
| Limited scenes | Synthetic/authored scenes; one external view in audits | Workloads derived from domain captures | Scene generalisation and workload generalisation both remain |
| No end-to-end integration | Solver does not call PAGP | Kernel is standalone | End-to-end speed and decision-level correctness untested |
| Hardware specificity | Display/VR conditions matter (Cwierz 2021) | Metal-only GPU; two Apple laptops | Cross-device claims are unsupported |
| Metric disagreement | CIEDE2000 vs CAM16-UCS checked | CIEDE2000 only | Metric choice cannot be treated as settled |
| Numerical decision risk | Discrete palette choices | GPU deviations ~1e-11; CPU fallback | Decision-level sensitivity to tiny deviations unmeasured |

## 8. What would count as integration

A defensible integration study would need, at minimum:

1. the live solver calling a verified PAGP backend on the same candidate sets;
2. an end-to-end wall-clock comparison against the current solver path;
3. a decision-level check that the accelerated path selects the same palettes under the stated tolerances;
4. a held-out scene/workload split;
5. separate reporting of kernel time, solver time, and correction-quality metrics.

None of these is claimed here.

## 9. Claims not made

- No human CVD benefit, diagnosis, or accessibility outcome.
- No NSGA-II result.
- No universal PAGP speedup or optimal GPU fraction.
- No cross-vendor PAGP portability.
- No end-to-end solver acceleration.
- No pooling of M1 and M5, or of 4-seed and 12-seed calibration runs.
- No ranking of PAGP speedups against published EDT, collision, or power-flow speedups.
