"""Time-cut capture queue (railway excluded after 40 min/job: only railway deutan0.5 captured; sev 0.3/1.0 skipped; tritan only 0.5/0.7). Resumable."""
import sys, time, pathlib, traceback
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import capture
FAST = ["road", "city_street", "test", "industrial", "hospital"]
J = [(s, "tritan", v, var) for s in FAST for v in (0.5, 0.7) for var in ("standard", "enhanced")]
J += [(s, k, 0.0, "enhanced") for s in FAST for k in ("protan", "deutan", "tritan")]
J += [(s, k, 0.7, "shipped-" + var) for s in ("road", "city_street", "test") for k in ("deutan", "protan") for var in ("standard", "enhanced")]
for s, k, v, var in J:
    t = time.time()
    for a in range(2):
        try: r = capture.run(s, k, v, var); break
        except Exception as e: r = "ERR " + repr(e)[:200]; traceback.print_exc()
    print(f"cut {s} {k}{v} {var} {r} {time.time()-t:.0f}s", flush=True)
