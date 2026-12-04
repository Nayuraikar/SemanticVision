# SemanticVision: demo and viva walkthrough

Written 2026-12-03 from the viewer source, docs and result files. The app was not opened and nothing was run for this file. UI strings are copied from the source code, so they match the app unless a build differs.

Tags: **[verified]** read in source or a result file now; **[reported]** stated in a repo document, not re-checked; **[unverified]** not evidenced. "NOT FOUND IN REPO" means the detail is missing. Companion file: `docs/PROJECT_DESCRIPTION.md` (section numbers below refer to it).

## 1. One-minute pitch

People with colour vision deficiency (CVD) can mix up colours that carry meaning in 3D scenes, such as traffic lamps, warning lights and signs. SemanticVision simulates how a scene looks to one chosen observer (a type and a strength), ranks the objects that matter for the task you pick, and recolours confusable ones within safety limits, adding text and shape tags where colour cannot do the job [README.md; PRIORITY.md; reported]. The screen shows four views of the same scene: Original, As I see it, Corrected (as I see it) and Corrected, no simulation [viewer/src/live/engine.ts, verified]. What is measured is simulated colour difference (CIEDE2000) and, separately, how fast the colour-difference kernel runs in parallel: the colour-vision simulation (Machado model) matches an independent library with 0 error on the published severity grid, and the PAGP kernel runs up to 15.6 times faster than the sequential version on the held-out workload [phase3/machado_vitest.json, data.json; verified]. What is honest about the limits: it is not a diagnosis, no person has tested it, many red/green lamp pairs are left to text and shape tags by design, and the speedups are for the kernel only, measured on one laptop [PROJECT_DESCRIPTION.md sections 5, 9, 10, 14].

## 2. Demo script (8-10 minutes)

Start: servers running (section 7). Open `http://localhost:5173`. Say each sentence aloud.

| # | Do | The audience sees | Say |
|---|---|---|---|
| 1 | Open the page. If a saved observer exists, the app jumps straight to the scene library: click the pill "Observer ..." in the top bar to return to the observer step | Welcome screen with title "SemanticVision", the text "This is an accessibility research tool..." and three buttons: "Continue", "Correct your own scene", "PAGP performance study" [screens.tsx, verified] | "This is a research tool, not a diagnosis and not a medical device." |
| 2 | Click "Continue" | "Set up your observer": four cards: "Take the test" (Recommended), "Enter your values", "Preset observer", "Saved profile" | "The observer is the model of colour vision everything else is computed for." |
| 3 | In "Enter your values": choose Type "deutan (green-weak)", set the slider to 0.70, click "Save and continue" | The top bar shows `Observer profile:<id> · deutan 0.70` [ObserverBadge.tsx, verified]; the scene library opens | "Type and severity only. Sensitivity and per-channel values are not used by the viewer." |
| 4 | Optional, 1 minute: go back, click "Run calibration", then "Start" and answer two trials, then "Finish now" | Patches, "Same" / "Different" buttons, "Trial N of at most 50 · uncertainty ..." | "The test picks each next question by expected information gain. On simulated observers its severity estimate runs low: mean error 0.12 to 0.19." [Calibration.tsx verified; summary.json verified] |
| 5 | Scene library: click the card "Road" | A progress bar ("Preparing the scene"), then the Original step | "Road is a built-in stand-in made of boxes. No road model exists yet; the card says 'stand-in scene'." |
| 6 | Original step: drag to orbit, scroll to zoom | One canvas, panel title "Original", the sentence "The scene as it is: its animations play, drag to orbit, scroll to zoom. No overlays and no correction." | "Nothing is changed yet." |
| 7 | Click "Next: What was identified" | Four numbers (identified, uncertain, unknown, animated), coloured legend pills, boxes with tags, a table of labels | "Every object has a class, a role and a source. Road names its own objects, so its source is 'built-in'." |
| 8 | Click a box tag or a table row | Object panel: class box, role menu, certainty, source, movement, lamp state | "You can edit a label. An edit is marked manual." |
| 9 | Click "Next: Activities" | Activity chips: "Cross the road", "Walk along the pavement", "Drive a car", "Free explore"; line "Hidden: Park a vehicle (...)" ; the table "Priority for ..." with columns A T S V F P | "Pick a task. The ranking is recomputed, and it is the ranking the corrector uses." |
| 10 | Click "Drive a car", watch the list change; hover a row | Rows reorder; the row tooltip lists P, A, T, S, V, F with reasons | "A is activity relevance, T time to contact, S recent change, V CVD risk, F the safety floor." |
| 11 | Click "Start the experience" | Four panels side by side; chip "Waiting for the first correction: original colours until then", then "Correcting…" | "The same scene, camera and moment in all four panels." |
| 12 | Hold the "Hold to compare (C)" button or the C key | Chip "holding: uncorrected colours" | "Corrected colours, then back to the original." |
| 13 | Click "Split"; drag "Split position" | Two views with labels "As I see it" and "Corrected" | "As I see it on one side, corrected as I see it on the other." |
| 14 | Read "Key confusable pairs in view" | Headline such as "N of M key pairs separated by colour (robust), ... cue-assisted, ... unresolved, ... already clear"; the "Cue legend" | "Pairs the corrector cannot separate by colour get a tag. Some stay unresolved." |
| 15 | Set "Correct" to "Whole scene", change "Correction strength" to 50% | Counts and tags change | "Scope and strength are separate controls." |
| 16 | Click "Back to menu", then "PAGP performance study" | `PAGP: one colour-difference kernel, five ways to run it`, seven tabs | "One kernel, five ways to run it. Not connected to the live solver." |
| 17 | Pick workload `night_all`, open "Compare backends", then "Correctness" | Timings per backend; the banner under the selectors | "Fastest was the hybrid CPU+GPU split at 15.6 times the sequential kernel on one M1 laptop; the machine was not idle." [data.json, verified] |

