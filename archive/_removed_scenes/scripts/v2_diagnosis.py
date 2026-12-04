#!/usr/bin/env python
"""Diagnosis of the frozen score on scenes 11-13. Reads saved results; changes nothing, reruns nothing.

    .venv/bin/python scripts/v2_diagnosis.py            # items 5, 6 and bounds: repo files only
    .venv/bin/python scripts/v2_diagnosis.py <dataset>  # also items 1-4: truth, junk GLBs, truth_schema.md
"""
from __future__ import annotations

import csv
import json
import struct
import sys
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / "extras" / "results"
CLIP = ("clip", "cluster-copy")


def rule_table(old_rows, sources):
    """{rule: (old correct, old n, new correct, new n, delta points or None)}"""
    old = defaultdict(lambda: [0, 0])
    for r in old_rows:
        if r["truth_role"] and r["cue_rule"]:
            t = old[int(r["cue_rule"])]
            t[0] += r["cue_role"] == r["truth_role"]
            t[1] += 1
    out = {}
    for k in range(1, 14):
        a, n = old.get(k, (0, 0))
        new = sources.get(f"cue:{k}", {"correct": 0, "meshes": 0})
        b, m = new["correct"], new["meshes"]
        out[k] = (a, n, b, m, round(100 * (b / m - a / n), 1) if n and m else None)
    return out


def kept_bounds(rows, scenes, threshold, names):
    """rows kept at confidence >= threshold -> (kept, min correct, max correct), from per scene x source totals."""
    kept = lo = hi = 0
    for scene, m in scenes.items():
        for name in names:
            k = sum(r["scene"] == scene and r["source"] == name and bool(r["role"])
                    and (r["confidence"] or 0) >= threshold for r in rows)
            a = m["sources"].get(name, {"correct": 0, "with_role": 0})
            kept += k
            lo += max(0, k - (a["with_role"] - a["correct"]))
            hi += min(k, a["correct"])
    return kept, lo, hi


def effect(correct, covered, n):
    return f"{correct}/{covered}={correct / covered:.3f} all={correct / n:.3f}"


def saved() -> None:
    score = json.loads((RES / "frozen_score" / "score.json").read_text())
    pooled, scenes = score["pooled"], score["scenes"]
    rows = [dict(r, scene=s) for s in scenes
            for r in json.loads((RES / "frozen_score" / f"{s}_pred.json").read_text())["rows"]]
    old = [r for f in sorted((RES / "cluster_cue").glob("*_meshes.csv")) for r in csv.DictReader(f.open())]
    table = rule_table(old, pooled["sources"])
    print("## 5. rule: 04-10 | 11-13 | delta points")
    for k, (a, n, b, m, d) in table.items():
        print(f"{k:2} {a}/{n} | {b}/{m} | {d}{'  DROP>20' if d is not None and d < -20 else ''}")
    print("\n## 2. status_indicator predictions by source")
    for s, m in scenes.items():
        said = Counter(f"cue:{r['rule']}" if r["source"] == "cue" else r["source"]
                       for r in rows if r["scene"] == s and r["role"] == "status_indicator")
        src = m["sources"]
        wrong = {k: src[k]["meshes"] - src[k]["correct"] for k in ("cue:4", "cue:6") if k in src}
        print(s, dict(said), "wrong cue:", wrong, "false positives:", m["per_role"]["status_indicator"]["false_from"])
    n, c0, v0 = pooled["meshes"], pooled["role_correct"], pooled["role_covered"]
    src = pooled["sources"]

    def without(rules=(), clip=()):
        gone = [src[f"cue:{k}"] for k in rules] + [src[k] for k in clip]
        return effect(c0 - sum(g["correct"] for g in gone), v0 - sum(g["with_role"] for g in gone), n)

    print("\n## 6. pooled role accuracy (covered) and over all meshes; removed answers = abstain")
    print("baseline", effect(c0, v0, n))
    print("no cluster copy", without(clip=["cluster-copy"]))
    print("no CLIP tier", without(clip=CLIP))
    for rules in ([1], [3], [6], [8], [12], [1, 6, 12], [1, 6, 9, 12]):
        print("retire", rules, without(rules), "| plus no CLIP", without(rules, CLIP))
    for label, names in (("copy gate", ["cluster-copy"]), ("CLIP floor", list(CLIP))):
        for t in (0.4, 0.5, 0.6, 0.7):
            k, lo, hi = kept_bounds(rows, scenes, t, names)
            gone_c = sum(src[x]["correct"] for x in names)
            gone_v = sum(src[x]["with_role"] for x in names)
            low, high = (effect(c0 - gone_c + x, v0 - gone_v + k, n) for x in (lo, hi))
            print(f"{label} {t}: kept {k}, correct {lo}..{hi}; {low} .. {high}")
    a = pooled["per_role"]["agent"]
    print("agent CEILING (all missed recovered, no new false positives)",
          effect(c0 + a["missed"], v0 + a["missed_as"].get("(none)", 0), n))


# ---- items 1, 3, 4: need the truth files and junk GLBs ----

def read_glb(path: Path) -> dict:
    data = path.read_bytes()
    return json.loads(data[20:20 + struct.unpack_from("<I", data, 12)[0]])


