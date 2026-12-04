import json
import struct

from scripts.cluster_cue_eval import cluster_stats, glb_names, predict, score


def _row(truth, cue="", a="", cluster=0):
    return dict(truth_role=truth, cue_role=cue, a_role=a, cluster=cluster, croppable=1)


def test_fallback_and_score():
    rows = [_row("agent", cue="agent"), _row("neutral", a="agent"), _row("neutral"), _row("", cue="agent")]
    assert predict(rows[1], "cue+a") == "agent" and predict(rows[1], "cue") == ""
    s = score(rows, "cue+a")
    assert (s["correct"], s["wrong"], s["unknown"], s["role_accuracy"], s["coverage_all"]) == (1, 1, 1, .5, .75)


def test_cluster_stats_counts_mixed_roles():
    rows = [_row("agent"), _row("neutral"), _row(""), _row("agent", cluster=1)]
    s = cluster_stats(rows)
    assert (s["clusters"], s["share_in_3plus"], s["scored_clusters"], s["mixed_role_clusters"]) == (2, .75, 2, 1)


def test_glb_names_counts():
    doc = json.dumps({"materials": [{"name": "m"}, {"name": "m"}, {}]}).encode()
    data = b"glTF" + struct.pack("<IIII", 2, 20 + len(doc), len(doc), 0x4E4F534A) + doc
    n = glb_names(data)
    assert (n["materials"]["total"], n["materials"]["named"], n["materials"]["distinct"], n["animations"]["total"]) == (3, 2, 1, 0)
