# archive/ manifest

Everything here was MOVED (never deleted) on 2026-12-02 for the demo cut. To undo, move it back to the original path
(from the repository root, e.g. `mv archive/docs/SCENE_SPLIT.md docs/SCENE_SPLIT.md`). Each path was grepped first in
docs/FREEZE.md, tests/, scripts/, bench/, core/, learning/, extras/, viewer/src and the other source files; nothing
here was referenced by any of them (references only in other archived files, or in docs/PROGRESS.md and other
prose, which describe history).

| Archived path | Original path |
|---|---|
| archive/_removed_scenes/ | _removed_scenes/ |
| archive/docs/AUDIT_2026-11-30.md | docs/AUDIT_2026-11-30.md |
| archive/docs/CLAUDE_BRIEFS.md | docs/CLAUDE_BRIEFS.md |
| archive/docs/SCENE_SPLIT.md | docs/SCENE_SPLIT.md |
| archive/docs/TRUTH_MAPPING.md | docs/TRUTH_MAPPING.md |
| archive/artifacts/priority-playwright/ | artifacts/priority-playwright/ |
| archive/scripts/v21_eval.py | scripts/v21_eval.py |
| archive/scripts/rendered_eval.py | scripts/rendered_eval.py |
| archive/scripts/open_time.py | scripts/open_time.py |

`v21_eval.py` imports `rendered_eval` (`from rendered_eval import PATHS`): they stay together.

## Not moved because something references them
kaggle/ (learning/kaggle_train.py, learning/data.py, core-hash fixtures); extras/sceneact, extras/clip_check, extras/dumps,
extras/explore_replay.py (tests, scripts, viewer); docs/CORRECTION.md and docs/CORRECTION_V2.md (viewer code, notebook,
frozen specs); docs/LABELLER_V1.md (viewer/src/labeller/v1); scripts allocator_diagnosis, darkness_diagnosis,
flat_diagnosis, member_offset_verify (tests), cluster_cue_eval, e3_eval, generality_check, guided_check, scope_eval,
final_eval, guard_eval (tests, viewer or other scripts); adapters/threejs scenes and sims (registry, App, tests, Road
stand-in, Play worlds); all bench/ files checked (tests, core, scripts or other bench code); viewer v1 corrector
(pathChoice.ts, paletteCorrector.ts: prefs, engine, tests; hidden by flag instead).
bench/alloc_workloads.py: no reference found, left in place (a relative import would not show up in the search).
