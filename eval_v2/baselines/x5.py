"""X5: Vienot-style error-redistribution daltonisation (Fidaner/Lin/Ozguven 2005 'Analysis of Color Blindness' with the Vienot, Brettel and Mollon 1999 dichromat simulation; verify citation),
independent implementation on object colours: error = original - simulated(original), the error is redistributed into the channels the observer still sees (G and B for protan/deutan, R and G
for tritan), 0.7 factor as in common implementations (hand-set). Simulator: Vienot (M2). Approximation (linear RGB, severity by blend, tritan ad hoc)."""
from baselines.common import *
SHIFT = {"protan": np.array([[0, 0, 0], [0.7, 1, 0], [0.7, 0, 1]]), "deutan": np.array([[0, 0, 0], [0.7, 1, 0], [0.7, 0, 1]]), "tritan": np.array([[1, 0, 0.7], [0, 1, 0.7], [0, 0, 0]])}
def run(view, obs, p):
    v = objs(view); A = view.medA[v]; s = m2_vienot(A, obs.kind, obs.sev); D = view.medA.copy(); D[v] = np.clip(A + (A - s) @ SHIFT[obs.kind].T, 0, 1); return D
