from scripts.e3_eval import summarise


def _pass(classes, tops):
    rows = [dict(id=f"m{i}", truth={"class": "lamp"} if i < 2 else None, via="crop", **{"class": c},
                 top=[{"class": t}]) for i, (c, t) in enumerate(zip(classes, tops))]
    return {"report": {"rows": rows, "n": 2, "noTruth": 1, "classAccuracy": .5, "unknownRate": .5, "roleAccuracy": .5,
                       "runtimeS": 1.0}}


def test_summarise_counts_changes_and_top1_before_cutoff():
    passes = {"8": _pass(["lamp", "unknown", "door"], ["lamp", "lamp", "door"]),
              "1": _pass(["lamp", "lamp", "wall"], ["lamp", "lamp", "wall"])}
    base, one = summarise("s", 8, passes, "x")
    assert (base["changed_class_all"], base["top1_before_cutoff"], base["scored_with_score"]) == (0, 2, 2)
    assert (one["changed_class_all"], one["changed_class_scored"], one["changed_top1_all"]) == (2, 1, 1)
