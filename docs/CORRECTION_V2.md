# Palette correction v2 (frozen before any v2 code or run; hand-set, not fitted, not evaluated on people)

## v1 baseline (docs/CORRECTION.md, as recorded; not a tuning target)
Synthetic test: 216/216 invariants held, but colour separation was only 20/102 (18/34 pair-high, 0/34 pair-low,
2/34 held-mixed). The search stopped at about 24.7 against target 25.0 (near-miss). Pairs starting below 10 were
unprotected and drifted from shading. Pairs weighted "other" were not moved. These are known v1 weaknesses.

Code: viewer/src/live/paletteCorrectorV2.ts (pure). Conversions, gamut clamp and DE00: those of v1 (colour.ts).
All DE00 is CIEDE2000 from CIELAB D65 of linear sRGB in [0,1].

## A. What is corrected and measured
- Palette colour of an object: albedo (linear). A LAMP whose emission has max > 0.05: emissive / max(1, max emissive).
  A lamp: role status_indicator, or the app's safety-lamp test (class light/indicator tagged signal or hazard).
- Applying: non-lamp or unlit lamp: albedo := corrected colour, emission unchanged. Lit lamp: emissive := corrected x
  the original scale max(1, max emissive); albedo := corrected x (max original albedo / max corrected).
- Pairs are evaluated at palette level (albedo/emissive) and at rendered level (E).
- Observer: Machado (cvd.ts) at the observer's type and severity. At severity 1.0 a second model, never optimised
  against, cross-checks: protan/deutan Vienot 1999, tritan Brettel 1997, constants of the public-domain DaltonLens
  reference implementation (libDaltonLens.c). Output clipped to [0,1]. Below severity 1.0 there is no cross-check:
  colour passes are reported in a separate column "colour, not cross-checked" and never as robust.

## B. Pair selection
- Meaning of an object: (role, state). Lamp state: warning or critical health if known; else by emission: red "stop",
  amber "caution", green "go", other lit "on"; unlit "off". Non-lamp state: its label state, else "default".
- Palette entries: greedy over objects by priority then screen area; join the first entry within DE00 2 with the same
  meaning, lamp flag and hold flag; else open one. At most 60; later objects keep authored colours and are counted.
- A candidate pair: two entries with DIFFERENT meaning, not both role neutral, normal-vision DE00 >= 10 (lamp-lamp
  pairs: no such minimum), with a member pair both in the frustum, both visible (E mask), and screen distance of box
  centres < 0.5 of the view diagonal (px). Its representative: the such member pair with the highest lower priority.
  Rank: lower priority of the two (docs/PRIORITY.md), high first; then smaller before; then ids.
- Key pairs: ALL lamp-lamp candidate pairs (mandatory, exempt from the distance rule), plus the first 20 other
  candidates by rank that are not already clear, plus every other candidate that is already clear (reported only in
  "already clear"). m = pairs actually evaluated; never padded. Headless palettes have no geometry: every pair of the
  given palette is a candidate (the distance, visibility and normal-DE00 rules are not applied).

## C. Constrained optimisation
- target = min(25, max(12, normal-vision DE00 of the pair)). MARGIN = 1.0. Constraint: Machado DE00 >= target + 1.0.
- Cost: sum over entries of (0.25 + priority) x DE00(corrected, original), minimised by the order and search below
  (a heuristic, not a proof of the global minimum).
- Variables in OKLab. Intact axes: protan, deutan: L and b. tritan: L and a.
- Safety colours (lamp whose colour name is RED, ORANGE, AMBER, YELLOW or GREEN): OKLCh, hue within 15 degrees of the
  original (after gamut clamp, tolerance 0.5; not tested when chroma < 0.02).
- Limits: shift DE00(corrected, original) <= 30 if lightness-dominant (|dL*| >= hypot(da*, db*)), else <= 20.
  Gamut clamped. Held entries never move. Total palette shift (mean, max) is reported.
- A candidate for entry i must keep: the limits; protection (D) against the current colours of all others; every key
  pair of i that is already satisfied. For the pair being solved it must also meet the constraint.
- Search for one entry, first stage with a solution wins; within a stage the smallest shift DE00 wins:
  1. line along L: offsets k x 0.01, |offset| <= 1.0; if none, line along the second intact axis: k x 0.005,
     |offset| <= 0.3. Safety: L line, then chroma factor 0..1.6 step 0.05.
  2. 2-D: dL k x 0.04 (|dL| <= 0.6) with second axis k x 0.02 (|d| <= 0.3). Safety: the same dL with chroma factor
     0..1.6 step 0.1 and hue offsets -15, -7.5, 0, 7.5, 15.
  3. projection: 14 bisections on the OKLab segment from the entry's current colour to the winner, keeping the
     nearest point that still satisfies everything.
