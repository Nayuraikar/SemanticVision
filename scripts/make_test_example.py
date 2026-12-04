"""Writes examples/test/scene.glb (six named, coloured boxes) and examples/test/labels.json (three of them).
The GLB layout is the one viewer/src/uploadScene/testGlb.ts builds; the names and labels are those of
viewer/src/library/examples.test.tsx. Refuses to replace an existing scene.glb or labels.json unless --force.
Usage: .venv/bin/python scripts/make_test_example.py [--force]"""
import json, struct, sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "examples" / "test"
# name, colour (linear rgb), emissive, centre x
BOXES = [
    ("lamp_red", (0.8, 0.05, 0.05), (1.0, 0.0, 0.0), 0.0),
    ("lamp_green", (0.05, 0.6, 0.1), (0.0, 1.0, 0.0), 1.5),
    ("car_blue", (0.1, 0.2, 0.8), None, 3.0),
    ("sign_orange", (0.9, 0.45, 0.05), None, 4.5),
    ("wall_grey", (0.5, 0.5, 0.5), None, 6.0),
    ("crate_purple", (0.5, 0.15, 0.6), None, 7.5),
]
# only these are authored on purpose: car_blue and wall_grey fall back to their names, crate_purple to "uncertain"
LABELS = {
    "lamp_red": {"class": "traffic light", "role": "status_indicator", "state": "red"},
    "lamp_green": {"class": "traffic light", "role": "status_indicator", "state": "green"},
    "sign_orange": {"class": "sign", "role": "wayfinding"},
}

def unit_box():
    """24 vertices (own normals per face), 36 indices, 1 m cube from (0,0,0) to (1,1,1)."""
    pos, nor, idx = [], [], []
    for axis in range(3):
        for sign in (-1, 1):
            u, v = (axis + 1) % 3, (axis + 2) % 3
            base = len(pos)
            for du, dv in ((0, 0), (1, 0), (1, 1), (0, 1)):
                p = [0.0, 0.0, 0.0]
                p[axis] = 1.0 if sign > 0 else 0.0
                p[u], p[v] = float(du), float(dv)
                n = [0.0, 0.0, 0.0]; n[axis] = float(sign)
                pos.append(p); nor.append(n)
            order = (0, 1, 2, 0, 2, 3) if sign > 0 else (0, 2, 1, 0, 3, 2)
            idx += [base + i for i in order]
    return pos, nor, idx

def build_glb():
    pos, nor, idx = unit_box()
    pb = b"".join(struct.pack("<3f", *p) for p in pos)
    nb = b"".join(struct.pack("<3f", *n) for n in nor)
    ib = b"".join(struct.pack("<H", i) for i in idx)
    ib += b"\0" * (-len(ib) % 4)
    data = pb + nb + ib
    j = {
        "asset": {"version": "2.0"}, "scene": 0,
        "scenes": [{"nodes": list(range(len(BOXES)))}],
        "nodes": [{"name": n, "mesh": i, "translation": [x, 0, 0]} for i, (n, _, _, x) in enumerate(BOXES)],
        "meshes": [{"name": n, "primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1}, "indices": 2, "material": i}]} for i, (n, _, _, _) in enumerate(BOXES)],
        "materials": [{"name": f"{n}_mat", "pbrMetallicRoughness": {"baseColorFactor": [*c, 1], "metallicFactor": 0, "roughnessFactor": 0.8},
                       **({"emissiveFactor": list(e)} if e else {})} for n, c, e, _ in BOXES],
        "accessors": [
            {"bufferView": 0, "componentType": 5126, "count": 24, "type": "VEC3", "min": [0, 0, 0], "max": [1, 1, 1]},
            {"bufferView": 1, "componentType": 5126, "count": 24, "type": "VEC3"},
            {"bufferView": 2, "componentType": 5123, "count": 36, "type": "SCALAR"},
        ],
        "bufferViews": [
            {"buffer": 0, "byteOffset": 0, "byteLength": len(pb)},
            {"buffer": 0, "byteOffset": len(pb), "byteLength": len(nb)},
            {"buffer": 0, "byteOffset": len(pb) + len(nb), "byteLength": len(ib)},
        ],
        "buffers": [{"byteLength": len(data)}],
    }
    text = json.dumps(j).encode()
    text += b" " * (-len(text) % 4)
    total = 12 + 8 + len(text) + 8 + len(data)
    return (struct.pack("<III", 0x46546C67, 2, total) + struct.pack("<II", len(text), 0x4E4F534A) + text
            + struct.pack("<II", len(data), 0x004E4942) + data)

if __name__ == "__main__":
    force = "--force" in sys.argv
    targets = [OUT / "scene.glb", OUT / "labels.json"]
    taken = [t for t in targets if t.exists()]
    if taken and not force:
        sys.exit(f"refusing to overwrite {', '.join(str(t.relative_to(OUT.parent.parent)) for t in taken)}; pass --force")
    OUT.mkdir(parents=True, exist_ok=True)
    targets[0].write_bytes(build_glb())
    targets[1].write_text(json.dumps(LABELS, indent=2) + "\n")
    print(f"wrote {targets[0]} and {targets[1]} ({len(BOXES)} boxes, {len(LABELS)} labelled)")