**Fast path (3 minutes), Road and city_street only.**

| # | Do | Say |
|---|---|---|
| 1 | Observer: "Enter your values", deutan, 0.70, "Save and continue" | "Deutan, strength 0.70." |
| 2 | Click "Road", then "Next: What was identified", "Next: Activities", pick "Drive a car", "Start the experience" | "Four panels; the ranking drives the correction." |
| 3 | Hold "Hold to compare (C)" for two seconds; point at the pairs headline | "Corrected versus original; the pairs table says which pairs are still unresolved." |
| 4 | Click the stepper step "Scene library" (visible on the experience screens), then click the card "Your scene: city_street" | A report panel "examples/city_street": "168 meshes labelled from labels.json.", "No entry, labelled from the mesh name (65)...", "No entry and no usable name, shown as uncertain (115)..."; button "Open the scene" [examples.ts, Library.tsx, verified; counts city_street/results.json, verified] |
| 5 | Click "Open the scene", then step through to "Experience" | "This scene is authored: labels come from my file, CLIP is not run. It opened in 1.5 s." [city_street/results.json, verified] |

The "Your scene" card only appears when the dev server serves the `examples/` folder (`/examples-glb/index`); a static build shows none [examples.ts `exampleList`, verified].

## 3. Screen-by-screen guide, in app order

### 3.1 Welcome and menu

Route `#/welcome`. Top bar on every screen: breadcrumb (for example "Menu > Scene library"), an observer pill, "Back to menu" (not on Welcome) and "Settings" [TopBar.tsx, verified].

| Control | What it does | Default |
|---|---|---|
| "Continue" | Goes to the observer step | - |
| "Correct your own scene" | Starts the upload flow and goes to the observer step | - |
| "PAGP performance study" | Opens `#/pagp` | - |
| "Settings" (drawer, "Close" button, Esc closes) | Opens the settings drawer | closed |

Settings drawer, exact items [TopBar.tsx, prefs.tsx; verified]:

| Setting | What it does | Default |
|---|---|---|
| "Light theme" | Light colours | off (dark) |
| "Reduce motion" | Less animation; also stops the lamp-assist pulse. The operating system setting also counts | off |
| "Realistic lighting" | Soft shadows, procedural sky and ambient light, subtle surface noise; changes the colours the corrector measures (`PROJECT_DESCRIPTION.md` section 8) | **on** since the 2026-12-03 look pass; earlier validation ran with it off. For measurements, switch it off |
| "Original geometry (no added props)" | Hides the added background props | off |
| "Lamp assist (red/amber/green)" | Small overlay dot on red, amber, green lamps in the corrected panels (luminance split, pulse); unevaluated | on |
| "Lamp assist: ring pattern" | Adds a ring: green solid, amber dashed, red double | off |
| "Performance mode" | Caps pixel ratio and some effects | off |
| "Correct:" radios: "Automatic", "Top priority only", "Top + medium", "Whole scene" | Which tiers the corrector may change. Automatic means "Whole scene" for severity 0.70 or more and at most 600 objects, otherwise "Top + medium" | Automatic |

