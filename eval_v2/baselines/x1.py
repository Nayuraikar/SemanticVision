"""X1: approximation of Huang et al.-style information-preserving colour transformation for protanopia/deuteranopia (IEEE Signal Processing Letters 2007; verify citation): global hue rotation
in the a-b plane (Oklab) chosen to maximise the summed simulated pairwise distance of the palette. Simulator: Vienot (M2-type) at the observer's severity. Palette level, all objects."""
import numpy as np
from baselines.common import *
def run(view, obs, p):
    v = objs(view); A = view.medA[v]; ok = oklab(A); iu = np.triu_indices(len(v), 1); sim = sim_by("M2", obs.kind, obs.sev); best = (-1, 0)
    for th in range(0, 360, 10):
        r = np.radians(th); c, s = np.cos(r), np.sin(r); o = ok.copy(); o[:, 1] = c * ok[:, 1] - s * ok[:, 2]; o[:, 2] = s * ok[:, 1] + c * ok[:, 2]
        q = sim(lin_from_ok(o)); sc = float(np.minimum(de00(q[iu[0]], q[iu[1]]), 40).sum())
        if sc > best[0]: best = (sc, th)
    r = np.radians(best[1]); o = ok.copy(); o[:, 1] = np.cos(r) * ok[:, 1] - np.sin(r) * ok[:, 2]; o[:, 2] = np.sin(r) * ok[:, 1] + np.cos(r) * ok[:, 2]
    D = view.medA.copy(); D[v] = lin_from_ok(o); return D
