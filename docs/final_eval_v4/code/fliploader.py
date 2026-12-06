"""D27 V4-side loader fix. The offline harness (eval/pwlib.read_levels) flips A/D bottom-up->top-down but leaves ids bottom-up; every consumer pairs ids with A unflipped (see diagnostics/).
install() replaces numpy inside eval/objects.py (Cell loader) by a proxy whose load() flips any ids.npy vertically. No frozen file is edited. Call BEFORE cells.load / any Cell. Idempotent."""
import sys, pathlib, numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[3]
class _NP:
    def __getattr__(s, k): return getattr(np, k)
    def load(s, f, *a, **k):
        x = np.load(f, *a, **k)
        return x[::-1].copy() if str(f).endswith("ids.npy") else x
def install():
    for p in (ROOT / "eval", ROOT / "eval_v2"):
        if str(p) not in sys.path: sys.path.insert(0, str(p))
    import objects
    if not isinstance(objects.np, _NP): objects.np = _NP()
    return objects
