"""D27 diagnostic: is the id buffer vertically flipped relative to A.png? Per capture: overlay of id-mask boundaries on A.png both ways (saved), within-object colour std, chromaticity error vs authored GLB colour, both orientations."""
import sys, json, struct, pathlib, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = pathlib.Path(__file__).resolve().parents[3]; OUT = ROOT / "docs/final_eval_v4/diagnostics"
def glb_cols(p):
    b = open(p, "rb").read(); L = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + L]); mats = {m["name"]: m["pbrMetallicRoughness"]["baseColorFactor"][:3] for m in j["materials"]}
    return {n["name"]: mats[j["materials"][j["meshes"][n["mesh"]]["primitives"][0]["material"]]["name"]] for n in j["nodes"] if "mesh" in n}
def srgb(l): l = np.clip(np.asarray(l, float), 0, 1); return np.where(l <= 0.0031308, 12.92 * l, 1.055 * l ** (1 / 2.4) - 0.055) * 255
def chrom(c): c = np.asarray(c, float); return c / max(c.sum(), 1e-6)
CASES = {"v2_g01": (ROOT / "eval_v2/data/g01/deutan0.5/enhanced/cam0", ROOT / "eval_v2/scenes/out/g01/scene.glb"),
         "v3_2_g22": (ROOT / "docs/final_eval_v3/v3_2/data/captures/g22/deutan1.0/enhanced/cam0", ROOT / "docs/final_eval_v3/v3_2/scenes/out/g22/scene.glb"),
         "v3_3_g28": (ROOT / "docs/final_eval_v3/v3_3/data/captures/g28/deutan1.0/enhanced/cam0", ROOT / "docs/final_eval_v3/v3_3/scenes/out/g28/scene.glb")}
def overlay(im, ids):
    e = (ndimage.maximum_filter(ids, 3) != ndimage.minimum_filter(ids, 3)); o = im.copy(); o[e] = [255, 0, 255]; return Image.fromarray(o)
rows = []
for name, (d, glb) in CASES.items():
    im = np.array(Image.open(d / "A.png").convert("RGB")); ids = np.load(d / "ids.npy"); names = json.load(open(d / "names.json")); cols = glb_cols(glb); r = dict(case=name, dir=str(d.relative_to(ROOT)))
    for fl in (False, True):
        ii = ids[::-1] if fl else ids; std, err, n = [], [], 0
        for k, nm in enumerate(names):
            m = ii == k + 1
            if m.sum() < 200 or nm not in cols: continue
            px = im[m].astype(float); std.append(px.std(0).mean() / 255); err.append(np.abs(chrom(px.mean(0)) - chrom(srgb(cols[nm]))).sum()); n += 1
        r[f"std_{'flipped' if fl else 'raw'}"] = float(np.mean(std)); r[f"chroma_err_{'flipped' if fl else 'raw'}"] = float(np.mean(err)); r["n_objects"] = n
        overlay(im, ii).save(OUT / f"{name}_overlay_{'flipped' if fl else 'raw'}.png")
    rows.append(r); print(json.dumps(r))
json.dump(rows, open(OUT / "flip_diagnostic.json", "w"), indent=1)
