from scripts import frozen_score as S


def mesh(i, role, source, cluster=0, coded=False, cls="object"):
    return dict(id=i, cluster=cluster, coded=coded, **{"class": cls}, role=role, source=source, rule=None)


def truth(role, cls="other", coded_set=None):
    return {"role": role, "class": cls, "coded_set": coded_set}


def test_mapping_table_is_read_from_the_doc():
    table = S.mapping(S.MAPPING.read_text())
    assert table["object"] is None and table["unknown"] is None
    assert table["indicator"] == "lamp" and table["car"] == "vehicle" and table["button"] == "other"
    assert table["floor"] == "floor"


def test_scores():
    pred = [mesh("a", "agent", "clip", cls="car", coded=True),
            mesh("b", "agent", "cluster-copy", cls="car", coded=True),
            mesh("c", None, None, cluster=1, coded=True), mesh("d", "neutral", "name", cluster=2)]
    gt = {"a": truth("neutral", "vehicle", "s"), "b": truth("agent", "vehicle", "s"),
          "c": truth("neutral", "lamp", "s"), "d": truth("neutral")}
    rows = S.join(pred, gt, S.mapping(S.MAPPING.read_text()))
    m = S.metrics(rows)
    assert (m["role_accuracy"], m["role_coverage"], m["role_accuracy_all"]) == (0.667, 0.75, 0.5)
    assert (m["class_accuracy"], m["class_share"], m["majority_accuracy"]) == (1.0, 0.5, 0.75)
    assert m["per_role"]["agent"]["precision"] == 0.5 and m["per_role"]["neutral"]["recall"] == 0.333
    assert m["confusions"] == [["neutral", "agent", 1]]
    reps = S.representatives(rows)
    assert reps["wrong_reps_with_copies"] == 1 and reps["inherited_error"] == 0 and reps["copies_of_wrong_reps"] == 1
    codes = S.coded_sets(rows)
    assert (codes["members_found"], codes["truth_members"], codes["detected_sets"]) == (3, 3, 2)
    assert codes["matching"] == 2 and codes["exact"] == 0
