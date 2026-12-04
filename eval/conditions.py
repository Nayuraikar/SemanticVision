"""Offline conditions C1, C4, C5, C6 and helpers. All seeded. C4 = Daltonize-style error redistribution (Fidaner, Lin, Ozguven 2005 'Analysis of
Color Blindness'; dichromat simulation of Vienot, Brettel & Mollon 1999; constants from memory, verify citation). NOT faithful: applied in linear RGB, severity by
linear blend with the full dichromat simulation, tritan shift matrix ad hoc (the original covers protan/deutan only). Uses its own Vienot-LMS simulator,
distinct from M1 (Machado) and M2 (Brettel in Stockman-Sharpe space)."""
import numpy as np, time
from colours import *
from observers import Obs
V99_RGB2LMS = np.array([[17.8824, 43.5161, 4.11935], [3.45565, 27.1554, 3.86714], [0.0299566, 0.184309, 1.46709]])
V99 = {"protan": np.array([[0, 2.02344, -2.52581], [0, 1, 0], [0, 0, 1]]), "deutan": np.array([[1, 0, 0], [0.494207, 0, 1.24827], [0, 0, 1]]), "tritan": np.array([[1, 0, 0], [0, 1, 0], [-0.395913, 0.801109, 0]])}
SHIFT = {"protan": np.array([[0, 0, 0], [0.7, 1, 0], [0.7, 0, 1]]), "deutan": np.array([[0, 0, 0], [0.7, 1, 0], [0.7, 0, 1]]), "tritan": np.array([[1, 0, 0.7], [0, 1, 0.7], [0, 0, 0]])}
def v99_sim(lin_rgb, kind):
    M = np.linalg.inv(V99_RGB2LMS) @ V99[kind] @ V99_RGB2LMS; return lin_rgb @ M.T
def daltonise(img_lin, kind, sev):
    sim = (1 - sev) * img_lin + sev * v99_sim(img_lin, kind); err = img_lin - sim
    return np.clip(img_lin + err @ SHIFT[kind].T, 0, 1)

def c5_optimise(cell, pairs, iters=3000, seed=0, cap=50.0):
    """upper bound: per-object recolouring maximising sum of min(simulated dE00, cap) over near pairs under M1 (the corrector's own simulator); no meaning/hue/naturalness limit"""
    rng = np.random.default_rng(seed); obs = Obs("M1", cell.kind, cell.sev); v = list(cell.vis)
    col = cell.medA.copy(); sim = obs(col); pi = [(i, j) for i, j, _ in pairs]
    adj = {k: [] for k in v}
    for i, j in pi: adj[i].append(j); adj[j].append(i)
    def score(k, c): s = obs(c[None])[0]; js = adj[k]; return 0.0 if not js else float(np.minimum(de00(np.repeat(s[None], len(js), 0), sim[js]), cap).sum())
    for it in range(iters):
        k = v[rng.integers(len(v))]
        if not adj[k]: continue
        cand = rng.random(3) if rng.random() < 0.5 else np.clip(col[k] + rng.normal(0, 0.12, 3), 0, 1)
        if score(k, cand) > score(k, col[k]): col[k] = cand; sim[k] = obs(cand[None])[0]
    return col

def c6_random(cell, seed):
    """null: each visible object's Oklab L moved by U(-0.25, 0.25) (clipped), chroma kept, hue uniform random; gamut by chroma scaling"""
    rng = np.random.default_rng(1000 + seed); out = cell.medA.copy(); v = cell.vis
    ok = oklab(cell.medA[v]); L = np.clip(ok[:, 0] + rng.uniform(-0.25, 0.25, len(v)), 0.05, 0.98); C = np.hypot(ok[:, 1], ok[:, 2]); H = rng.uniform(0, 2 * np.pi, len(v))
    for n, k in enumerate(v):
        s = 1.0
        for _ in range(14):
            lin_ = oklab_to_lin(np.array([L[n], C[n] * s * np.cos(H[n]), C[n] * s * np.sin(H[n])]))
            if ((lin_ >= 0) & (lin_ <= 1)).all(): break
            s *= 0.8
        out[k] = np.clip(lin_, 0, 1)
    return out
