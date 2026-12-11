# PAGP M5 benchmark evidence snapshot

These files are byte-for-byte copies of the completed benchmark run at `bench/results/pagp_gpu/20261209-135810/`. That original directory is git-ignored, so this small evidence snapshot keeps the exact raw samples, summary, machine/environment state, selected policy, and textual report available with the research documentation.

The run script reported a correctness gate pass for 99 tuning workload/configuration pairs and 108 held-out pairs. It completed three measurement rounds for each phase. The run was on an Apple M5 MacBook Air, on battery with Low Power Mode off; the exact environment and per-call data are in the accompanying files. These results are specific to that machine and run and are not merged with the separate M1 v3 session.

No result values were edited when copying these files. Units and speedups displayed in `docs/PAGP.md` are identified there as conversions or values taken from the summary.
