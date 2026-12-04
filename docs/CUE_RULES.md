# Cue rules (experiment; written 2026-12-01 BEFORE any scoring; do not edit afterwards)
Not independent: the author had already read truthMap.ts, earlier 04-10 labeller results and some 04-10 mesh names.
No feature distributions or cue scores had been looked at. Mesh, clip and material names are never inputs to a rule.

## Cluster key
geometry signature (hash of local positions rounded to 1e-4 + vertex and index counts), world scale (2 decimals),
mesh name split into words, digits and truthMap COLOURS removed.

## Features (metres, world axis-aligned box at load time, y up)
- E: largest channel of authored emissive x intensity.
- Eanim: an emissive factor or strength track on the mesh's material whose values change.
- Tanim: a clip track (position, quaternion, scale) with changing values on the mesh or an ancestor.
- dims: a <= b <= c sorted box sides; ys vertical side; hmax/hmin larger/smaller horizontal side.
- upright panel: ys > hmin, and hmin = a. flatness: a / b. slenderness: b / c.
- h: box bottom minus floor level; floor level = 5th percentile of all box bottoms.
- n: cluster size. v: distinct (albedo, emissive) colours in the cluster, each channel rounded to 0.1.

## Rules (first match wins; no match = unlabelled)
| # | condition | role |
|---|---|---|
| 1 | ys = a, ys <= 0.2, hmin >= 1.0, h <= 0.2 | surface_path |
| 2 | upright panel, 1.7 <= ys <= 3.0, 0.6 <= hmax <= 2.0, a <= 0.15, h <= 0.2, E <= 0.05 | interactive |
| 3 | Tanim, h <= 0.4, c >= 0.4 | agent |
| 4 | Eanim | status_indicator |
| 5 | E > 0.05, upright panel, flatness <= 0.15, c >= 0.6, h >= 2.0 | wayfinding |
| 6 | E > 0.05 | status_indicator |
| 7 | c >= 2.0, a <= 0.4, ys >= 1.5 | structure_decor |
| 8 | slenderness <= 0.15, c >= 0.5 | structure_decor |
| 9 | c <= 0.12, 0.7 <= h <= 1.7, (v >= 2 or n >= 3) | interactive |
| 10 | upright panel, flatness <= 0.15, h >= 1.8, 0.3 <= c <= 2.5 | wayfinding |
| 11 | n >= 6, c <= 0.25, 0.3 <= h <= 1.8, v >= 2 | neutral |
| 12 | n >= 3, c >= 0.5, h <= 0.2 | structure_decor |
| 13 | c >= 1.5 | structure_decor |

## Scoring (fixed here too)
- Truth: parseTruth (frozen truthMap) on the labels file; meshes with no truth are not scored.
- Coverage: labelled share, of scored meshes and of all meshes. Role accuracy: correct / labelled scored meshes.
- CLIP: representative = first mesh of each cluster in load order; its answer goes to every member. Predicted class
  "unknown" (incl. below the 0.35 cut-off) = unlabelled, never counted as role "neutral". correct / wrong compare roles.
- CLIP variants, 224 px, batch 8, same representative order, all representatives (no small-mesh skip):
  a tight crop (createCropRenderer); b the whole scene framed at 2.5x the target's box (near/far clipped to that
  sphere); c from the file's camera position, turned to the target, fov 60, rest at 35% brightness, target drawn on top
  with a magenta outline.
- Combinations: cues, CLIP a/b/c, cues then CLIP x where cues give nothing, CLIP x then cues where CLIP gives nothing.

## Addendum 1 (product flow; written 2026-12-01 BEFORE any measurement with it; the text above is unchanged)
The text above is the first 3015 bytes of this file, sha256 46810cbc932c77ac5c8758629c5e82d8068593a52f4a9c40f8428250f3fb7ebb. Rules 1-13 are not changed.

### Pipeline order
name tier -> cue rules (per mesh) -> CLIP view c, one representative per cluster of the meshes still unknown
(first such member in load order; prompts.json and min_confidence unchanged) -> unknown.
The representative's answer ("unknown" included) goes to the other still-unknown members only; a name or cue
label is never overwritten. Source: name / cue (with rule number) / clip / cluster-copy.
A cue gives a role, never a class. A cue "neutral" counts as labelled.

### Junk names
A mesh name that is empty, or only "mesh" / "node" / "object" with digits and punctuation, is junk: the name tier
does not use it and it adds nothing to the cluster key. Animation clip names and material names are never read.
(Animation tracks are bound to their node by three.js; the binding text carries no meaning to any rule.)

### Coded set (activity priority bonus)
Coded set: a cluster with n >= 3 and v >= 2 (identical meshes in varied authored colours; n, v as under Features).
Priority = role weight x time-to-contact x recent change x CVD risk x coded, coded = 1.5 for a member, else 1.
Hand-set, not fitted. It changes no role; a role weight of 0 (incl. role neutral) still gives priority 0.
