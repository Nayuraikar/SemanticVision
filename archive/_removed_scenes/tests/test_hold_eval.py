from scripts import hold_eval as H


def row(fixed, new, **kw):
    return {"pairs_fixed": fixed, "pairs_new": new, "changed": 3, "within_new": 0, "lit_y_ratio": "1.0",
            "response_ms": 10, "held_altered": 0, **kw}


def test_five_percent_bar():
    assert H.passes([row(100, 5)]) and not H.passes([row(100, 6)])
    assert H.passes([row(0, 0)]) and not H.passes([row(0, 1)])
    assert H.passes([row(90, 0), row(10, 5)])                # pooled


def test_summary():
    s = H.summarise([row(10, 1, lit_y_ratio="0.9"), row(30, 1, lit_y_ratio="1.1", response_ms=30)])
    assert (s["fixed"], s["new"], s["new_over_fixed"], s["lit_y_min"], s["response_ms_median"]) == (40, 2, 0.05, 0.9, 20)
    assert H.summarise([row(0, 0)])["new_over_fixed"] is None
