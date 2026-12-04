from core.observers import Observer
from protocol.models import Overrides, Snapshot
from scripts import scope_eval as V
from tests.test_e2e_check import snap


def test_safety_pairs_are_a_subset_and_no_change_fixes_nothing():
    s = Snapshot.model_validate(snap(("a", "wall", ["hazard"]), ("b", "car", [])))
    got = V.score(s, Overrides(frame=0), Observer("h", "heldout", "brettel", "protan", 0.3), {"a"})
    assert got == {"safety_fixed": 0, "safety_new": 0, "pairs_fixed": 0, "pairs_new": 0}


def test_summary_sums_pairs_and_keeps_the_worst_ratio():
    row = dict(safety_fixed="1", safety_new="0", pairs_fixed="2", pairs_new="3", changed="4", lit_y_ratio="0.9", darker30="1")
    got = V.summarise([row, {**row, "lit_y_ratio": "0.7", "changed": "6"}])
    assert (got["pairs_fixed"], got["pairs_new"], got["lit_y_ratio_min"], got["changed_median"]) == (4, 6, 0.7, 5.0)
