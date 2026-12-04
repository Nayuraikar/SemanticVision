"""Phase 4: same scene state and camera in all four panels (edge-map correlation vs a 12 px shifted control), per scene. Needs servers."""
import sys, json, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import numpy as np
from f_pw import *
from f_phase2 import to_experience, settle
from playwright.sync_api import sync_playwright
def edges(a): g = a.mean(2); gy, gx = np.gradient(g); return np.hypot(gx, gy)
corr = lambda a, b: float(np.corrcoef(a.ravel(), b.ravel())[0, 1])
res = {}
with sync_playwright() as pw:
    ctx, page = launch(pw, "p4"); page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
    set_observer_ui(page, "deutan", 0.7)
    for sc in SCENES:
        open_scene(page, sc); to_experience(page); settle(page, .7)
        A, B, C, D = [edges(x) for x in pane_crops(page)]
        res[sc] = dict(A_B=corr(A, B), A_C=corr(A, C), A_D=corr(A, D), control_shift12=corr(A, np.roll(C, 12, axis=1)), panes=len(live(page)["panes"]))
        print(sc, res[sc], flush=True)
    ctx.close()
json.dump(res, open(OUT / "phase4" / "alignment.json", "w"), indent=1)
