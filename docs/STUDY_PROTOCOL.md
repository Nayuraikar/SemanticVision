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

---
# Pilot protocol, ready to run (V3.2 update; participants NOT simulated, no human data exist)
Status: ready for ethics submission. Sections above remain the framework description; this section fixes the pilot's numbers. Every effect size below is a MODEL-OBSERVER effect measured in docs/final_eval_v3/v3_2 and is only a planning input, not evidence of a human effect.
## Design
Within-subject, two conditions (Uncorrected vs Corrected-B1 is NOT in the shipped app: the pilot compares the SHIPPED variants Uncorrected, Standard, Enhanced; B1 is a dev-only variant and is added only as a fourth, clearly labelled condition if the ethics board approves an experimental arm). Balanced Latin square (4 orders). Primary outcome: participant-level accuracy difference (Corrected - Uncorrected) on the question bank; secondary: critical-object accuracy, response time, confidence, number of "cannot tell" answers.
## Sample size (docs/final_eval_v3/v3_2/data/R5_power.csv, code/power_v32.py)
Measured paired d_z of B1 minus Enhanced on held-out separation R_HO = 1.99 (cluster-bootstrap 95% CI 1.70-2.42, g22-g27, 6 scenes, 91 cells); minus Standard 2.09; minus Kuhn08 2.31. Paired t-test, alpha 0.05 two-sided, power 0.80 (statsmodels TTestPower): d = 1.99 -> n = 5; planning with a 50% shrink (d = 0.99) -> n = 11 (13 for 90% power); fixed d = 0.5 -> n = 34; d = 0.3 -> n = 90. Decision: pilot with 14 participants with CVD (11 + about 25% attrition/exclusion) and 10 normal-vision controls. A model-observer d_z of 2 is not expected in humans; the pilot is a feasibility and effect-size-estimation study and is NOT powered for small effects. The secondary preservation outcome (model-observer Kendall difference d_z about 0.3 -> n about 90) is exploratory only.
## Stimuli
The fixed question bank of the app (study/bank.ts) on: road, city_street, and the six generated scenes g22-g27 (synthetic; seeds 20261203+22..27; GLB and labels in docs/final_eval_v3/v3_2/scenes/out), fixed cameras 0/120/240, the observer profile of each participant set by the researcher after an anomaloscope or an equivalent clinical classification is entered by the researcher (not self-report). Two practice questions per scene (not analysed). 24 questions per participant per condition.
## Inclusion and exclusion
Include: age 18-65, normal or corrected-to-normal acuity, colour-vision status established by a recognised clinical test (CVD group) or normal on the same test (controls). Exclude: other eye disease affecting colour perception, photosensitive epilepsy (the app has flashing lamps in some scenes), inability to complete practice with at least 50% correct on non-colour practice questions (attention check), display not calibrated (sRGB, 120 cd/m2 +-20, ambient light logged), participants with fewer than 5 valid answers in a condition (as in the analysis plan above).
## Analysis plan
As above (participant-level paired difference, bootstrap 95% CI, exact sign-flip test, two-sided), CVD categories reported separately and never pooled with controls. Pre-specified: primary comparison Enhanced vs Uncorrected; secondary Standard vs Uncorrected and Enhanced vs Standard (Holm over the three). Missing data reported, strict accuracy beside valid-only accuracy. No interim analysis; stopping only for harm reports.
## Ethics note
Requires institutional ethics approval and informed consent before any participant is run; the app stores data locally only; participants may stop at any time; the study uses no deception; flashing-light screening above; data are anonymous codes. Nothing in this protocol or in the evaluation is clinical validation. The sample size was computed from model-observer effects; if the pilot shows a much smaller human effect, a formal study must be re-powered from the pilot estimate.
