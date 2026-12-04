"""X2: approximation of Kuhn, Oliveira and Fernandes 2008 'An efficient naturalness-preserving image-recoloring method for dichromats' (IEEE TVCG; verify citation): mass-spring / stress
minimisation over the palette: distances of the recoloured palette as seen by the observer should match the original distances, with a naturalness term pulling colours back to the original.
Simulator: Brettel in cone space (M3-type). All objects, all three Oklab axes, no image-space interpolation (palette level), generic optimiser instead of their specific solver."""
from baselines.common import *
def run(view, obs, p): return stress_solve(view, sim_by("M3", obs.kind, obs.sev), (0, 1, 2), gamma=p.get("gamma", 0.3))
