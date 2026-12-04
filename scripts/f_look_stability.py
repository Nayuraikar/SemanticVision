"""Part 2 verify 1: labelled object ids, colours (base + emissive), names, transforms and labels identical, original vs look (from f_look_shots.py output)."""
import json
R = json.load(open("artifacts/final-validation/look/shots.json")); bad = 0; n = 0
for key, v in R.items():
    if not key.endswith("|look"): continue
    o = R.get(key.replace("|look", "|original"))
    if not o or "error" in v or "error" in o: print("MISSING", key); bad += 1; continue
    n += 1; a, b = o["snap"], v["snap"]
    same_objs = a["objects"] == b["objects"]; same_lab = a["labels"] == b["labels"]; same_n = a["registered"] == b["registered"]
    print(f"{key:28s} registered {a['registered']}=={b['registered']} ids+colours+emissive+names+transforms identical: {same_objs}; labels identical: {same_lab}; decor meshes original {a['decorMeshes']} look {b['decorMeshes']}")
    bad += not (same_objs and same_lab and same_n)
print("RESULT:", "PASS" if not bad else f"FAIL ({bad})", f"({n} scene x observer pairs)")
