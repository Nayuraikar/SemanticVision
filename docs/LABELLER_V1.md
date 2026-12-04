# Labeller v1 (product flow)

## Versions
- v0 (frozen, unchanged): the files and hashes in docs/FREEZE.md. Frozen scores and the evaluation scripts refer to v0.
- v1: viewer/src/labeller/v1/. The product upload flow uses v1 only. v1 imports v0 helpers and edits no v0 file.
- v1 has NOT been scored. No v0 number applies to it. It was chosen after the 11-13 diagnosis, so 11-13 are
  development scenes for it.

## Order
name tier -> cue rules (per mesh) -> unknown. CLIP never assigns a label.

1. Name tier: as v0. Junk names are not used.
2. Cue rules: the v0 table (docs/CUE_RULES.md, same features and thresholds, same order, first match wins),
   restricted to rules **2, 3, 4, 7, 8, 10, 13**. Rules **1, 5, 6, 9, 11, 12** are retired: they are skipped, so a
   later kept rule can match such a mesh. Rule numbers are not renumbered. A cue gives a role, never a class.
3. Coded set: as v0 (cluster with n >= 3 and v >= 2; priority x1.5). It changes no label.
4. CLIP (v0 view c, prompts and cut-off), one representative per cluster of the still-unknown meshes, produces a
   **suggestion** for every still-unknown member. A representative answered "unknown" gives no suggestion.

## Suggestions
- Shown in a "suggested" column and badged "AI-suggested", with CLIP's score.
- Accept per object, or per cluster (every still-unknown member of it).
- Only unknown objects can take a suggestion: name, cue, file and manual labels are never overwritten.
- An accepted label has source "clip" (representative) or "cluster-copy" (other member) and keeps the badge.
- Suggestions are not checked. One cluster accept copies one answer to every member.

## Unknown
No class and no cue role. It is shown as "unknown" and is low priority: activity role weight 0, so it gets no
activity tag and is Tier 3 (held in "Top priority only" and "Top + medium").

## Wording
Cue-only objects (a role, no class) are listed as "role guessed from behaviour". Several kept rules use shape and
size only.

## Textured materials
The object's colour for analysis and /correct is base-colour factor x mean linear colour of the base-colour texture
(alpha weighted, whole image, not only the UV region the mesh uses). A recolour sets the material colour to
target / mean (capped at 8 per channel) over the unchanged texture. No shader edit. Only the mean matches the
target: per-pixel colours, and every correction guarantee for them, are not checked. Emissive textures are not read.
An unreadable texture (e.g. compressed) falls back to the factor, with a warning.
