"""X4: approximation of Rasche, Geist and Westall 2005 'Re-coloring images for gamuts of lower dimension' (Eurographics; verify citation) contrast-preserving mapping: colours are mapped
into the 2-D plane the observer retains (Oklab L and the surviving chromatic axis), minimising the mismatch between original and mapped pairwise distances (MDS onto the visible plane), then
placed back in sRGB with the lost axis set to 0 chroma offset. Simulator: Vienot (M2-type). Palette level, all objects."""
from baselines.common import *
def run(view, obs, p):
    v = objs(view); A = view.medA[v]; ok0 = oklab(A); n = len(v); ax = (0, 2) if obs.kind != "tritan" else (0, 1); lost = 1 if obs.kind != "tritan" else 2
    iu = np.triu_indices(n, 1); dA = np.minimum(de00(A[iu[0]], A[iu[1]]), 40)
    def cols(x): o = ok0.copy(); o[:, ax] = x.reshape(n, 2); o[:, lost] = ok0[:, lost] * p.get("keep", 0.5); return lin_from_ok(o)
    def f(x): q = cols(x); d = de00(q[iu[0]], q[iu[1]]); return float(((np.minimum(d, 40) - dA) ** 2).mean())
    r = minimize(f, ok0[:, ax].ravel(), method="L-BFGS-B", options=dict(maxiter=30, eps=2e-3)); D = view.medA.copy(); D[v] = cols(r.x); return D
