# References map (bib: eval/refs/supplied.bib, saved exactly as given)
Every entry: **verify citation**. Roles are assigned from titles only; none of these papers was read or fetched, and nothing below was checked against IEEE Xplore or Crossref. Entries are cited by key; no details are added beyond the bib. Role vocabulary: baseline / metric motivation / related work / PAGP context / future work.

## Per-key usage
| Key | Role in this project | Note |
|---|---|---|
| supplied01 | baseline (NOT implemented: needs the paper's method text) | Personalized Image Recoloring for CVD Compensation. Not the same as condition A7 (A7 = flat-priority ablation of our own Enhanced). No supplied01 result exists; do not cite one |
| supplied02 | related work | realism research methodologies in immersive VR/AR/MR; context for the Realistic-lighting setting only |
| supplied03 | future work | VR heritage scene (El-FnaVR); possible scene source/application, not used |
| supplied04 | future work | VR gesture interaction; not used |
| supplied05 | future work | 3D modelling from stereo vision; not used |
| supplied06 | related work | VR/haptic clinical simulation evaluation; context for hospital-style scenes, not used |
| supplied07 | PAGP context | FPGA parallel image-processing core; reporting style only |
| supplied08 | PAGP context | GPU particle filter; speedup-reporting style only |
| supplied09 | PAGP context | cross-platform GPU FFT library |
| supplied10 | PAGP context | MIMD on SIMD survey |
| supplied11 | PAGP context | FPGA pipelined particle filter |
| supplied12 | PAGP context | GPU techniques for real-time cloth tearing |
| supplied13 | PAGP context | parallel triangle collision detection (Unity3D) |
| supplied14 | PAGP context | multi-vendor GPU / multi-thread distance transforms; closest in kind to PAGP's CPU/GPU kernel |
| supplied15 | PAGP context | FPGA stereo visual odometry |
| vrsnak2023illumination | metric motivation | illuminant robustness test (eval/addendum.py): illumination estimation in multi-illuminant scenes |
| han2024colorconstancy | metric motivation | illuminant robustness test: colour constancy |
| jeon2024rct | related work | image enhancement (colour transform) |
| matsui2023lowlight | related work | low-light enhancement |
| park2024nirlowlight | related work | NIR low-light enhancement |
| kim2024localcontrast | metric motivation | local-contrast / layered-difference fidelity measure (to be described as "inspired by", not a reimplementation of the paper's loss) |
| trongtirakul2023fractional | related work | low-light enhancement |
| lombardo2024crowd | PAGP context | GPU parallel computing reporting style (speedup/scaling); no cross-paper numeric comparison |
| wu2025illumination | related work | illumination estimation for low-light enhancement; possible illuminant-test context |
| zhang2024ubfnet | related work | low-light enhancement |

## Bib problems found (from the bib text only)
- **Missing authors:** supplied01 to supplied15 (the bib header states the presentation did not supply them).
- **Missing volume and pages:** supplied02 to supplied15 (IEEE Access entries with only year and DOI). supplied01 has volume 24 and pages 1721--1734.
- **Year vs DOI-year differences** (a DOI's year may legitimately differ from the issue year; flag, do not conclude): supplied01 year 2022, DOI 10.1109/TMM.2021.3070108 (2021); supplied12 year 2025, DOI ...2024.3524318 (2024); supplied13 year 2025, DOI ...2024.3525025 (2024).
- No other year/DOI-year differences seen in the remaining entries.
- Not checked: DOI resolution, title/DOI correspondence, volume/page correctness of the ten named-author entries, journal names. All unverified.
- eval/RELATED_WORK_CANDIDATES.md (the earlier reference list, from memory) is separate and also "verify citation".
