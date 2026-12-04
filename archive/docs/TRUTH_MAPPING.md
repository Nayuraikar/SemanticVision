# Truth mapping (written 2026-12-01 BEFORE any truth file was read; do not edit after scoring)
Known to the author: the pipeline code, prompts.json, the truth vocabulary and builders/truth_schema.md (definitions only).

## Roles (primary metric)
Identity: the labeller and the truth use the same 8 role names. A mesh's predicted role is the `role` of its final label
(analysis update, else loader label). No role (including a CLIP "unknown" answer) = uncovered, never "neutral".
Nothing is derived from the class after the pipeline.

## Classes (secondary)
The input is the class the shipped pipeline emits, after CORE_CLASS: CLIP or name "lamp" and "traffic signal" are both
emitted as "light" and cannot be told apart, so they score as "light". "-" = no class predicted.

| labeller class | truth class |
|---|---|
| object | - |
| unknown | - |
| indicator | lamp |
| light | light |
| lamp | light |
| traffic signal | lamp |
| sign | sign |
| door | door |
| button | other |
| wire | wire |
| pipe | pipe |
| gauge | gauge |
| screen | screen |
| car | vehicle |
| vehicle | vehicle |
| pedestrian | person |
| person | person |
| food | produce |
| plant | produce |
| furniture | furniture |
| wall | wall |
| floor | floor |

Any other labeller class: other.

## Definitions
- Every mesh counts. Role accuracy: correct / covered. Accuracy over all: correct / all meshes (uncovered = wrong).
- Class accuracy: correct / meshes with a predicted class.
- "True lamps" = meshes with truth role status_indicator; truth class lamp is reported separately. "Moving objects" =
  truth role agent.
- Coded set: detected sets are the clusters codedIds marks (n >= 3, v >= 2), per scene. Member recall: truth meshes
  with a non-null coded_set that are in any detected set. A detected set matches when more than half of ALL its members
  share one truth coded_set id; exact match (same member list) is reported too.
- Wrong representative: a mesh with source "clip" and at least one cluster copy whose role differs from its own truth
  role (no role = wrong; also split into wrong role / answered unknown). Inherited: its copies that are wrong too.
  Representatives without copies are counted separately.
- Majority baseline: the most common truth role, per scene for scene rows and over all scenes for the pooled row.
