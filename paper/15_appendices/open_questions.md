# Appendix F: open questions for the authors
Copied from `docs/final_eval_v4/FINAL_MASTER.md` section 16, plus items found in this build. Former questions on PAGP run choice, rendered B1 R_all, B3 naming and the PAGP threshold were resolved (Appendix D items 1, 2, 15, 17); the Brettel question remains (item 16).
1. Who authored which component (code, specs, evaluation)? No named attribution found.
2. Which of the two timestamps in final_eval_v3/logs/prereg_frozen_at.txt belongs to PREREG_V3 and which to V3_1? V4's timestamp has no time zone.
3. Which licence applies to the repo itself (no LICENSE file found)? What does LicenseRef-3DRT-Testing allow for VirtualCity renders; Sponza's licence?
4. v1 Track A headline numbers: not in the files I was asked to read; where should the paper take them from, and do you want v1/v2/B1 tuning rescored on correct masks?
5. Still missing after lookup: a CI on R_HO itself (v3_2, B1/B3/B6; only R_cc and R_HO-minus-random CIs exist), and aggregate rescored naturalness for v3_2/v3_3 (per-cell rows only).
8. v3 H1-H5 were registered on R_all (includes M1 which B1 optimises); do you want them reported at all given V2 failure on R_all?
9. Is the V4 s01 Kendall shortfall (B1 0.198 vs 0.439 in v3_2) a scene property or a generator property? Not determinable from the files.
10. Should V4 be completed (s02-s05) before submission? Power needs about 32 scenes for B1 arms (V4R §1).
11. v3_2 and v3 `data/captures` are both 424M: identical content or coincidence? Not checked.
12. Authors: not recorded anywhere; this folder says "Authors: to be completed". Equal authorship was requested.
16. Rescored versions of the v3_2 and v3_3 result plots are not in the repository; should they be produced (needs re-plotting from the rescored CSVs)?
