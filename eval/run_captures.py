"""Ordered capture queue (time-box order). Resumable: finished cells are skipped. usage: run_captures.py [stage ...]"""
import sys, time, pathlib, traceback
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import capture
S1 = ["road", "city_street", "test"]; S2 = ["industrial", "hospital", "railway"]
def jobs(stage):
    if stage == 1: return [(s, k, v, var) for s in S1 for k in ("deutan", "protan") for v in (0.5, 0.7) for var in ("standard", "enhanced")]
    if stage == 2: return [(s, k, v, var) for s in S2 for k in ("deutan", "protan") for v in (0.5, 0.7) for var in ("standard", "enhanced")]
    if stage == 3: return [(s, k, v, var) for s in S1 + S2 for k in ("deutan", "protan") for v in (0.3, 1.0) for var in ("standard", "enhanced")]
    if stage == 4: return [(s, "tritan", v, var) for s in S1 + S2 for v in (0.3, 0.5, 0.7, 1.0) for var in ("standard", "enhanced")]
    if stage == 5: return [(s, k, 0.0, "enhanced") for s in S1 + S2 for k in ("protan", "deutan", "tritan")]
    if stage == 6: return [(s, k, 0.7, "shipped-" + var) for s in ("road", "city_street", "test") for k in ("deutan", "protan") for var in ("standard", "enhanced")]
for st in [int(a) for a in sys.argv[1:]] or [1, 2, 3, 4, 5, 6]:
    for s, k, v, var in jobs(st):
        t = time.time()
        for attempt in range(2):
            try: r = capture.run(s, k, v, var); break
            except Exception as e: r = "ERR " + repr(e)[:200]; traceback.print_exc()
        print(f"stage{st} {s} {k}{v} {var} {r} {time.time()-t:.0f}s", flush=True)
