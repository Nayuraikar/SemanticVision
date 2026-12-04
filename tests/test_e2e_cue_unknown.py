from scripts import e2e_check as E


def test_a_cue_row_has_a_role_so_it_is_unknown_only_in_the_unclassed_rate():
    rows = [{"cls": "object", "source": "cue #6"}, {"cls": "object", "source": "cluster-copy"},
            {"cls": "door", "source": "clip"}, {"cls": "unknown", "source": "clip"}]
    assert E.unknown_rate(rows) == 0.5
    assert E.unknown_rate(rows, cue_counts=False) == 0.75
