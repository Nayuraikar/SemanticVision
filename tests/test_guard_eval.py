from protocol.models import Overrides, Snapshot
from core.observers import heldout_observers
from scripts import guard_eval as G
from tests.test_perf_identity import load


def rows(obs, fixed, new):
    return [{"observer": obs, "pairs_fixed": fixed, "pairs_new": new, "changed": 1, "response_ms": 10}]


def test_bar_needs_both_conditions():
    ref = rows("a", 100, 40)
    assert G.bar(rows("a", 50, 2), ref)["a"][:2] == (True, True)
    assert G.bar(rows("a", 49, 3), ref)["a"][:2] == (False, False)
    assert G.bar(rows("a", 0, 1), ref)["a"][:2] == (False, False)


def test_unchanged_colours_score_zero():
    snap = Snapshot.model_validate(load("market"))
    snap = snap.model_copy(update={"objects": snap.objects[:60]})
    got = G.score(snap, Overrides(frame=snap.frame), heldout_observers(8, 0)[0])
    assert got == {"pairs_fixed": 0, "pairs_new": 0, "changed": 0}
