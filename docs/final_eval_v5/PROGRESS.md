## V5 quick3 (docs/final_eval_v5/quick3, plan sha a6668c3a...) STOPPED at reproduction gate
- Done: QUICK3_PLAN frozen, quick3.py (per-object colour collector, frozen methods unchanged, D27 loader), g28 collected (sev 1.0), repro.py gate.
- Gate: 682/708 values reproduce stored rows; all 26 failures are B3 (non-reproducible even self-vs-self; likely cma seed=0 time-based).
- API: quick3.py --scenes g28,.. --workers N (writes data/*.pkl); repro.py SCENE.
- Gaps: FCR/CVC/selectivity NOT computed; hue rotation has no frozen implementation; awaiting user choice on B3 handling (amended plan + new SHA needed).
