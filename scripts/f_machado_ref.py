"""Independent reference for viewer CVD simulation: published Machado 2009 matrices via colour-science.
Writes artifacts/final-validation/phase3/machado_ref.json (colours + expected linear-sRGB outputs, severities 0..1 step .1)."""
import json, warnings, pathlib, numpy as np, colour
warnings.filterwarnings("ignore")
TY = {"protan": "Protanomaly", "deutan": "Deuteranomaly", "tritan": "Tritanomaly"}
def srgb2lin(c): c = np.asarray(c, float) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
HEX = ["#ff0000", "#00ff00", "#0000ff", "#ffff00", "#00ffff", "#ff00ff", "#ffffff", "#808080", "#000000", "#c8102e", "#00843d", "#ffbf00",
       "#e03c31", "#2e8b57", "#f4a300", "#1f77b4", "#8c564b", "#d62728", "#2ca02c", "#9467bd", "#7f7f7f", "#ffd700", "#40e0d0", "#ff69b4"]
cols = [srgb2lin([int(h[i:i+2], 16) for i in (1, 3, 5)]).tolist() for h in HEX]
out = {"colors": cols, "hex": HEX, "cases": []}
for kind, nm in TY.items():
    for s10 in range(11):
        s = s10 / 10; M = np.eye(3) if s10 == 0 else colour.blindness.matrix_cvd_Machado2009(nm, s)
        out["cases"].append(dict(kind=kind, severity=s, M=M.tolist(), out=[np.clip(M @ np.array(c), 0, 1).tolist() for c in cols]))
pathlib.Path("artifacts/final-validation/phase3/machado_ref.json").write_text(json.dumps(out))
print(len(out["cases"]), "cases")
