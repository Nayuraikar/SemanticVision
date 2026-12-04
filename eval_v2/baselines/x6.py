"""X6: approximation of Flatla and Gutwin style personalised recolouring (SSMRecolor, CHI 2012; SPRWeb CHI 2013; verify citation; method described from memory, not from the paper): the user's colour
discrimination is modelled by their own observer (severity-specific simulation); colours are searched (simulated annealing, seeded) to make every originally-distinct pair distinguishable for that user
while penalising departure from the original colours (preserve the subjective response). Personalised: uses the observer's own severity. Palette level, all objects, no Tier/naturalness rules."""
from baselines.common import *
def run(view, obs, p):
    rng = np.random.default_rng(p.get("seed", 0)); v = objs(view); A = view.medA[v]; ok0 = oklab(A); n = len(v); iu = np.triu_indices(n, 1)
    dA = de00(A[iu[0]], A[iu[1]]); need = np.minimum(dA, 25); ok = ok0.copy()
    def cost(o):
        q = obs(lin_from_ok(o)); d = de00(q[iu[0]], q[iu[1]]); return float((np.maximum(0, need - d) ** 2).mean() + p.get("lam", 20.0) * np.mean(np.linalg.norm(o - ok0, axis=1)))
    c = cost(ok); T = 1.0
    for it in range(p.get("iters", 400)):
        k = rng.integers(n); cand = ok.copy(); cand[k] += rng.normal(0, 0.05, 3); cc = cost(cand)
        if cc < c or rng.random() < np.exp((c - cc) / max(T, 1e-6)): ok, c = cand, cc
        T *= 0.99
    D = view.medA.copy(); D[v] = lin_from_ok(ok); return D
