# SemanticVision user guide

## Run it
```
# terminal 1: correction server
.venv/bin/python -m uvicorn extras.profile_app:app --port 8000
# terminal 2: viewer
cd viewer && npm run dev          # http://localhost:5173
```
Production build: `cd viewer && npm run build`.

## Journey
1. **Observer setup** (first screen, required): type protan/deutan/tritan and severity 0-1 (or calibrate). Severity 0 is normal vision; the correction engine is not guarded for it (see CVD_CORRECTION.md).
2. **Scene library**: Road (built-in stand-in, badge shown), Airport, Supermarket, Industrial, Railway, Hospital (real GLBs in `viewer/public/scenes/`). Medical Theatre, Air Traffic Control, Substation are disabled until `viewer/public/scenes/<id>.glb` exists. "Upload your own scene" accepts a .glb (best effort).
3. **Original → What was identified → Activities → Experience.** Identification shows boxes per object role; click a tag to read or edit its role (edits are marked manual). Pick an activity: the priority list, tags and correction recompute.
4. **Experience**: four panels: Original, As I See It (your simulated vision), Corrected (as I see it), and Corrected with no simulation (the colours the screen would actually show). Hold **C** to compare, strength and divider controls, "Why was this changed?". Move with WASD/arrows, look with mouse, **E** interacts (steps a lamp), camera zoom with wheel.
5. **Priority panel**: ranked objects with A (activity relevance), T (time to contact), S (recent change), V (CVD risk), F (safety floor); hover a box for the breakdown. Safety floors (0.6/0.8) override activity relevance by design (see PRIORITY.md).
6. **Other pages** (menu): `#/pagp` benchmark dashboard (real exported session, labelled provisional), `#/integration` (offline SceneAct snapshot), `#/study` and `#/study/results` (human evaluation; pilot until ethics approval), `#/eval-labeller`.

## Study (researcher)
Participant code, group, optional self-reported category; "Researcher settings" holds the correction profile and the pilot / ethics-approved switch (formal runs need the ethics box). Results page: metrics with Wilson CIs, CSV/JSON export, delete all. Data stays in the browser. No participant data ships with the app.

## Test it
```
.venv/bin/python -m pytest tests -x -q           # needs ~1 GB free disk
cd viewer && npx tsc --noEmit && npx vitest run
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/live_check.py
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/final_validation.py priority|cvd
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/final_pages.py
.venv/bin/python -m native.verify; .venv/bin/python -m bench.pagp_gpu; .venv/bin/python -m bench.pagp_report export
```
