"""Fig 12: qualitative before/after, g28 (traffic) deutan sev 1.0, cam 0: original / Enhanced(app) / B1 / B6 / Kuhn08 and the S_BRE (held-out) simulated view of each. Images = rendered captures recoloured per object (shading kept)."""
import sys, pathlib, importlib, numpy as np, matplotlib
matplotlib.use("Agg"); import matplotlib.pyplot as plt
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE)); sys.path.insert(0, str(HERE.parents[2])); F = HERE.parent / "FIGURES"
import quick3_nanfix as Q
from core.perception.color import linear_to_srgb
R33, cells, M, RE, B, b1, Obs = Q.R33, Q.cells, Q.M, Q.RE, Q.B, Q.b1, Q.Obs
scene, kind, sev, cam = sys.argv[1] if len(sys.argv) > 1 else "g28", "deutan", 1.0, 0
E = cells.load(scene, kind, sev, "enhanced", cam); view = M.View(E); M1 = Obs("M1", kind, sev); params = RE.load_best(); sim = Q.S.SimObs("S_BRE", kind, sev)
imgs = {"Original": view.A}
for view_, cond, medD, img, cues, t in RE.outputs(scene, cam, kind, sev, ["C3"], params): imgs["Enhanced (app)"] = img
for nm, fn in (("B1", lambda: b1.run(view, M1, R33.PB1)), ("B6", lambda: importlib.import_module("methods.b6").run(view, M1, params["B6"]))):
    D = fn(); imgs[nm] = M.recolour(view, np.where(np.isnan(D), view.medA, D))
Dk, _ = B.kuhn08(view.medA, view.vis, kind, True); imgs["Kuhn08"] = M.recolour(view, Dk)
def show(a): return np.clip(linear_to_srgb(np.clip(a, 0, 1)), 0, 1)
def simimg(a): s = a.shape; return np.clip(sim(np.clip(a.reshape(-1, 3), 0, 1)), 0, 1).reshape(s)
fig, axs = plt.subplots(2, 5, figsize=(9, 3.6))
for j, (k, im) in enumerate(imgs.items()):
    axs[0, j].imshow(show(im)); axs[0, j].set_title(k, fontsize=8); axs[1, j].imshow(show(simimg(im)))
    for i in (0, 1): axs[i, j].axis("off")
axs[0, 0].text(-.02, .5, "normal vision", rotation=90, transform=axs[0, 0].transAxes, va="center", ha="right", fontsize=7); axs[1, 0].text(-.02, .5, "simulated deutan 1.0 (S_BRE)", rotation=90, transform=axs[1, 0].transAxes, va="center", ha="right", fontsize=7)
fig.savefig(F / "fig12_qualitative.png", dpi=200, bbox_inches="tight"); fig.savefig(F / "fig12_qualitative.pdf", bbox_inches="tight"); print("ok", scene, cam, {k: v.shape for k, v in imgs.items()})
