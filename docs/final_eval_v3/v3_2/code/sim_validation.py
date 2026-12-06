"""R5.1 (PREREG_V3_2 7.1): validate the CVD simulators against published data that could be verified. Writes data/R5_sim_validation.csv"""
import sys, pathlib, numpy as np, pandas as pd, colour, warnings
warnings.filterwarnings("ignore")
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parents[1] / "code")); sys.path.insert(0, str(HERE.parents[3] / "eval_v2")); sys.path.insert(0, str(HERE.parents[3] / "eval"))
import sims_v3 as S
from observers2 import Obs
URL = "https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html"
PUB = {  # copied from the page above (read 2026-12-05, Table 1), row-major, linear RGB
 ("protan", 1.0): [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
 ("deutan", 1.0): [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
 ("tritan", 1.0): [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
 ("protan", 0.5): [[0.458064, 0.679578, -0.137642], [0.092785, 0.846313, 0.060902], [-0.007494, -0.016807, 1.024301]],
 ("deutan", 0.5): [[0.547494, 0.607765, -0.155259], [0.181692, 0.781742, 0.036566], [-0.010410, 0.027275, 0.983136]],
 ("tritan", 0.5): [[1.017277, 0.027029, -0.044306], [-0.006113, 0.958479, 0.047634], [0.006379, 0.248708, 0.744913]]}
rows = []
for (k, sv), M in PUB.items():
    ours = colour.blindness.matrix_cvd_Machado2009(S.KIND_MAC[k], sv); e = float(np.abs(ours - np.array(M)).max())
    rows.append(dict(item=f"Machado 2009 matrix {k} sev {sv}", source=URL, ours_vs_published_maxabs=e, passed=bool(e < 1e-4), note="published table, 6 decimals"))
rows.append(dict(item="Brettel 1997 anchors (nm)", source="https://opg.optica.org/abstract.cfm?URI=josaa-14-10-2647 (abstract: 575/475 protan+deutan, 660/485 tritan)", ours_vs_published_maxabs=0.0 if S._ANCH == {"protan": (575, 475), "deutan": (575, 475), "tritan": (660, 485)} else 1.0, passed=S._ANCH == {"protan": (575, 475), "deutan": (575, 475), "tritan": (660, 485)}, note="full text paywalled; only the abstract was read"))
rows.append(dict(item="Vienot 1999 constants", source="none", ours_vs_published_maxabs=np.nan, passed=None, note="CANNOT OBTAIN (no fetchable source); constants are 'as printed' from memory in the code, NOT verified"))
rows.append(dict(item="Copunctal points xy (Wyszecki & Stiles)", source="none", ours_vs_published_maxabs=np.nan, passed=None, note="CANNOT OBTAIN (no fetchable source); not used"))
# confusion-line consistency vs the Stockman-Sharpe cone space (independent of Machado/Vienot constants): a step along the missing cone's axis must be (nearly) invisible to a dichromat
rng = np.random.default_rng(31001); base = rng.uniform(0.25, 0.75, (500, 3)); R2L = np.linalg.inv(S.RGB2LMS_B)
for k, ax in (("protan", 0), ("deutan", 1), ("tritan", 2)):
    e = np.zeros(3); e[ax] = 1.0; dirn = R2L @ e; dirn /= np.linalg.norm(dirn); step = 0.03
    rd = rng.normal(size=(500, 3)); rd /= np.linalg.norm(rd, axis=1, keepdims=True)
    for name, f in (("S_BRE", lambda x: S.s_bre(x, k, 1.0)), ("S_VIE", lambda x: S.s_vie(x, k, 1.0)), ("S_MAC(=M1)", lambda x: S.s_mac(x, k, 1.0)), ("M2 (Vienot-style)", lambda x: Obs("M2", k, 1.0)(x))):
        if name == "S_VIE" and k == "tritan": continue
        b = base; a = np.abs(f(np.clip(b + step * dirn, 0, 1)) - f(b)).sum(1); r = np.abs(f(np.clip(b + step * rd, 0, 1)) - f(b)).sum(1); ratio = float(np.median(a / np.maximum(r, 1e-12)))
        rows.append(dict(item=f"confusion-axis invisibility {name} {k}", source="Stockman-Sharpe 2deg fundamentals (colour-science) as reference axis; internal consistency", ours_vs_published_maxabs=ratio, passed=bool(ratio < 0.2), note="median |sim change along missing-cone axis| / |sim change along random direction|, 500 colours, step 0.03"))
d = pd.DataFrame(rows); d.to_csv(HERE.parent / "data" / "R5_sim_validation.csv", index=False); print(d[["item", "ours_vs_published_maxabs", "passed"]].to_string(index=False))
