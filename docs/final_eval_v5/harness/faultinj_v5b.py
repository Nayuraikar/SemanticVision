"""Fault-injection evaluation of the D34 variant (maskval_v5b) on held-out v3_3 scenes g31-g33; same seed/protocol as results/fault_injection.json (faultinj.run), only the validator differs."""
import sys, pathlib, json
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import faultinj as fi, maskval_v5b as v
fi.mv = v
if __name__ == "__main__":
    out = pathlib.Path(__file__).resolve().parents[1] / "results/fault_injection_v5b.json"; rep = fi.run(pathlib.Path(sys.argv[1]), 100, out_json=str(out))
    print("clean", rep["n_clean"], "false alarms", rep["false_alarms"], f"FAR={rep['false_alarm_rate']:.3f}")
    for k, x in rep["per_fault"].items(): print(f"{k:18s} {x['detected']}/{x['n']}  DR={x['detection_rate']:.3f}")