- Joint solve: coordinate descent over violated key pairs, in rank order (descending priority), at most 40 sweeps,
  stopping after a sweep that changes nothing. For a pair, the lower-priority member is tried first (ties: the later
  id), then the other. If neither alone can: the first moves to its admissible candidate (both stages' grids) with the
  largest pair DE00, then the second is solved; if that fails both are restored. Weight decides only who moves first.
- Final pass: moved entries, lowest priority first, are bisected back towards their original colour (14 steps) while
  everything satisfied stays satisfied.
- A pair left below target + 1.0 is "needs cue"; its best achieved DE00 (largest seen among admissible candidates) is
  reported. It is never counted as passed. No colour is moved only to get partway.
- Members get their entry's OKLab offset, gamut clamped, bisected down to their own shift limit. Object guard: while
  an object pair in the protection set is violated and one of them changed, the offset of the entry with the larger
  shift is halved, the second time removed.

## D. Protection and stability
1. Protection set: EVERY pair, key or not, whose Machado DE00 before is >= 8. Constraint: after >= min(before, 12).
2. Rendered: a measured object pair with rendered before >= 8 and rendered after < min(before, 12) - 1 is "worsened":
   the correction of the offending colour (the changed one with the larger shift; ties: lower priority) is reverted,
   one step per readback, logged, and stays reverted until the next re-solve.
3. Re-solve only when (a) the key-pair set changes, (b) a lamp state changes, (c) a priority tier changes (high >= 0.6,
   medium >= 0.3, else low), (d) a protected pair with a changed member goes from more than floor + 1.5 at solve time
   to floor + 1.5 or less (floor = min(before, 12)); also on a change of observer, activity or correction mode.
   Blend about 300 ms. Warm start from the previous solution (kept where it satisfies limits and protection).
   Per update, no colour moves more than DE00 6 from its previous corrected colour (bisected towards the new one;
   if that breaks protection the previous colour is kept); status "update cap", and it is solved again next update.
   A lamp that changes state is a new entry and takes its colour at once.

## E. Rendered-level measurement (headline)
- Pixels come from the Corrected panel's render target BEFORE the observer pass of the panel composite (linear), and
  for "before" from the original render target of the same frame and camera. The composited canvas is already
  observer-simulated, so it is not used: simulating it again would be wrong.
- Object masks: an extra ID pass at the same size and camera (each mesh drawn flat in its own id colour with a stock
  three.js basic material, depth tested, no antialiasing). The mask is eroded by one pixel (3x3); fewer than 4 pixels
  left: the object is not measurable (counted as not visible).
- Per object: per-channel median over its mask, clipped to [0,1], then through the observer simulation (Machado, and
  the second model at severity 1.0), then DE00. A pair whose palette and rendered "after" differ by more than 3 is
  flagged.

## F. Proxy discriminability (NOT a measure of human performance)
Per key pair, before and after: the two Machado-simulated colours in CIELAB are the centroids. 500 samples of each,
Gaussian noise sd 1.5 on each of L*, a*, b*; each sample goes to the centroid with the smaller DE00. Value = accuracy
over the 1000 trials. Generator mulberry32, seed 20261202, Box-Muller; the same seed for every pair.

## G. Non-colour cues (Corrected panel only)
- Lamps in a lamp-lamp key pair ALWAYS: state label + shape: go/on/normal "check", caution/warning "triangle",
  stop/critical "exclamation", off "dash".
- Other key pairs that are needs-cue or model-dependent: colour-name tag + role word (+ state if not "default") + a
  family marker by role: hazard, agent: triangle; status_indicator, interactive: ring; wayfinding, surface_path:
  square; every other role: dash. Shape and text come from role and state, never from colour alone.
- Beside the object, never covering it; tag height = 2.8% of the panel height, clamped to 12..18 px; with a legend.
- Cue-assisted: both objects' cues differ in (shape, text without the colour name) and, live, both tags are placed.
  Otherwise unresolved. A cue-assisted pair is never reported as colour-separated.

## H. Material coverage
Per corrected object: plain; shared (the file shared the material; cloned per object by the loader, so only the
intended object changes); emissive (emission max > 0.05; emission is changed for lamps only); textured (uniform tint
of the texture: "approximate"); vertex-coloured (per-vertex colours cannot be set without a shader edit:
"unsupported", held, not reported as corrected).

## I. Pass definitions (each key pair gets exactly one)
- already clear: Machado before >= target, at palette level and, where measured, at rendered level.
- separated by colour (robust), severity 1.0: Machado after >= target + 1.0 at palette level AND >= target at
  rendered level, AND the second model after >= target at palette level and rendered level.
- model-dependent, severity 1.0: the Machado conditions hold, the second model's do not.
- colour, not cross-checked: severity < 1.0 and the Machado conditions hold.
- otherwise needs cue: cue-assisted (G) or unresolved.
Headless (no rendering) the rendered conditions are not applied, and the report says so.
Headline: "n of m key pairs separated by colour (robust), k cue-assisted, u unresolved, c already clear", plus the
model-dependent or not-cross-checked count when non-zero, plus clear pairs worsened at both levels (must be 0).
Palette-level worsened: a protection-set pair with after < min(before, 12) - 1e-6.

## J. Personalisation
The corrector takes {type, subtype, severity, source}; subtype is -anopia at severity 1.0, else -anomaly; source is
screening_estimate | clinician_assessed | manual. Pure: a profile change re-simulates and re-solves without reloading
the scene or moving the camera. The screen shows the source and "estimated, not a diagnosis".

## Synthetic experiment
12 pairs (sRGB 8-bit). Non-lamp: red/green (200,40,40)/(40,140,40); orange/green (230,130,20)/(110,160,40);
brown/green (140,85,30)/(80,115,40); pink/grey (225,130,160)/(160,160,160); blue/purple (50,80,200)/(125,60,190);
yellow/green (220,200,40)/(130,190,60); blue/green (40,110,190)/(30,145,120); yellow/pink (230,205,90)/(240,160,170);
control black/white (25,25,25)/(235,235,235); control navy/light yellow (20,30,90)/(245,230,140).
Lamp: normal/critical (30,200,90)/(230,40,40); warning/critical (240,170,20)/(230,40,40).
Priority patterns: high (0.8, 0.8); low (0.2, 0.2); mixed-held (first held at 0.5, second 0.8).
x protan, deutan, tritan x severity 0.5, 1.0 = 216 cases. v1 and v2 run on the same palettes and are classified by I
(v1's own pass rule, after >= target without margin, is printed as an extra line). One configuration; no tuning after.
Colour-separated count for the v1/v2 comparison = robust (severity 1.0) + colour, not cross-checked (0.5).
