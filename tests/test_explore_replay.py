import csv
import json

import pytest

from core.server import observer_table
from extras.explore_replay import BUDGETS, main, replay, variants
from protocol.models import Snapshot

OBS = next(o for o in observer_table().values() if o.split == "train" and o.kind in ("protan", "deutan"))


def dump(observer=None):
    def obj(i, cls, rgb, x, tags):
        return {"id": i, "class": cls, "albedo_rgb": rgb, "screen_area": 0.04, "depth": 3,
                "bbox": {"x": x, "y": 0.4, "w": 0.2, "h": 0.2}, "task_tags": tags}
    coeffs = [[3.5449] * 3] + [[0.0] * 3] * 8
    snap = {"observer_id": OBS.id, "budget_ms": 500, "lighting": {"kind": "sh2", "coeffs": coeffs},
            "objects": [obj("a", "car", [0.35, 0.05, 0.04], 0.2, ["hazard"]),
                        obj("b", "light", [0.12, 0.18, 0.04], 0.42, ["signal"])]}
    return {"snapshot": snap, "reply": {"frame": 0}, "observer": observer or OBS.to_dict(),
            "added_tags": {"a": ["hazard"]}}


def test_variants_strip_only_the_named_tags():
    v = variants(Snapshot.model_validate(dump()["snapshot"]), {"a": ["hazard"]})
    tags = {k: [o.task_tags for o in s.objects] for k, s in v.items()}
    assert tags == {"with": [["hazard"], ["signal"]], "without_steer": [[], ["signal"]], "without_signal": [[], []]}


def test_main_writes_a_row_per_variant_and_budget(tmp_path):
    p = tmp_path / "d.json"
    p.write_text(json.dumps(dump()))
    out = main([str(p), "--out", str(tmp_path)])
    rows = list(csv.DictReader(out.open()))
    assert len(rows) == 1 + 3 * len(BUDGETS)
    assert rows[0]["variant"] == "dumped_reply" and rows[0]["changed"] == "0"
    assert {r["budget_ms"] for r in rows[1:]} == {str(b) for b in BUDGETS}


def test_a_different_observer_is_refused():
    with pytest.raises(SystemExit, match="severity"):
        replay(dump({**OBS.to_dict(), "severity": OBS.severity / 2}), budgets=(40,))