`?dev=1` (remembered, `?dev=0` clears): adds the routes `#/study`, `#/integration`, `#/eval-labeller`, `#/guided`; Play mode; extra library cards (Airport, Supermarket, three "awaiting model" cards); radios "v2 constrained (default)", "v1 palette corrector", "Server + lamp step (oldest)"; debug hooks [devTools.ts, Live.tsx, Library.tsx; verified]. Do not use them in the demo.

### 3.2 Observer step ("Set up your observer", `#/observer`)

Text: "The observer is the model of colour vision that the scene is simulated and corrected for. This is a research tool, not a diagnosis and not a medical device." Link "About" returns to Welcome [screens.tsx, verified]. A stepper shows six steps: Observer, Scene library, Original, What was identified, Activities, Experience, when the flow was started from "Correct your own scene" [flow.ts, Stepper.tsx; verified].

| Card | Controls | Detail |
|---|---|---|
| "Take the test" (badge "Recommended") | Button "Run calibration" | Opens `#/calibrate` |
| "Enter your values" | Select "Type" (choose…, "protan (red-weak)", "deutan (green-weak)", "tritan (blue-weak)"); slider "Severity" 0 to 1, step 0.05, default 0.50; button "Save and continue" (disabled until a type is chosen, shows "Saving…") | Saved as profile as typed: "no test, so no uncertainty". Note under it: "Type and severity only. The viewer simulates and corrects with these two values; sensitivity and per-channel values are not used." |
| "Preset observer" | One button per preset: "preset <id>" with small text "<kind> <severity> (<split>)" | Strength 0 (typical) to 1 (strongest). Empty state: "no presets available" |
| "Saved profile" | One button per finished profile: "profile <id>" with "<kind> <severity>, N trials" or "entered values" | Empty state: "no saved profiles" |

Top bar label after choosing: `Observer <id> · <kind> <severity>` for example `Observer profile:58da6f5b9bbb · deutan 0.70` (seen in `artifacts/final-validation/page_sim_road.png`); with no observer: "No observer". Click it to change the observer [ObserverBadge.tsx, verified].

Errors and empty states: a red line with the fetch error if `/observers` or `/profiles` fail (for example "GET /observers 500"); if the server lacks the typed-values route: "This server cannot save typed values. Start it with: uvicorn extras.profile_app:app --port 8000"; server rejections read "The server rejected these values: severity: Input should be less than or equal to 1" [screens.tsx, ManualObserver.tsx; verified].

**Calibration screen** ("Colour discrimination calibration"). Intro: optional select "Type, if you have been told one" (no answer, protan, deutan, tritan, not sure); eight colour checkboxes (red, green, brown, orange, pink, purple, yellow, turquoise); advice "Use a normal-brightness screen, avoid glare and keep colour filters (night mode) off."; button "Start". Trials: progress bar, "Trial N of at most 50 · uncertainty x (stops at 0.40, minimum 12 trials)"; "Do the two patches look the same colour?" with "Same" and "Different", or "How different do they look?" with a 5-step slider (identical, barely different, different, clearly different, very different) and "Submit"; "Finish now" (disabled on the first trial). Summary "Your profile": trials, confidence, caveat list, one line "No colour-vision deficiency detected." or "Most likely: ...", type table with ranges and "chance this is the main pattern", sensitivity, discrimination map; button "Use this profile and choose a scene" [Calibration.tsx, calibLib.ts; verified]. Every page says "These are accessibility parameters estimated from your answers. They are not a medical diagnosis." On a server error the red line shows `<path>: <status> <text>`.

### 3.3 Scene library ("Choose a scene", `#/scenes`)

Stepper at the top. Cards [Library.tsx, verified]:

| Card | Detail |
|---|---|
| "Road" | Badge "stand-in scene"; description "A signalised junction with crossings, moving cars and pedestrians."; chips Cross the road, Walk along the pavement, Drive a car, Free explore; note "Hidden: Park a vehicle (this scene lacks parking boundaries or bays)." (seen in the earlier screenshot `pages/welcome_menu.png`, verified) |
| "Industrial plant" | Real GLB; chips Monitor machinery, Operate equipment, Inspect a fault, Emergency response, Free explore |
| "Railway station" | Real GLB; Find a platform, Board a train, Navigate the station, Wait for a train |
| "Hospital" | Real GLB; Find a department, Find equipment, Navigate to exit, Inspect equipment |
| "Your scene" or "Your scene: <folder>" | Only if `examples/<folder>/` exists; text "examples/<folder>/scene.glb, labelled from your labels.json ... CLIP is not run on it." |
| "Upload your own scene" | Opens `#/upload-scene` |

