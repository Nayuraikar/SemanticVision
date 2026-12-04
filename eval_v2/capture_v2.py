"""Track B capture wrapper: reuses eval/capture.py (read-only import), writes to eval_v2/data, knows the generated scenes (examples/gen_gNN symlinks -> eval_v2/scenes/out).
usage: capture_v2.py scene kind sev variant [cams]"""
import sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval"))
import capture as cap
cap.DATA = ROOT / "eval_v2" / "data"
for i in range(1, 16): cap.EXAMPLE[f"g{i:02d}"] = f"g{i:02d}"
if __name__ == "__main__":
    scene, kind, sev, variant = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4]
    cams = [int(x) for x in sys.argv[5].split(",")] if len(sys.argv) > 5 else cap.CAMS
    print(scene, kind, sev, variant, cap.run(scene, kind, sev, variant, cams), flush=True)
