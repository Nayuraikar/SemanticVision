"""Ordered, resumable capture queue for Track B / extended Track A. Writes to eval_v2/data. usage: run_captures_v2.py [stage ...]
G1 A-source (enhanced deutan0.5; A/ids/labels are observer independent) for all 15 generated scenes
G2 Track A conditions (standard+enhanced) on TEST generated scenes, deutan/protan/tritan x 0.5,0.7
G3 same, severities 0.3 and 1.0
G4 standard+enhanced on DEV/VAL generated scenes, deutan/protan x 0.5,0.7
G5 sev 0 sanity (enhanced) on TEST generated scenes"""
import sys, time, pathlib, traceback
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "eval"))
import capture_v2, capture as cap
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
ALL = [f"g{i:02d}" for i in range(1, 16)]; TEST = ["g12", "g13", "g14", "g15"]; DV = [s for s in ALL if s not in TEST]
def jobs(st):
    if st == "G1": return [(s, "deutan", 0.5, "enhanced") for s in ALL]
    if st == "G2": return [(s, k, v, var) for s in TEST for k in ("deutan", "protan", "tritan") for v in (0.5, 0.7) for var in ("standard", "enhanced")]
    if st == "G3": return [(s, k, v, var) for s in TEST for k in ("deutan", "protan", "tritan") for v in (0.3, 1.0) for var in ("standard", "enhanced")]
    if st == "G4": return [(s, k, v, var) for s in DV for k in ("deutan", "protan") for v in (0.5, 0.7) for var in ("standard", "enhanced")]
    if st in ("G6", "G7"):   # originals: sev 0.3/1.0 (G6), missing tritan 0.5/0.7 and sev0.3/1.0 for the slow scenes (G7); skipped when either data root already has all cameras
        sc = ["road", "city_street", "test"] if st == "G6" else ["industrial", "hospital"]; import cells
        return [(s, k, v, var) for s in sc for k in ("deutan", "protan", "tritan") for v in ((0.3, 1.0) if st == "G6" else (0.3, 1.0, 0.5, 0.7)) for var in ("standard", "enhanced") if len(cells.avail(s, k, v, var)) < 6]
    if st == "G5": return [(s, k, 0.0, "enhanced") for s in TEST for k in ("deutan", "protan", "tritan")]
for st in sys.argv[1:] or ["G1", "G2", "G3", "G4", "G5"]:
    for s, k, v, var in jobs(st):
        t = time.time()
        for attempt in range(2):
            try: r = cap.run(s, k, v, var); break
            except Exception as e: r = "ERR " + repr(e)[:200]; traceback.print_exc()
        print(f"{st} {s} {k}{v} {var} {r} {time.time()-t:.0f}s", flush=True)
