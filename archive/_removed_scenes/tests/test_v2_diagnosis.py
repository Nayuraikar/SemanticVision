import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import v2_diagnosis as d  # noqa: E402


def test_rule_table_delta():
    old = [{"truth_role": "agent", "cue_rule": "3", "cue_role": "agent"},
           {"truth_role": "", "cue_rule": "3", "cue_role": "agent"}]
    t = d.rule_table(old, {"cue:3": {"correct": 1, "meshes": 2}})
    assert t[3] == (1, 1, 1, 2, -50.0) and t[4][4] is None


def test_kept_bounds():
    rows = [{"scene": "s", "source": "clip", "role": "x", "confidence": c} for c in (0.9, 0.9, 0.4)]
    scenes = {"s": {"sources": {"clip": {"correct": 2, "with_role": 3}}}}
    assert d.kept_bounds(rows, scenes, 0.5, ["clip"]) == (2, 1, 2)


def test_mesh_facts_reads_grandparent_animation():
    g = {"nodes": [{"children": [1], "translation": [0, 1, 0]}, {"children": [2]}, {"name": "m", "mesh": 0}],
         "meshes": [{"primitives": [{"attributes": {"POSITION": 0}}]}],
         "accessors": [{"min": [0, 0, 0], "max": [1, 0.5, 0.2]}],
         "animations": [{"channels": [{"target": {"node": 0, "path": "translation"}}]}]}
    f = d.mesh_facts(g)["m"]
    assert f["depth"] == 2 and f["c"] == 1 and f["h"] == 0 and not f["lit"]
