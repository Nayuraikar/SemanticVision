"""Part 2 step 0 (read only): triangle / mesh / material counts, label counts, what the scenes are made of."""
import json, struct, re, collections, sys
from pathlib import Path
def glb(path):
    b = Path(path).read_bytes(); n = struct.unpack_from("<I", b, 12)[0]; return json.loads(b[20:20 + n])
R = json.load(open("artifacts/final-validation/phase3/pOff.json"))
out = []
for sc in ("industrial", "railway", "hospital", "airport", "supermarket"):
    j = glb(f"viewer/public/scenes/{sc}.glb"); acc = j["accessors"]; tris = 0; kinds = collections.Counter(); words = collections.Counter()
    for m in j["meshes"]:
        for p in m["primitives"]:
            tris += (acc[p["indices"]]["count"] if "indices" in p else acc[p["attributes"]["POSITION"]]["count"]) // 3
            v = acc[p["attributes"]["POSITION"]]["count"]
            kinds["box-like (24 verts)" if v == 24 else "low-poly (<=64 verts)" if v <= 64 else "rounded/complex (>64 verts)"] += 1
        words[re.sub(r"[_\d]+", " ", m.get("name", "")).split()[0] if m.get("name") else "?"] += 1
    lab = None
    key = f"{sc}|deutan|1.0"
    if key in R and "labels" in R[key]:
        L = R[key]["labels"]; lab = (len(L), sum(1 for v in L.values() if v.get("role") not in (None, "neutral")))
    out.append((sc, len(j["meshes"]), tris, len(j["materials"]), lab, dict(kinds), words.most_common(8), len(j.get("textures", [])), len(j.get("images", []))))
for o in out: print(o)
