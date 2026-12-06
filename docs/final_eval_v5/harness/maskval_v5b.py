"""D34 variant of maskval for LIT scenes: check (b) (rendered colour vs UNLIT authored colour) is DROPPED, everything else (a, c, d, e) and every parameter of maskval.P is unchanged.
Reason: (b) assumes the render shows the authored albedo; V5 scenes carry KHR lights and gradient textures, so (b) fails on correct masks. A lit reference pass is not feasible (no lighting model in the CPU harness). Decided before any V5 scoring and before seeing which captures pass."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import maskval as mv
P, CAM = mv.P, mv.CAM
DROPPED = "b"
def _drop(r):
    r = dict(r); r["checks"] = {k: v for k, v in r["checks"].items() if k != DROPPED}; r["reasons"] = [x for x in r["reasons"] if not x.startswith(DROPPED + ":")]
    r["pass"] = all(c["passed"] for c in r["checks"].values()) and bool(r["checks"]); r["variant"] = "v5b_no_check_b"; return r
def validate_capture(d, glb, flip_ids=False, cam=None, p=P):
    return _drop(mv.validate_capture(d, glb, flip_ids, cam, p))
require_valid = mv.require_valid
