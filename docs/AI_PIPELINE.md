# AI pipeline: SceneAct, CLIP, MiniLM (2026-12-02)

**Status: OFFLINE snapshot in the viewer. Live inference BLOCKED.** Nothing here was retrained.

## Parts
| Part | Where | Status |
|---|---|---|
| Notebook (9 code cells: constants/log, knowledge base, colour + `TextEmbedder` + synthetic generator + `obj_features`, SceneActV2 train/eval, GLB I/O, software renderer + `VisualRecognizer` (CLIP), activity discovery + priority + Machado, live scene state, evaluation) | `kaggle/semantic-vision.ipynb` | read; not rerun (needs Kaggle GPU + HF) |
| Kaggle export | `kaggle/semanticvision_outputs.zip` (52 files: checkpoint 8.8 MB, `run.log`, `run_metadata.json`, `test_industrial_cell/*`, eval, plots) | inspected |
| Architecture + loader | `extras/sceneact/sceneact.py` (copied from notebook cell 4), `load_checkpoint` strict | tested: `tests/test_sceneact_load.py` |
| CLIP embed fix | `extras/sceneact/clip_compat.py` (handles `BaseModelOutputWithPooling` → no `.norm` error) | tested on real CLIP ViT-B/32: `tests/test_clip_compat.py` |
| Viewer page | `#/integration` (`viewer/src/integration/`), assets `viewer/public/integration/` | tested (vitest 7) + opened in browser (smoke, no console errors); labelled "offline SceneAct inference snapshot" |

## Model
SceneActV2: 2.19 M parameters, d=192, 4 layers, 6 heads, spatial-relation attention bias; input per object = MiniLM-L6 text embedding (384) + 10 geometry + 8 material + 2 meta = 404 (`fdim`), up to 64 objects; outputs activity applicability (71 activities, 9 environments) and per-object role per activity. Checkpoint (epoch 13): `emb.kind = minilm` (`sentence-transformers/all-MiniLM-L6-v2`), `gen_key 3bfc9119456e`. Its validation numbers (app AUC .998, F1-micro .990, primary-role F1 .970, top-1 primary hit .996) are on the **synthetic** generator's held-out split only, not on real scenes.

## Compatibility of training and inference features
The checkpoint was trained with MiniLM embeddings. The notebook's `TextEmbedder` silently falls back to hashed character n-grams when MiniLM is missing and logs a "degraded" warning; the exported `run_metadata.json` has no such embedding warning, so the Kaggle run used MiniLM (consistent with the checkpoint). Running the feature builder locally without MiniLM would produce an **incompatible** feature space, so it is not done.

## Unresolved evidence problem (kept honest)
`run.log` line: "visual recognition disabled (AttributeError: 'BaseModelOutputWithPooling' object has no attribute 'norm')" yet `run_metadata.json` says `visual_recognizer.enabled: true` and 25/26 registry objects carry CLIP evidence. The export is therefore not self-consistent and CLIP evidence is **not tied to an executed run**. The page shows this as an alert (`recognitionConsistency`). The patch in `clip_compat.py` fixes the cause but the notebook has not been rerun on Kaggle with it.

## Why live inference is blocked
1. MiniLM and CLIP weights are not in a local cache (`~/.cache/huggingface` absent; `sentence_transformers` not installed; HF is reachable but pulling CLIP ~600 MB is not possible: disk ≈ 0.5 GB free).
2. The feature builder (`glb_features`, `obj_features`, GLB parse, colour conversion) exists only in the notebook (cells 3, 5-7) and is not ported to `extras/`; the exported registry lacks material colours, so features cannot be rebuilt from it.
No live result is shown or implied. Offline outputs (activity predictions, priority report, relationships, corrected materials) come from the Kaggle run on a **test industrial cell (26 objects)**, which is *not* the library's Industrial scene (not a card).

## Data flow into the app
Export JSON → `parseBundle` → `meshIdsByObject` (verified to map to GLB nodes) → `rankForActivity` → `live/priority.rankLive` (the same frozen priority formula) → page. The live scenes use the **rule/keyword labeller + manifest activities** (`LABELLER_V1.md`), not SceneAct; SceneAct predictions do not drive the live priority panel. Imported cues are mapped but drawn by the viewer's own cues.

## Enable live inference (steps)
1. `pip install sentence-transformers` (or use `transformers` mean-pool + L2 normalise) and cache `sentence-transformers/all-MiniLM-L6-v2` (~90 MB) and, for visual evidence, `openai/clip-vit-base-patch32`.
2. Port notebook cells 3, 5-7 (`obj_features`, GLB reader, `glb_features`) into `extras/sceneact/` and add a golden test: features for `test_industrial_cell` must reproduce `activity_predictions.json`.
3. Serve it next to core (:8000) and add a "live" mode to `#/integration`; keep the offline label for exported files.
4. Rerun the patched notebook on Kaggle so `run.log` and `run_metadata.json` agree.

## Limits
Trained only on synthetic scenes; real-GLB accuracy unmeasured; one test cell; evidence/log mismatch open; no AI output reaches the live scene priority.
