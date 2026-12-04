"""Phase 3a (real shader): run viewer FRAG through ThreePanels in headless Chromium on 8-bit linear swatches,
compare 8-bit sRGB output with colour-science Machado2009 (independent). Needs vite on :5173."""
import sys, json, warnings, pathlib; warnings.filterwarnings("ignore")
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import numpy as np, colour
from f_pw import *
from playwright.sync_api import sync_playwright
TY = {"protan": "Protanomaly", "deutan": "Deuteranomaly", "tritan": "Tritanomaly"}
ref = json.load(open(OUT / "phase3" / "machado_ref.json"))
lin8 = np.clip(np.round(np.array(ref["colors"]) * 255), 0, 255).astype(int)
def enc(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - .055)
JS = """async ([lin, cases]) => {
  const { ThreePanels } = await import('/src/panels.ts');
  const T = await import('/node_modules/.vite/deps/three.js');
  const n = lin.length, cv = document.createElement('canvas'); cv.width = n; cv.height = 1; document.body.appendChild(cv);
  const p = new ThreePanels(cv); p.renderer.setPixelRatio(1); p.renderer.setSize(n, 1, false);
  const data = new Uint8Array(n * 4); lin.forEach((c, i) => { data.set([c[0], c[1], c[2], 255], i * 4); });
  const tex = new T.DataTexture(data, n, 1, T.RGBAFormat); tex.colorSpace = T.LinearSRGBColorSpace; tex.minFilter = tex.magFilter = T.NearestFilter; tex.needsUpdate = true;
  p.mat.uniforms.uTex.value = tex; p.mat.uniforms.uSim.value = 1;
  const gl = p.renderer.getContext(), out = [];
  for (const [kind, sev] of cases) {
    p.setObserver({ model: 'machado', kind, severity: sev });
    p.renderer.setRenderTarget(null); p.renderer.render(p.qScene, p.qCam);
    const px = new Uint8Array(n * 4); gl.readPixels(0, 0, n, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    out.push(Array.from(px));
  }
  p.renderer.dispose(); cv.remove(); return out; }"""
cases = [(k, s10 / 10) for k in TY for s10 in range(11)]
with sync_playwright() as pw:
    ctx, page = launch(pw, "glsl"); page.goto(WEB); page.wait_for_timeout(1500)
    res = page.evaluate(JS, [lin8.tolist(), cases]); ctx.close()
rows, worst = [], 0
for (kind, sev), px in zip(cases, res):
    M = np.eye(3) if sev == 0 else colour.blindness.matrix_cvd_Machado2009(TY[kind], sev)
    exp = np.round(255 * enc(np.clip((lin8 / 255) @ M.T, 0, 1)))
    got = np.array(px).reshape(-1, 4)[:, :3]; e = np.abs(got - exp).max()
    rows.append(dict(kind=kind, sev=sev, max_err_8bit=float(e))); worst = max(worst, e)
# negative control: the checker must be able to fail (protan 0.5 shader output vs deutan 0.5 matrix)
px = np.array(res[cases.index(("protan", .5))]).reshape(-1, 4)[:, :3]
wrong = np.round(255 * enc(np.clip((lin8 / 255) @ colour.blindness.matrix_cvd_Machado2009("Deuteranomaly", .5).T, 0, 1)))
control = float(np.abs(px - wrong).max()); print("negative control err", control)
json.dump(dict(max_err_8bit=float(worst), negative_control_err=control, rows=rows), open(OUT / "phase3" / "glsl_vs_machado.json", "w"), indent=1)
print("worst 8-bit error", worst); print([r for r in rows if r["max_err_8bit"] > 1])