Empty preview text: "The preview appears after the first opening". While opening: status line with one of "Fetching the scene", "Reading the file", "Parsing the model", "Preparing the scene", "Identifying objects (the first time can take a minute; the result is saved)" and a progress bar. Errors: "<title> could not be opened: <reason>"; "the scene file was not served (HTTP <n>); check SV_GLB_DIR"; "scene status: HTTP <n>"; under a card "activities unknown: <reason>". A card with no model is disabled and says "awaiting model" (dev only) [Library.tsx, open.ts; verified].

Opening an examples card shows a report panel (aria-label "example scene report") with the three counts and the button "Open the scene" when anything was named by mesh name or is uncertain; a malformed `labels.json` stops with an exact message such as `examples/<folder>/labels.json is not valid JSON (...)` or `... entry "<mesh>": missing "role" (one of ...)` [examples.ts, verified].

**Upload page** ("Upload a scene", `#/upload-scene`): text "Choose a .glb file. Optionally add a labels.json that names what the objects are, then check the labels." Two drop zones: "Scene (.glb)" (hint "Required. One .glb file; every named mesh becomes an object.") and "labels.json (optional)" (hint "Optional. Names what each mesh is; without it the labels come from the mesh names and the scene analysis."). Each zone shows "No file chosen. Drop it here or click to browse.", then the file name and size, and a status: for the GLB "Loading…" then "N meshes loaded, M skipped"; for labels "Waiting for the .glb: the labels are applied when it has loaded.", "Reading…", "Applied: <what>" or "Not applied: <reason>". Wrong file in a zone: "This is a .json file. Drop it in the labels.json area; this slot takes the .glb scene." or "This is a .glb file. Drop it in the scene area; this slot takes labels.json." or `"<name>" is not a .glb file (<size>). Export the scene as binary glTF (.glb).` A collapsible "How to write labels.json" shows an example. After loading: warnings, the analysis line "Scene analysis finished: unknown X% before analysis, Y% now.", an analysis report, button "Open the scene", a label table, and an optional manifest.json slot. If AI analysis fails: "AI analysis unavailable, using names and cue rules only" [UploadScene.tsx, DropZone.tsx, analysis.ts; verified]. Shipped GLBs take 49 to 103 s through this path [phase5/results.json, verified].

### 3.4 Step "Original" (`#/explore`)

Panel title "Original". Text: "The scene as it is: its animations play, drag to orbit, scroll to zoom. No overlays and no correction." Model warnings are listed with a warning sign. Status chips on the canvas: the scene title (plus " · stand-in scene"), "simulation time N.N s", and when relevant "This model has no floor to walk on: orbit mode is used." or a scale note. A hint line under the canvas shows the controls: "drag to orbit · scroll to zoom · W A S D pan · C compare". Button "Next: What was identified". Errors: "Preparing the simulation…", "Restoring the saved scene…", "The 3D view could not start: <reason>", "Scene failed to render: <reason>", "The WebGL context was lost. Reload the page." [Live.tsx, controls.ts; verified]. Navigation back: the stepper.

### 3.5 Step "What was identified"

Four counts: "identified", "uncertain", "unknown", "animated". Sentence: "Dashed boxes are uncertain (“?”) or unknown. Click a box tag or a table row to see or edit a label and its movement." Legend pills "<class> <count>" filter the table and the boxes (click again to clear). The label table "Labels (N objects)" has columns object, class, role, source, certainty and shows at most 400 rows [Live.tsx, verified].

| Column or badge | Meaning |
|---|---|
| source "authored" | From your `labels.json` |
| source "name" | From the mesh name (word match) |
| source "built-in" | Road stand-in names its own objects |
| source "CLIP" or "LLM" | A suggestion from a vision or language model |
| source "cue" | A role guessed from shape, size or animation (no class) |
| source "manual" | You edited it |
| certainty "identified" | A clear name, a file or you |
| certainty "uncertain" | A rule, a vision model or a weak name match (confidence under 0.35) |
| certainty "unknown" | No class and no role; shown as "unknown", low priority |

[state.ts `certainty`, `sourceName`, verified.] **Edit a label:** click a box tag or row; in the object panel change "class" (type, press Enter or leave the field) or choose a "role" in the menu (the roles include status indicator, wayfinding, interactive, hazard, agent, surface path, structure decor, neutral); the source becomes manual. "Close" dismisses the panel. Edits to a library scene are not saved to disk; for an uploaded scene they are saved in the browser [Live.tsx `edit`, verified]. Suggestions from CLIP appear on the upload page as "AI-suggested" with accept buttons [UploadScene.tsx, LABELLER_V1.md; verified/reported]. A copied label is not checked, so a wrong representative is wrong on its whole cluster [FREEZE.md, reported].

