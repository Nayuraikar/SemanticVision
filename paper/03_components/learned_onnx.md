# Component: learned ONNX allocator tier (`core/allocator/onnx_tier.py`, `core/learned/`, `core/allocator/learned.onnx`)

## Purpose
Tier 2 of the allocator: one ONNX Runtime forward pass predicts the whole corrected palette, conditioned on the scene and observer features; the result is checked and, on failure, repaired or replaced by a fallback tier (`onnx_tier.py:1`; SPEC 5.6 deployment).

## Inputs and outputs
- `OnnxTier(path=DEFAULT_MODEL, fallback=None, z=None, threads=1, verify=True, ...)` (`onnx_tier.py:23-26`); `DEFAULT_MODEL = core/allocator/learned.onnx` (`:19`, git-ignored; its presence is checked by the core-hash test, FE section b "Stage 1").
- `infer(inp: dict) -> ndarray` (`:49`), `predict(pb)` (`:55`), `check(pb, P, Q, groups)` (`:62`), `repair(pb, Q, hit, deadline)` (`:83`), `run(...)` (`:88`), `fallback_rate` (`:43`), `stats` (`:46`), `load_learned_tier` (`:117`).
- Features/embedding: `core/learned/features.py`, `core/learned/embed.py`. Metrics file: `core/allocator/learned.metrics.json`.

## Algorithm as implemented
Predict -> `check` (constraint verification) -> `repair` the violating groups -> `fallback` tier for failures; fallback rate counted (`onnx_tier.py:43-117`). Internals of `check`/`repair` not read line by line in this build (NOT CONFIRMED FROM CODE beyond signatures and docstring).

## Key parameters
`threads=1`, `verify=True` (defaults, `onnx_tier.py:26`). Model size 1.19 MB, 163k parameters (FE section a row 4b; source `bench.learned_report`, log `docs/final_eval/logs/learned_report.log`).

## Complexity / runtime (recorded)
ORT 2.4-2.7 ms vs about 1017 ms for the exact solver (about 400x) (FE section a row 4b).

## Tests
`tests/test_learning.py` (11 test functions, shared); `tests/test_sceneact_load.py` is a different model (SceneAct). Definition counts at build time.

## Known limitations
- Small-n: scale "small", 80 samples per split (FE section b.4).
- Relative optimality gap 0.155 (train), 0.097 (held-out observers), 0.054 (held-out scenes); `tier rel` goes negative on held-out splits, "meaning the deployed tier beats the exact reference there, from the verification step" (FE section b.4; the sentence is truncated in my copy, see `docs/final_eval/FINAL_EVAL_REPORT.md`).
- Fallback rate 0.00-0.06; violations 0 (FE).

## Results in the paper that depend on it (EXPLORATORY, FE row 4b)
Gap 0.05-0.26, ORT 2.4-2.7 ms vs ~1017 ms exact, fallback 0-6%, violations 0, 1.19 MB, 163k params; verdict in source: SUPPORTED (small-n). Data: `paper/data/final_eval__data__learned__*` NOT copied (the `learned/` folder was excluded from the data copy; source `docs/final_eval/data/learned/`). See `09_results_other_components.md`.