def local_matrix(node):
    if "matrix" in node:
        return np.array(node["matrix"], float).reshape(4, 4).T
    x, y, z, w = node.get("rotation", [0, 0, 0, 1])
    m = np.eye(4)
    m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                          [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                          [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) \
        @ np.diag(node.get("scale", [1, 1, 1]))
    m[:3, 3] = node.get("translation", [0, 0, 0])
    return m


def mesh_facts(g: dict) -> dict:
    """node name -> depth of the nearest transform-animated node (0 self, 1 parent, ...; None), lit, glow, h, c.
    Boxes come from accessor bounds at rest, close to but not the same code as features.ts."""
    nodes = g["nodes"]
    parent = {c: i for i, nd in enumerate(nodes) for c in nd.get("children", [])}
    moved, glow = set(), set()
    for a in g.get("animations", []):
        for ch in a["channels"]:
            target = ch["target"]
            if "node" in target and target["path"] in ("translation", "rotation", "scale"):
                moved.add(target["node"])  # does not test that the key values change
            pointer = target.get("extensions", {}).get("KHR_animation_pointer", {}).get("pointer", "")
            if "/materials/" in pointer and "emissive" in pointer.lower():
                glow.add(int(pointer.split("/")[2]))
    out = {}
    for i, nd in enumerate(nodes):
        if "mesh" not in nd:
            continue
        chain = [i]
        while chain[-1] in parent:
            chain.append(parent[chain[-1]])
        world = np.eye(4)
        for j in reversed(chain):
            world = world @ local_matrix(nodes[j])
        corners, mats = [], []
        for prim in g["meshes"][nd["mesh"]]["primitives"]:
            acc = g["accessors"][prim["attributes"]["POSITION"]]
            corners += [(world @ [x, y, z, 1])[:3] for x in (acc["min"][0], acc["max"][0])
                        for y in (acc["min"][1], acc["max"][1]) for z in (acc["min"][2], acc["max"][2])]
            if "material" in prim:
                mats.append(prim["material"])
        lo, hi = np.min(corners, axis=0), np.max(corners, axis=0)
        out[nd.get("name", f"node{i}")] = dict(
            depth=next((d for d, j in enumerate(chain) if j in moved), None),
            lit=any(max(g["materials"][m].get("emissiveFactor", [0])) * g["materials"][m].get("extensions", {})
                    .get("KHR_materials_emissive_strength", {}).get("emissiveStrength", 1) > 0.05 for m in mats),
            glow=any(m in glow for m in mats), bottom=float(lo[1]), c=float(max(hi - lo)))
    floor = sorted(v["bottom"] for v in out.values())[int(0.05 * (len(out) - 1))] if out else 0
    for v in out.values():
        v["h"] = v["bottom"] - floor
    return out


def with_truth(dataset: Path) -> None:
    agents, confusion, lamps, clusters = Counter(), Counter(), Counter(), Counter()
    score = json.loads((RES / "frozen_score" / "score.json").read_text())
    for s in score["scenes"]:
        pred = json.loads((RES / "frozen_score" / f"{s}_pred.json").read_text())["rows"]
        truth = json.loads((dataset / "reference" / f"{s}.truth.json").read_text())
        facts = mesh_facts(read_glb(dataset / "heldout" / f"{s}_junk.glb"))
        unmatched = sum(r["id"] not in facts for r in pred)
        print(s, "meshes without a GLB node of that name:", unmatched)
        members = defaultdict(list)
        for r in pred:
            members[r["cluster"]].append(r)
            t, f = truth[r["id"]], facts.get(r["id"])
            by = f"cue:{r['rule']}" if r["source"] == "cue" else r["source"]
            if t["role"] == "agent" and r["role"] != "agent" and f:
                depth = {None: "none", 0: "self", 1: "parent", 2: "grandparent"}.get(f["depth"], "higher")
                agents[(depth, f"h<=0.4:{f['h'] <= 0.4}", f"c>=0.4:{f['c'] >= 0.4}", by)] += 1
            if r["role"] == "status_indicator" and t["role"] in ("neutral", "structure_decor"):
                confusion[(t["role"], by, t["class"])] += 1
            if t["role"] == "status_indicator" and r["role"] != "status_indicator" and f:
                lamps[(t["class"], f"emissive:{f['lit']}", f"glow_anim:{f['glow']}",
                       f"moves:{f['depth'] is not None}")] += 1
        for rep in (r for r in pred if r["source"] == "clip"):
            copies = [m for m in members[rep["cluster"]] if m["source"] == "cluster-copy"]
            if copies and rep["role"] != truth[rep["id"]]["role"]:
                uniform = len({truth[m["id"]]["role"] for m in [rep, *copies]}) == 1
                clusters["uniform" if uniform else "mixed"] += 1
    for title, c in (("1. missed agents (animation depth, h, c, answered by)", agents),
                     ("2. false status_indicator (truth role, source, truth class)", confusion),
                     ("3. missed true lamps (truth class, emissive, glow, moves)", lamps),
                     ("4. wrong reps with copies, cluster truth roles", clusters)):
        print(f"\n## {title}: {sum(c.values())}")
        for key, count in c.most_common():
            print(count, key)
    print("\n## 2. truth_schema.md lines on lamps / indicators / roles")
    for i, line in enumerate((dataset / "builders" / "truth_schema.md").read_text().splitlines(), 1):
        if any(w in line.lower() for w in ("lamp", "indicator", "emissive", "glow", "neutral", "decor")):
            print(i, line)


if __name__ == "__main__":
    saved()
    if len(sys.argv) > 1:
        with_truth(Path(sys.argv[1]))
