# Appendix E: reproduction index
Copied from `docs/final_eval_v4/FINAL_MASTER.md` section 15. No script was run in this build (documentation only). Reproduction of captures needs the symlinks and servers listed below; most symlinks were removed after the runs (D11, D26).
- Scripts: docs/final_eval_v3/reproduce_v3.sh; docs/final_eval_v3/v3_2/reproduce_v3_2.sh; docs/final_eval_v3/v3_3/reproduce_v3_3.sh; docs/final_eval_v4/reproduce_v4.sh; docs/final_eval/reproduce.sh. Rescoring: `rescore_flip.py v32|v33|v3`, `an_rescored.py`, `an_conf_rescored.py` (final_eval_v4/code, via `fliploader.install()`); outputs final_eval_v4/data/rescored/.
- Typical commands: `python code/run_v3.py --scenes .. --tag T --workers N`; `python code/run_v32.py --scenes S --tag T --workers N`; `analysis_v32.py LABEL tags`; `run_v33.py ... --tag conf33`; `analysis_v33.py conf33`; `run_v4.py --scenes s01 --kinds protan,deutan --sevs 1.0 --tag conf4`; `analysis_v4.py conf4`. Tables via make_paper.py / make_v32.py / make_v33.py. Servers: vite :5173 + `extras.profile_app` :8000 and symlinks needed (symlinks currently removed except g16-g21 sets).
- Seeds: bench 31001-31012 (PR §2); bootstrap rng 31337, 10,000 resamples (PR header); random recolouring v3_2 10 seeds; V4 random 31001-31003, B1 seed 31001, scenes 20270101-20270105 (PV4); v3_3 scenes g28-g33 seeds 20261231-20261236 (D3 D24); g16-g27 scene seeds: NOT FOUND in the files read.
- Prereg hashes, verified with `shasum -a 256 -c` on 2026-12-06 (eval/ and eval_v2/ checked from repo root, others from their folder):

| file | sha256 prefix | result |
|---|---|---|
| eval/PREREG_FROZEN.md | f6f24bfe | OK |
| eval_v2/PREREG_V2_FROZEN.md | daa08af8 | OK |
| final_eval_v3/PREREG_V3.md | 471ef0f7 | OK |
| final_eval_v3/PREREG_V3_1.md | 05b82dad | OK |
| final_eval_v3/v3_2/PREREG_V3_2.md | 76ab208f | OK |
| final_eval_v3/PREREG_V3_3_EXT.md | ab5efee8 | OK |
| final_eval_v3/v3_3/PREREG_V3_3.md | 70eb2d31 | OK |
| final_eval_v4/PREREG_V4.md | 9962797d | OK |





Tests and bench: `.venv/bin/python -m pytest` (756 tests in the final_eval record, see 09.9); `python -m bench run` (seeds 31001-31012); viewer `npx vitest run`, `npx tsc --noEmit`. Paper-folder assets were copied from the paths in `figures/_manifest.json`, `tables/_manifest.json`, `data/_manifest.json`.
