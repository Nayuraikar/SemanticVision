# Palette correction (frozen before the first run; hand-set, not fitted, not evaluated on people)
Inspired by Kuhn et al. 2008 (naturalness-preserving recolouring for dichromats), Lau et al. 2011 (cluster-based
optimisation) and Machado and Oliveira 2010 (temporal coherence). Not a replication of any of them.
Code: viewer/src/live/paletteCorrector.ts (pure), colour.ts (conversions).

## Colours and conversions
Input and output colours are modelled lit colours in linear sRGB, [0,1].
- sRGB encode/decode: IEC 61966-2-1 (cut 0.0031308 / 0.04045).
- linear sRGB -> XYZ (D65): rows (0.4124 0.3576 0.1805) (0.2126 0.7152 0.0722) (0.0193 0.1192 0.9505).
- XYZ -> CIELAB: white (0.95047, 1, 1.08883), cube root above 216/24389, else (24389/27 t + 16)/116.
- OKLab (Ottosson 2020) from linear sRGB and back, by its two published 3x3 matrices and cube root.
- Path: variables in OKLab -> linear sRGB -> gamut clamp -> Machado -> XYZ -> CIELAB -> CIEDE2000.
- Gamut clamp: L clamped to [0,1]; if linear sRGB leaves [0,1], chroma is bisected (24 steps) at constant L and hue,
  then channels are clipped.
- Observer: the existing Machado matrices (cvd.ts) at the observer's type and severity, whatever the profile's model.

## Three quantities per pair
(1) typ: CIEDE2000 of the two original colours. (2) before: of their Machado simulations. (3) after: of the Machado
simulations of the CORRECTED colours. All pass/fail uses (3).
target = typ clamped to [12, 25]. A correction pair has typ >= 10.
already clear: before >= target. separated by colour: after >= target. Otherwise needs a cue if the two original colour
names differ (the cue then tells them apart), else unresolved.

## Palette
Greedy over objects by priority (high first), then screen area: join the first colour within CIEDE2000 2 of its
representative with the same lamp and held flags, else open one. At most 60 colours: later objects that fit none are
left authored and counted. Per colour: representative (its first member's colour), members, weight = highest member
priority, held, lamp, screen area (sum).

## Objective (minimised over the OKLab colour of each palette entry)
L = ALPHA * sum over correction pairs of w_ij * max(0, target_ij - after_ij) / 25
    + BETA * sum over colours of gamma_i * (DE00(corrected_i, original_i) / 20)^2
ALPHA = 1.0, BETA = 1.0. w_ij = the lower weight of the two colours.
The shortfall is LINEAR: changed from the squared form before any run, on the user's decision, because a squared
shortfall has no pull at the target, so its minimum always stops short of it.
gamma_i, first rule that applies: 4.0 if held, or weight < 0.3, or the colour has no correction pair with before < target;
0.5 if weight >= 0.7; otherwise 1.0.

## Constraints (a candidate move breaking one is rejected)
- Shift: DE00(corrected_i, original_i) <= 20. Held colours never move.
- Protection (separate from the pass target): for EVERY palette pair with before >= 10, after >= 10.
- Safety colours (lamp whose colour name is RED, ORANGE, AMBER, YELLOW or GREEN) are searched in OKLCh with hue within
  12 degrees of the original; lightness and chroma step 0.08/0.04/0.02/0.01, hue 4/2/1/0.5 degrees.
- Update cap (live only, when a previous solution exists): DE00(candidate, previous_i) <= 8.

## Search
Coordinate descent. Colours in order of weight (high first). Step sizes in OKLab units 0.08, 0.04, 0.02, 0.01. For each
step size: phase 1 moves the first axes only (protan, deutan: L and b; tritan: L and a), phase 2 all three axes
(safety colours: L, C, h in both phases, phase 1 without h). Each phase: at most 6 sweeps, + and - per axis, a move is
taken if L falls by more than 1e-9; the phase ends early after a sweep with no move.
converged: the last sweep of the last phase moved nothing. iteration cap: otherwise. update cap: an improving move was
refused by the update cap alone.
Warm start: from the previous solution if it satisfies shift and protection for the new palette, else from the originals.

## Members and objects
Each member gets its colour's OKLab offset added to its own colour, gamut clamped; if that moves it over DE00 20, the
offset is bisected down. Object guard (protection at object level): while any object pair with before >= 10 has
after < 10 and one of them changed, take the colour with the larger shift among the two: halve its offset the first
time, remove it the second time.

## Applying to materials (no shader edit)
Target lit colour T per object: albedo' = clamp(albedo * T / lit) per channel (shading is kept); what albedo cannot
give is added as emission, so the modelled lit colour equals T. Pass/fail is on modelled lit colours, not read pixels.
Textured materials can only be tinted uniformly (tint = albedo' / texture mean, capped at 8): texels of different
colours in one texture cannot be corrected separately. Such objects are counted and the screen says so.

## Temporal coherence (live)
Recompute when the palette signature changes: object states (lit colour in steps of 1/20), priorities in steps of 0.1,
lamp states, holds, observer. Warm start, update cap 8, and a linear blend over 300 ms. A lamp that changes state takes
the new state's colours at once. A solve that ended on the update cap runs again.

## Cues
For pairs that need a cue: a tag with the colour name and its family symbol, in the Corrected panel only, placed
outside the object's box (above, else below, right, left; omitted and counted if none fits), with a legend.
RED ■, ORANGE ◆, AMBER ◈, BROWN ⬟, YELLOW ▲, GREEN ●, CYAN ⬢, BLUE ★, PURPLE ✚, PINK ♥, GREY ○, WHITE □, BLACK ✖.

## Key pairs (same selection for every path)
Objects in view are grouped by original colour (CIEDE2000 2, lamps apart). A confusable pair: two groups with typ >= 10
and before < 10. One row per group pair: its member pair with the highest lower priority. Key pairs: the first 10 rows
by lower priority (high first), then smaller before, then ids. All lamp-lamp rows are also listed separately.
A key pair passes by colour if after >= target; else cue-assisted if its colour names differ, else unresolved.
Headline: "n of m key pairs pass", n = by colour, m = rows evaluated (never padded).
Clear pair worsened: any object pair in view with before >= 10 and after < 10.

## Default path (C2), over the four A/B scenes together
A path with any clear pair worsened is never chosen over one with none. Then more key pairs passing by colour, then
lower mean shift (mean DE00 of changed objects' lit colours), then the old path.

## Synthetic test (B11)
12 pairs (sRGB 8-bit). The task names ten; the last two of the eight non-controls are second shades.
red/green (200,40,40)/(40,140,40); orange/green (230,130,20)/(110,160,40); brown/green (140,85,30)/(80,115,40);
pink/grey (225,130,160)/(160,160,160); blue/purple (50,80,200)/(125,60,190); yellow/green (220,200,40)/(130,190,60);
blue/green (tritan) (40,110,190)/(30,145,120); yellow/pink (tritan) (230,205,90)/(240,160,170);
red/green dark (150,35,35)/(55,100,35); blue/purple light (110,150,225)/(165,135,215);
control black/white (25,25,25)/(235,235,235); control navy/light yellow (20,30,90)/(245,230,140).
Priority patterns: high (0.8, 0.8), low (0.2, 0.2), mixed-held (first held 0.5, second 0.8).
x protan, deutan, tritan x severity 0.5, 1.0 = 216 cases, one configuration for all.
