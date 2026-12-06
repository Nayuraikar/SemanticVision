# 04 Methodology: cameras, Tier definitions, constraints

## Cameras
Old campaigns (v1, v2, v3, v3_2, v3_3): six fixed orbit azimuths `CAMS = [0, 60, 120, 180, 240, 300]` (`eval/capture.py:12`); orbit mode, elevation 20 deg (`elev_rad=0.349`), radius = the scene's default orbit radius `s.__r0` (`eval/pwlib.py:38-41` `set_camera`). Fixed before results; not chosen by pair counts. Deviation allowed in v2: fewer cameras if capture time forces it (logged).
V4 (geometric rule, never chosen by pair counts; `docs/final_eval_v4/code/gen_v4_scenes.py:217-224` `cameras_for`; PV4 section 1):
| camera | target (m) | azimuth | elevation | radius |
|---|---|---|---|---|
| cam0 orbit | (0, 0.8, 0) | 0 | 20 deg | 1.15 * R0 |
| cam1 eye | (0, 1.6, 0) | 0 | 2 deg | 0.75 * R0 |
| cam2 close | mean xz of box centres of Tier-1 objects with role status_indicator or wayfinding and not legend (fallback `[0, 1.0, -D/2+1.3]`), y = 1.0 | 0 | 12 deg | 0.38 * R0 |
R0 = half footprint diagonal = `hypot(18, 12)/2`. Views with < 20 confusable pairs are reported as low-information, not dropped.
VirtualCity (external): same six orbit cameras (`PREREG_V3_3_EXT.md` section 4); only camera 0 has pairs (D22).

## Tier-1 / Tier-2
- Tier-1 = safety-critical colour-coded objects whose colour must not change. Rule (the corrector's own): `isTier1 = o.lamp || o.role === "status_indicator" || o.role === "wayfinding" || EMERGENCY.test(o.cls ?? "")` (`viewer/src/live/paletteCorrectorEnhanced.ts:25`); eval-side Python port in `eval/objects.py`; disagreements logged to `eval_v2/results/tier1_mismatch.csv` (PREREG_V2 section 1). EMERGENCY pattern text not read in this build (v1: emergency|sign|signal|traffic light|brake..., from `eval/PREREG_FROZEN.md` section 3).
- Tier-2 = all other (movable) objects.
- "Tier-1 changed" per cell: `exact` mode: count of visible Tier-1 objects with `max|medD - medA| > 1e-6` (`eval_v2/metrics2.py:85`; `constraints.py:43` tol 1e-6); pixel mode with purity gate and dE00 > 1.0 (`metrics2.py:86`; PREREG_V2 section 3).
- VirtualCity: every mesh labelled `{"class":"uncertain","role":"neutral"}` by rule (PREREG_V3_3_EXT section 2.1), so Tier-1 is identically 0 and "not evaluated".

## Hard constraints and naturalness (`eval_v2/constraints.py:6,37-50`)
| constant | value |
|---|---|
| `DL` (Oklab lightness cap) | 0.25 |
| `HUE` (hue cap, Tier-2) | 90.0 deg |
| `VEG_HUE` | (85.0, 175.0) deg |
| `LIGHT_HUE` (sky, road, ground, building, wall, floor, platform, rail, track) | 10.0 deg |
| `VEG_KEEP` | 5.0 deg |
| `GREY_C` | 0.08 |
| `HUELESS` (chroma below which hue is undefined) | 0.02 |
Violations counted per cell (`violations()`): `tier1` (changed), `nat` ("light" class hue change >= `LIGHT_HUE`; "veg" class leaving `VEG_HUE` unless within `VEG_KEEP` of original), `cap` (lightness change > `DL`, or hue change > `HUE`, or gamut violation outside [0, 1]), `nan`. Candidate violating any hard constraint is disqualified for that cell (PREREG_V2 section 3). Naturalness class from `naturalnessOf` (`paletteCorrectorEnhanced.ts:27-32`: "veg", "light" (LIGHT_ONLY pattern or role surface_path), "free").
