"""V3.2 fresh scenes g22-g27 with the UNMODIFIED eval_v2/scenes/gen.py; scene idx i uses seed 20261203+i. usage: gen_v32_scenes.py OUTDIR"""
import sys, json, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[4]; sys.path.insert(0, str(ROOT / "eval_v2" / "scenes")); sys.path.insert(0, str(ROOT / "eval"))
import gen
FRESH = [("g22", "traffic"), ("g23", "rail_yard"), ("g24", "ward"), ("g25", "warehouse"), ("g26", "kitchen"), ("g27", "parking")]
out = pathlib.Path(sys.argv[1]); index = []
for i, (sid, theme) in enumerate(FRESH, 22):
    meshes, labels, mats, pairs = gen.build(sid, theme, i); d = out / sid; d.mkdir(parents=True, exist_ok=True)
    gen.write_glb(d / "scene.glb", meshes, mats, sid); (d / "labels.json").write_text(json.dumps(labels, indent=1))
    (d / "manifest.json").write_text(json.dumps({"file": "scene.glb", "units": "metres", "title": sid, "description": f"SYNTHETIC {theme} scene {sid} (v3.2 fresh, seed {gen.MASTER + i})"}, indent=1))
    index.append(dict(id=sid, theme=theme, seed=gen.MASTER + i, objects=len(meshes), pairs=pairs, synthetic=True)); print(sid, theme, len(meshes), "objects", len(pairs), "pairs")
(out / "scenes.json").write_text(json.dumps(index, indent=1))
