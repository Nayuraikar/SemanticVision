# Human evaluation protocol (draft for ethics review)

Status: software framework only. No participant has been run. The 90% accuracy figure is a research target, not a result. The formal study may be run only after institutional ethics review and a consent process. Nothing here is clinical validation.

## Conditions
- **Uncorrected**: authored scene colours, drawn natively (no simulation).
- **Corrected**: the existing correction pipeline (v2 path, activity "Free explore", whole/medium by the app default) with its material changes and non-colour cue tags, drawn natively.
- Participants with CVD never see a simulated view (it would double-simulate); the code refuses it.
- Normal-colour-vision controls: same two conditions, plus an optional simulated-CVD pair (`sim_uncorrected`, `sim_corrected`, the existing observer shader). Simulated results are a separate analysis slice and are never pooled with real-CVD or natural-viewing results.
- The correction profile (kind, severity) is set by the researcher and recorded; self-reported category is not verified.

## Participants and groups
Groups: CVD, Normal colour vision. Optional self-reported category: protan / deutan / tritan / unknown. Collected: an anonymous code, group, category, answers, confidence, response time, condition order. Not collected: names, emails, medical records, free text. Participation is voluntary; the participant can stop at any time and delete their own responses.

## Trial structure
Consent -> details -> practice (not analysed; correct answers shown only after the practice block) -> main blocks -> completion (no answers shown). One block per scene x condition (each scene loads once). Each question: a fixed camera, the world paused, 2-5 neutral numbered markers; answer by clicking a marker/object or the list; then confidence 1-5. 60 s limit; "I can't tell" is recorded as missing, never as wrong or right.

## Question bank
Derived at run time from each scene's registry (`study/bank.ts`): target and options are real object ids, visible and unoccluded from the fixed view; options differ in label/role/lamp state so exactly one answers the prompt. Categories: signal colour, active signal, active vehicle indicator, danger object, attention object (vulnerable agents), instruction/control, distinguish pair. Difficulty = closest distractor's CIEDE2000 distance under protan/deutan 1.0 (a prior, never tuned). One question per target object across the bank. A scene that cannot supply enough questions is reported as a shortage; none are invented. Questions are re-validated against the live registry before each trial; failures are recorded as invalid with the reason.

## Randomisation
Seeded per participant. Condition order: balanced Latin square, row = number of earlier participants in the same group (pilot/formal counted apart). Question sets per scene: stratified (category, difficulty, criticality) round-robin into equivalent sets, rotated across participants so every question appears in every condition. No question and no target object repeats for a participant; practice questions are excluded from the main pool.

## Metrics
Accuracy = correct / valid responses x 100, with valid and missing counts for every figure; Wilson 95% CI; strict accuracy (skips counted wrong) beside it. By condition, scene, CVD category, task category, difficulty; critical-object accuracy; error rate; response time (mean/median); confidence; confusion pairs (error truth -> chosen); corrected-trial stimulus check (changed objects / cues present, not-ready count).

## Statistical analysis plan
Primary: participant-level paired difference in accuracy, Corrected - Uncorrected, within each group and CVD category separately. Participants need >= 5 valid responses in each condition. Inference (bootstrap 95% CI, exact sign-flip permutation test, two-sided) only with >= 10 paired participants; below that only the descriptive difference is shown, no p-value. No multiplicity adjustment is applied; report subgroup results as exploratory. Exclusions only by the recorded reasons (`corrected stimulus not ready`, `answered after the time limit`, failed registry validation).

## Limitations
Synthetic scenes, not real-world viewing; severity and category are researcher/self-set, not diagnosed; one activity profile for all questions; numbered markers add a visual element in both conditions; display colour calibration is uncontrolled; learning effects are only balanced, not removed; questions derive from the same labels the system uses (label errors affect both); single-device local storage. Scenes other than road need their GLBs served (SV_GLB_DIR); until loaded their question counts are unknown.

## Ethics and data
Data stays in the browser (localStorage). Export (CSV/JSON) is manual; delete-all is on the results page. Pilot runs are labelled PILOT everywhere. A formal run requires the researcher to confirm ethics approval in the setup screen.
