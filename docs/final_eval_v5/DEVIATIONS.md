# DEVIATIONS V5 (numbering continues from V4: D34+)
## D34. maskval check (b) dropped for lit scenes (before any V5 scoring)
- First V5 capture failed check (b) (rendered vs unlit authored colour, errors 0.27-0.45 vs tol 0.25) with (a),(c),(d),(e) passing. User decision: variant harness/maskval_v5b.py, check (b) dropped; no parameter changed; lit reference pass not feasible (no lighting model in the CPU harness); choice made before seeing which captures pass; no outcome data used. Fault injection (g31-g33, 100/type + 100 clean): FAR 0/100; flipped/swapped/missing/duplicate/wrong_visibility 100/100; shifted 8 px 54/100 (86/100 before). Details and hashes: PREREG_V5_ADDENDUM.md, data/code_hashes_d34.txt, registry/v5b_fault_injection.json. valcap_v5.py edited to call the variant (its pre-D34 hash is superseded).
- Consequence: colour-identity of masks is no longer checked in V5; mask validity rests on orientation, registry, centroid raycast and dense raycast agreement. Small mask shifts (8 px) are detected 54% of the time.
## D35. STOPPED at the load gate (2026-12-06 20:05), no capture accepted, nothing scored
- After D34 the capture stage could not start: 1-min load stayed >= 1.5 for the full 10-minute limit (last 1.76; 1.62 five minutes later). Top CPU users at the stop: Terminal 13.6%, claude 8.8%, Spotify 5.9%, WindowServer 2.8%, wifi/driver daemons <2%, Edge helpers <1%. Per the run rules the run stopped; no threshold or gate was relaxed. Saved list: logs/loadgate_fail.txt is NOT written (gate was run via loadgate.py CLI; list is above).
- State: PREREG_V5 + addendum frozen, 8 scenes generated (seed0 20270200), D34 validator frozen and registered, 33 pytest pass. Captured so far: s01 protan0.4 enhanced only (cached, not yet validated with the variant). Resume = start drive_v5.py capture (resumable) once load < 1.5; then drive_v5.py score, tritan-capture, tritan-score, analysis_v5.py, reproduce_v5.sh and V5_RESULTS.md are still TO DO.
## D36. Path bug in valcap_v5.py (capture directory name), fixed 2026-12-06 (user-approved, conditions 1-5)
- Bug: valcap_v5 looked for capture dirs named `protan1` (format :g) while capture writes `protan1.0` (str(float)). Every sev 1.0 capture was reported "missing_capture" (s01 protan1.0 enhanced, 3 attempts; records in logs/capture.jsonl and logs/status.log stay). Sev 0.4 is identical under both formats.
- Diff (only two path expressions; no validation logic, threshold or parameter touched):
```
18c18
<         d = capdir / scene / f"{kind}{sev:g}" / variant / f"cam{ci}"
---
>         d = capdir / scene / f"{kind}{float(sev)}" / variant / f"cam{ci}"
31c31
<     for ci in range(3): mv.require_valid(reps, capdir / scene / f"{kind}{sev:g}" / variant / f"cam{ci}")
---
>     for ci in range(3): mv.require_valid(reps, capdir / scene / f"{kind}{float(sev)}" / variant / f"cam{ci}")
```
- Hashes: old 8dedb4ea...f64f, new 7cc2e7c0...7b9a (data/code_hashes_d36.txt); registered as registry/v5_valcap_d36.json.
- Earlier validations: only s01 protan0.4 enhanced and standard existed as passing records. Their dirs (protan0.4) were the real capture dirs under both versions, all 3 cams checked and passed (no missing_capture), so they stand unchanged. The one bogus s01 protan1.0 enhanced record was moved to logs/validation_bogus_D36_s01_protan1.0_enhanced.json and re-validated by the pipeline. No other captures were accepted before the fix.
- State check before restart: no V5 capture, score or drive process was running (only vite and profile_app, which are needed).
## D37. V5 stopped by the user before scoring (about 22:10)
- Stopped on instruction during the capture stage (14/64 captures validated: s01 complete, s02 6 of 8). No scoring, analysis, tritan or deliverables were run; no partial data analysed; V5 is not used for claims. Only V5 processes were killed; v5rich symlinks removed. See STOPPED.md.
