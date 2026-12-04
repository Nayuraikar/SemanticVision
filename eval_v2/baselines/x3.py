"""X3: approximation of Machado and Oliveira 2010 'Real-time temporal-coherent color contrast enhancement for dichromats' (Computer Graphics Forum / EuroVis; verify citation): spring system on the
palette like X2 but real-time budget (few iterations) and movement restricted to the axes the observer still sees (L and the surviving chromatic axis). No temporal coherence term (single frame).
Simulator: Machado 2009 (M1-type, the same family as the corrector's)."""
from baselines.common import *
def run(view, obs, p): return stress_solve(view, sim_by("M1", obs.kind, obs.sev), (0, 2) if obs.kind != "tritan" else (0, 1), gamma=p.get("gamma", 0.2), iters=12)