### 3.6 Step "Activities"

Chips list the activities for the scene (section 7.1 of the description). Under the chips: the objective line, an optional note (for example for the hospital "Monitor values and alarm states are SIMULATED. Nothing here is clinical information." [hospital.ts, verified]), "There are no moving objects in this scene." when none move, and "Hidden: <label> (<reason>)." lines.

Priority table, heading `Priority for “<activity>”`: header "object" then A, T, S, V, F, P; each row shows a coloured heat dot, the class, the id, an optional solver tag (hazard, signal, info), five factor numbers and the priority to three decimals; 12 rows. Below: "Coarse tags sent to the solver (from the rows above):" [Live.tsx, priority.ts; verified].

| Column | Meaning |
|---|---|
| A | Activity relevance: 1.00 primary, 0.60 secondary, 0.05 other; Free explore 0.50 for any object with a role |
| T | Time to contact: 0.5 to 1.0, higher if approaching soon |
| S | Recent state change: higher right after a lamp changes |
| V | CVD risk: share of normally distinct pairs the observer would confuse |
| F | Safety floor: 0.8 critical lamp, 0.6 warning lamp, red-lit hazard or fast approaching mover, otherwise 0 |
| P | Priority: the larger of F and A x (0.5+0.5T) x (0.75+0.25S) x (0.75+0.25V) |

[PRIORITY.md, verified read.] **What re-ranks when the activity changes:** A only (it is the one activity-dependent term); T, S, V, F change with the scene state. Floors keep safety lamps at the top whatever the activity (section 7.3 of the description). **Hover:** hovering a row (tooltip) or a box on the canvas shows `P <value> (safety floor)`, then A, T, S, V, F with a reason each, for example "approaching, 2.1 s to contact" or "none seen: neutral" [priority.ts `tipLines`, verified]. Button "Start the experience".

### 3.7 Step "Experience"

Four panels in one canvas, named "Original", "As I see it", "Corrected (as I see it)", "Corrected, no simulation" [engine.ts, verified]. Panel 4 shows the corrected colours plainly, without the colour-vision model. Cue tags and the cue legend belong to the corrected panel only.

