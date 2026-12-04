from protocol.models import Overrides, PaletteOverride, Snapshot
from scripts import member_offset_verify as V
from tests.test_perf_identity import load


def snapshot():
    snap = Snapshot.model_validate(load("market"))
    return snap.model_copy(update={"objects": snap.objects[:60]})


def test_unchanged_reply_keeps_all_light():
    snap = snapshot()
    got = V.brightness(snap, Overrides(frame=snap.frame))
    assert got == {"lit_y_ratio": 1.0, "darker30": 0, "filter_would_drop": 0, "objects": 60}


def test_blacked_out_reply_is_counted():
    snap = snapshot()
    ov = Overrides(frame=snap.frame, palette_overrides=[
        PaletteOverride(id=o.id, albedo=(0, 0, 0), emissive=(0, 0, 0)) for o in snap.objects])
    got = V.brightness(snap, ov)
    assert got["lit_y_ratio"] == 0 and got["darker30"] > 0 and got["filter_would_drop"] <= got["darker30"]


def test_summary_flags_any_observer_below_the_bar():
    row = dict(lit_y_ratio=0.9, darker30=1, filter_would_drop=1, objects=5, pairs_fixed=2, pairs_new=1, changed=3,
               response_ms=10)
    got = V.summarise([row, {**row, "lit_y_ratio": 0.79}])
    assert got["below_bar"] == 1 and got["pairs_fixed"] == 4 and got["lit_y_ratio_min"] == 0.79
