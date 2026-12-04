# SemanticVision architecture (as implemented, 2026-12-02)

Status tags: **[T]** tested in this release pass (see TEST_RESULTS.md), **[P]** partial, **[O]** offline snapshot, **[B]** blocked, **[F]** future work.
Frozen: PRIORITY.md formula, CORRECTION_V2/V2_1 specs, core/ (hash-tested). Nothing below changes them.

## Components
| Layer | Where | Role | Status |
|---|---|---|---|
| Core solver server | `core/` (FastAPI, :8000) | `/correct` (palette solve, gate, allocator), `/profiles` (observer profiles) | [T] pytest, core hash |
| Protocol | `protocol/` | pydantic models + JSON schema + generated TS types | [T] |
| Viewer | `viewer/` (Vite + React + Three.js, :5173) | scene library, live 3-panel view, labeller, priority, correction v2.1, study, PAGP, integration pages | [T] vitest, tsc, build, Playwright |
| Three.js adapter | `adapters/threejs/` | snapshot/override bridge between viewer and core | [T] |
| PAGP | `native/` (C++/NEON/OpenMP/Metal), `bench/pagp_*.py`, `viewer/src/pagp/` | standalone CIEDE2000 kernel benchmark; not called by the live solver | [T] verify; timings noisy, quiet rerun [B] (disk) |
| SceneAct (AI) | `kaggle/semantic-vision.ipynb`, `extras/sceneact/`, `viewer/src/integration/` | activity/role model trained on Kaggle; viewer shows exported results | [O] offline snapshot; live inference [B] |
| Study | `viewer/src/study/` | human-evaluation framework (#/study) | [P] framework tested, no participants |

## 1. Complete architecture
```mermaid
flowchart LR
  U[User] --> V[Viewer React/Three.js]
  V -->|GLB| L[Scene loading + labeller]
  L --> R[Object registry: ids, roles, lamps]
  V --> O[Observer profile kind+severity]
  O -->|POST /profiles| C[core server :8000]
  R --> P[Priority engine live/priority.ts]
  A[Activity selection] --> P
  P -->|ranking, task tags| X[Correction v2.1 live/paletteCorrectorV2.ts]
  O --> X
  X -->|material overrides + cue tags| T[Three.js render x3 panels]
  X <-->|/correct| C
  K[Kaggle SceneAct export] -.offline.-> I[#/integration page]
  PG[native PAGP bench] -.separate.-> D[#/pagp dashboard]
  V --> S[#/study human evaluation]
```

## 2. Scene loading and object identification
```mermaid
flowchart TD
  Card[Library card] --> St{viewer/public/scenes/ID.glb exists?}
  St -->|yes| Real[load real GLB via /library-glb/ID.glb]
  St -->|no, road| Sim[built-in TrafficSim stand-in, badge shown]
  St -->|no, theatre/atc/substation| Dis[card disabled: awaiting model]
  Real --> Disc[discover(): manifest keyword/role matching -> offered/hidden activities]
  Sim --> Disc
  Disc --> Lab[labeller v1: names -> cues -> clusters; CLIP only suggests]
  Lab --> Reg[object registry with role + source]
  Reg --> Edit[user may edit role: source=manual]
```

## 3. AI training and inference
```mermaid
flowchart TD
  Syn[Synthetic scene generator, 9 envs, notebook cells 2-3] --> Feat[obj_features: MiniLM embedding 384 + geometry 10 + material 8 + meta 2 = 404]
  Feat --> Train[SceneActV2 2.19M params, 14 epochs on Kaggle]
  Train --> Ck[sceneact_checkpoint.pt in kaggle/semanticvision_outputs.zip]
  Ck --> Load[extras/sceneact/sceneact.py strict load: tested]
  GLB[test GLB] --> Parse[notebook cells 5-7: GLB parse, CLIP+rules, glb_features]
  Parse --> Feat
  Ck --> Inf[notebook inference on Kaggle]
  Inf --> Exp[exported JSON: registry, activity_predictions, priority_report]
  Exp --> Page[#/integration: labelled OFFLINE snapshot]
  Live[Live inference in viewer] -. blocked: MiniLM weights absent locally, feature builder only in notebook .-> Page
```

## 4. Activity selection and priority
```mermaid
flowchart LR
  Act[Activity chip] --> Rel[A: primary 1.0 / secondary 0.6 / other 0.05; free explore 0.5]
  Sim[Simulation clock] --> TS[T time-to-contact, S recent state change]
  Obs[Observer + pairs] --> Vv[V CVD risk]
  Lamp[Lamp state] --> Fl[F safety floor 0.6 / 0.8]
  Rel & TS & Vv & Fl --> Fm[P = clamp max F, A*0.5+0.5T*0.75+0.25S*0.75+0.25V]
  Fm --> Rank[ranked list] --> Tags[solver task tags -> correction] 
  Rank --> UI[priority panel + box overlays]
```

## 5. CVD simulation and correction
```mermaid
flowchart TD
  Obs[Observer kind protan/deutan/tritan, severity 0..1] --> M[Machado matrix, cvd.ts]
  M --> Sim[panel 2: As I See It shader]
  Reg[registry + priorities] --> Pairs[key pairs: dE00 normal vs simulated]
  Pairs --> Sel[selectPairs, hue/shift limits, protected pairs]
  Sel --> Solve[solveSequence palette optimiser + judge on rendered level]
  Solve --> Apply[applySolved: material classes -> overrides]
  Solve --> Cue[non-colour cues: placeCues -> tags/shapes]
  Apply --> P3[panel 3: Corrected]
  Cue --> P3
  Solve --> Rb[rollbacks if a clear pair gets worse]
```

## 6. PAGP workflow
```mermaid
flowchart LR
  V[python -m native.verify: CPU bit-identical, GPU within tolerance] --> B[python -m bench.pagp_gpu: tuning + held-out workloads, rounds]
  B --> S[bench/results/pagp_gpu/SESSION: summary.csv env.json policy.json]
  S --> E[python -m bench.pagp_report export]
  E --> J[viewer/public/pagp/data.json]
  J --> Pg[#/pagp charts]
```

## 7. Human evaluation
```mermaid
flowchart TD
  In[Intro] --> Co[Consent] --> Code[Anonymous code, group, category] --> Pr[Practice block]
  Pr --> Mn[Main blocks: scene x condition, Latin square, seeded]
  Mn --> Q[Question from registry: fixed view, numbered markers, click answer + confidence]
  Q --> Tr[trial record: correct/skip, RT, confidence]
  Tr --> Done[Completion] --> Dash[#/study/results: Wilson CI, strict acc] --> Exp[CSV/JSON export, delete data]
```

## 8. User journey
```mermaid
flowchart LR
  Gate[Observer setup] --> Lib[Scene library] --> Orig[Original] --> Id[What was identified] --> Act[Activities] --> Exp[Experience: Original | As I See It | Corrected]
  Exp --> Pri[priority panel + tags] 
  Exp --> Menu[Study / PAGP / Integration pages via menu]
```