| Control | What it does | Default / range |
|---|---|---|
| "Four panels" / "Split" | Four panels side by side, or a divider between "As I see it" and "Corrected" | Four panels |
| "Hold to compare (C)" (button or key C) | Shows uncorrected colours while held | released |
| "boxes" checkbox | Shows or hides object boxes | on |
| "Split position" slider | Moves the divider; enabled only in Split | 50, 0-100 |
| "Correction strength N%" slider | Scales the correction (how strength enters the colours was not traced; pixel checks of it were inconclusive [REPORT.md, reported]) | 100%, 0-100, step 5 |
| "Correct" radios: "Top priority only", "Top + medium", "Whole scene"; legend "Correct (automatic)" until you choose; button "Automatic" | Scope of the correction | automatic |
| "Capture mouse for mouse look (Esc frees it)" (walk mode) | Pointer lock | - |
| "Vehicle" menu "Drive" and "In-cabin view" (drive mode) | Choose vehicle ("generic vehicle (added by the viewer)" or the scene's own) | generic |
| Keys | Walk: "W A S D move · mouse or drag to look · Shift run · E interact · C compare"; Drive: "W / ↑ accelerate · S / ↓ brake, reverse · A D steer · Space handbrake · C compare"; Orbit: "drag to orbit · scroll to zoom · W A S D pan · C compare". E interacts: "E: <object>" prompt, then a result card with "Close" | per activity |

[Live.tsx, controls.ts; verified.] Status chips: scene title, "Walk mode" (or Drive or Orbit), "simulation time N.N s", "holding: uncorrected colours", "Waiting for the first correction: original colours until then" then "Correcting…" (with a spinner), and for severity 0 "No correction needed (severity 0: normal colour vision)". Under the controls: "Observer: deutan 0.70 (<subtype>) · source: manual · estimated, not a diagnosis"; a line "<scope> · last solve N.N s · N objects recoloured now ..."; a note when objects are textured: "N recoloured objects are textured: each is only tinted as a whole. Different colours inside one texture are NOT corrected separately (that needs a shader change)." Errors: "Observer model unavailable (is the correction server running?)." and a red alert with the correction error.

**Correction report panel ("Key confusable pairs in view").** Headline: "N of M key pairs separated by colour (robust), K by colour but not cross-checked, ... cue-assisted, ... unresolved, ... already clear" [paletteCorrectorV2.ts `headlineV2`, verified]. Then "Measured on the rendered Corrected picture (N objects readable). N pairs differ by more than 3 between palette and rendered level." plus "Proxy discriminability a → b (NOT a measure of human performance)." A table with columns pair, before, after / target and an outcome word: PASS, cue, unresolved, model-dependent, already clear. Lines: "Clear object pairs made worse: N at palette level, M as rendered"; rollbacks ("N corrections rolled back after a rendered pair fell below its floor (retried a, recovered b)"); "Lamp pairs (x of y pass by colour)"; a collapsible "All N key pairs in view"; "Materials of recoloured objects: ..." ; "N cue tags had no free place outside their object and are not drawn."; the **Cue legend**: lamps: ✓ go/normal · ▲ caution/warning · ! stop/critical · – off; others: ○ status, interactive · □ wayfinding, path · ▲ hazard, moving · – other; and the closing note "Tags appear only in the corrected panel. Differences are simulated with your observer type and severity (Machado; at severity 1.0 cross-checked with a second model) on the rendered pixels before the display simulation. Simulated numbers, not a test with people." Empty states: "Waiting for the first correction." and "No key pair in view needs correction for your observer model." and, at severity 0, "No correction needed: severity 0 is normal colour vision, so the picture is shown unchanged, with no pairs and no cue tags." [Live.tsx, verified]. Notes on hidden cues: tags are never drawn for decor, paths and neutral objects (v2.1 rule), so a pair with such an object cannot be cue-assisted [CORRECTION_V2_1.md, verified read].

### 3.8 PAGP pages

**`#/pagp` dashboard.** Header "PAGP: one colour-difference kernel, five ways to run it" with "Standalone benchmark module · measured results only · not connected to the live colour-correction solver". Selectors: "Benchmark session", "Workload", "Backend", "Setting", checkbox "fastest measured settings (after the fact)". Banner: "PROVISIONAL timings — Low Power Mode was on." for the 2026-12-02 session, otherwise "Measurement conditions"; "more" opens compiler, load, thermal and source folder. Tabs: Overview, Compare backends, Performance charts, Workloads, GPU & hybrid, Correctness, Architecture [Dashboard.tsx, Selection.tsx; verified]. Empty state: "No benchmark data to show" with the two commands to run, because `viewer/public/pagp/data.json` is git-ignored [Dashboard.tsx, verified]. Numbers: `PROJECT_DESCRIPTION.md` section 9.4. Reading it: median milliseconds are measured; "x vs sequential" is derived; differences under about 1.3 times are inside run-to-run variation [data.json repeats, verified].

**`#/sim/<id>` live PAGP panel** (reachable by URL only; valid ids `toy`, `traffic`, `dashboard`; `#/sim/road` shows "unknown scene road" [registry.ts, page_sim_road.png; verified]). Top-right buttons "Lamp close-up", "Inspector", "Diagnostics", "PAGP", "?"; keys I, D, P and ?. The "PAGP performance" drawer has: "Now in the viewer" (live), "Frame workload" (calculated), "PAGP execution" (measured) with a "Backends" checklist and the button "Run on current frame" (tooltip "Pauses the simulation while it runs"; "Run in progress…"), "Latest run (past, not live)", "Earlier results (N)", a "Wider panel" toggle, and the recorded benchmarks. Messages: "PAGP service unavailable: <reason>. Start it from the repository root:" with `.venv/bin/python -m bench.pagp_live`; "Native kernel not built: <error>"; "No PAGP run yet."; a frame shown "STALE" after 1 s without a newer frame; the run holds corrections ("Paused by PAGP") [LivePanel.tsx, PAGP_DEMO.md; verified/reported]. A run measures a copy of one frame; times include 3D rendering contention and are spot checks [HANDOFF.md, reported].

### 3.9 Human study entry

Hidden unless `?dev=1` was used: routes `#/study` and `#/study/results` do not appear in the menu and the router redirects them [devTools.ts `DEV_ROUTES`, Root.tsx; verified]. Study screen strings were not read: NOT FOUND in this pass. Say: "A framework exists; no participant has used it" [STUDY_PROTOCOL.md; TEST_RESULTS.md; reported].

## 4. Glossary for the audience

| Term | Plain language |
|---|---|
| CVD | Colour vision deficiency: some colours look alike that most people tell apart |
| protan / deutan / tritan | Weak red, weak green, weak blue sensitivity |
| severity | How strong the deficiency is in the model: 0 typical, 1 strongest |
| simulation | A picture of how a scene looks to the observer (the model of colour vision) |
| correction | Changing object colours so confusable pairs look different to that observer |
| cue | A text label or shape that helps when colour cannot |
| priority | How much an object matters for the chosen task; ranks what the corrector protects |
| floor | A minimum priority for safety lamps, so warnings are never ranked low |
| unresolved | A pair that neither a colour change nor a cue could separate |
| robust | Separated by colour and confirmed by a second simulation model (severity 1.0 only) |
| PAGP | The parallel-computing part: one colour-difference calculation made faster |

## 5. What to say when asked (viva Q and A)

| # | Question | Short honest answer | Evidence |
|---|---|---|---|
| 1 | Is this a diagnosis? | No. It says so on the first screen and the test page. The test estimates two parameters from answers. | screens.tsx, Calibration.tsx [verified] |
| 2 | How accurate is the test? | Only checked on simulated observers: severity error 0.12 to 0.19 (it reads low), type wrong in 7% at severity 0.5 or more (clean) and 19% (noisy), and normal vision never reads as exactly zero. The simulated observers share the model family of the estimator, so this is consistency, not accuracy on people. | phase1/summary.json [verified]; REPORT.md [reported] |
| 3 | Does the correction help real people? | Unknown. No participant has been tested. All numbers are simulated colour differences. | STUDY_PROTOCOL.md [verified read] |
| 4 | Why do some red/green pairs stay unresolved? | Safety colours may move at most 15 degrees of hue, so a red lamp cannot become a different colour; those pairs get a tag. Off or off-screen lamps are never part of a pair. Counts per scene at severity 1.0: Road 5-10 unresolved, Industrial 6-10, Railway 9-13, Hospital 2-11, depending on the run. | base.json [verified]; REPORT.md Lamp trace [reported] |
| 5 | Why four panels? | Panel 2 shows how the observer sees the original; panel 3 how they see the corrected scene; panel 4 shows the corrected colours without the model, which is what a real screen would show to a real CVD viewer. | engine.ts [verified] |
| 6 | How do you know the simulation is right? | The matrices and the shader match the colour-science library with 0 error on the published 0.1 severity grid; between grid points the two interpolate differently (0.0085-0.022 difference). That checks the code against a published model, not the model against people. | machado_vitest.json, glsl_vs_machado.json [verified]; REPORT.md [reported] |
| 7 | What is the priority formula and is it validated? | P = max(F, A x (0.5+0.5T) x (0.75+0.25S) x (0.75+0.25V)). The weights are hand-set and frozen. The UI matches the formula in 28 of 28 runs and 0 of 10,676 samples disagreed; that is a consistency check, not a user test. | PRIORITY.md [verified read]; TEST_RESULTS.md [reported] |
| 8 | How are objects labelled? | Authored labels first, then mesh names, then shape and animation rules; CLIP only suggests. CLIP got 0 of 279 classes on unseen scenes, so it is not trusted. | LABELLER_V1.md [verified read]; PROGRESS.md [reported] |
| 9 | Which AI models are in the app and are they live? | CLIP (browser, suggestions only, live in analysis); an optional local Ollama model, off by default; SceneAct is an offline snapshot and does not drive the app; the learned solver and importance model sit behind the server's `/correct`, not the default path. | PROJECT_DESCRIPTION.md section 6.5 [verified/reported] |
| 10 | Why PAGP and what is the result? | The colour-difference calculation is repeated for every candidate palette, observer and pair; it parallelises. On one M1 laptop the hybrid CPU+GPU split ran 15.6 times faster than sequential on the largest held-out workload (580 to 37 ms). The machine was busy (load 13 at the end), so quote it with its conditions. | data.json, env.json [verified] |
| 11 | Does PAGP speed up the app? | No. The solver does not call the kernel. A copy of a live frame can be measured through a separate service. | Story.tsx [verified]; PAGP_DEMO.md [reported] |
| 12 | Why is the CPU-only result about 5x and not 8x? | The M1 has 8 cores (4 fast, 4 efficiency) and the benchmark uses up to 10 threads. In the CPU session 8 static threads (5.01x) were about equal to 10 guided (5.13x) on `night_all`. Why scaling flattens was not investigated. | data.json [verified] |
| 13 | What is frozen and why? | Core code (hash-tested), the priority formula, the cue rules and the colour correction. So later results cannot be tuned to the test scenes; changing a frozen file ends the freeze. | FREEZE.md, test_core_hash.py [reported] |
| 14 | Is realistic lighting neutral? | No. It changes the measured colours, so counts of pairs change (24 of 24 paused runs differ). State the setting with any result. Default is on since the look pass; earlier validation ran with it off, and those results are not guaranteed with it on. For measurements, switch Realistic lighting off. | REPORT.md [reported]; prefs.tsx [verified] |
| 15 | What happens at severity 0? | The app shows "No correction needed (severity 0: normal colour vision)" and draws no tags. | Live.tsx [verified] |
| 16 | Any tip for measuring? | For measurements, switch Realistic lighting off. | REPORT.md [reported]; prefs.tsx [verified] |

## 6. Known issues the audience may notice

| What they see | One-line honest explanation |
|---|---|
| Tags cut short or hidden, or clustered in the corrected panel | Tags avoid objects and each other, shorten text when space runs out and are hidden (and counted) if no place exists; four panels make each one narrower [tagLayout.ts verified; PROGRESS.md reported] |
| First open of Industrial, Railway or Hospital takes a minute or more | The first time, objects are identified (49 to 103 s measured through the upload path); the result is saved for next time [phase5/results.json verified; Library.tsx text verified] |
| "Correcting…" stays on for seconds | The correction solves in a worker and re-solves after state changes, in capped steps; hospital frames cost about 91 ms of CPU before the speed-up [PROGRESS_F.md reported] |
| Hospital looks slow | About 9 fps in headless tests; the cost is the correction, not drawing; about 37 fps after speed-ups (paused simulation) [phase6_fps.json verified; PROGRESS_F.md reported] |
| Red and green lamps look nearly the same after correction | The hue lock keeps safety lamps within 15 degrees; they rely on tags and the lamp-assist dot (unevaluated) [REPORT.md reported] |
| The most important lamp is not tagged | It may be off screen or off; the corrector only judges objects measured on screen [REPORT.md reported] |
| Different pair counts on a second try | Pair sets depend on camera view and moving objects; with the world paused, repeats match in 18 of 24 cases [REPORT.md reported] |
| Colours change when "Realistic lighting" is toggled | It adds shadows and sky light, which change what is measured; not colour-neutral [REPORT.md reported] |
| Road looks like boxes | Road is a built-in stand-in; no road model exists [CGVR.md reported] |
| `#/sim/road` is empty | The old simulation screen only knows toy, traffic and dashboard [registry.ts verified] |
| No benchmark data on the PAGP page | `data.json` is git-ignored; export it first [Dashboard.tsx verified] |

## 7. Pre-demo checklist

| Check | Detail |
|---|---|
| Clean restart | Stop anything on 8000, 5173, 8010 (`lsof -nP -iTCP:8000 -sTCP:LISTEN`); `scripts/start.sh` refuses to start if :8000 is taken. A plain `core.server` on :8000 cannot save typed observers [start.sh, README.md; verified/reported] |
| Servers | `scripts/start.sh`, or `uvicorn extras.profile_app:app --port 8000` and `cd viewer && npm run dev`; PAGP live only if needed: `.venv/bin/python -m bench.pagp_live` (:8010) |
| Browser state | A saved observer makes a fresh page load skip to the scene library; clear site data or use the observer pill to show the observer step. Use one browser profile all session: the saved object identification and previews live in that browser [Root.tsx verified; Library.tsx text verified] |
| Power | Plug in AC power and turn Low Power Mode off; frame rates and any live PAGP run depend on it [HANDOFF.md reported] |
| Warm up scenes | Open Industrial, Railway and Hospital once before the demo (first open 49-103 s); start the demo with Road (instant) and city_street (1.5 s) |
| Settings | Default is on; for measurements switch "Realistic lighting" off; leave "Lamp assist" on |
| PAGP page | Confirm `viewer/public/pagp/data.json` exists (it was written 2026-12-03 00:29:05) [data.json verified]; otherwise the page shows "No benchmark data to show" |
| Observer | Use typed deutan 0.70 or protan 1.00 (the values used in the screenshots and checks) |
| Avoid | `?dev=1` tools; `#/sim/road`; uploading the supermarket GLB (timed out at 180 s); a live PAGP run during a scene demo (it pauses the simulation); severity 0 as a "correction" example; reading CLIP as accurate; claiming user benefit; resizing the window while "Correcting…" is shown |
| Have ready | Numbers with sources: Machado error 0; Sharma 33 of 34, max error 4.95e-5; PAGP 15.6x (rerun, load 13); calibration error 0.12-0.19 on simulated observers; no human data |
