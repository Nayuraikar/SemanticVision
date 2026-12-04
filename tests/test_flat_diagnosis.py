import json
from pathlib import Path

from protocol.models import Snapshot
from scripts import flat_diagnosis as F

DUMP = Path(__file__).resolve().parents[1] / "extras" / "dumps" / "market_protan.json"


def test_diagnose_counts_are_consistent():
    snap = Snapshot.model_validate(json.loads(DUMP.read_text())["snapshot"])
    snap = snap.model_copy(update={"objects": snap.objects[:60], "session_id": None, "events": []})
    r = F.diagnose(snap)
    assert r["reply_pair_mismatch"] == 0
    assert r["alloc_skipped_objects"] + r["alloc_solved_objects"] == r["objects"] == 60
    assert r["pairs_fixed"] <= r["confusable_pairs"]
    assert r["unknown_unknown_pairs"] <= r["confusable_pairs"]
    assert sum(json.loads(r["changed_by_class"]).values()) == r["changed"]


def test_write_replaces_same_key(tmp_path):
    out = tmp_path / "d.csv"
    row = {"scene": "s", "observer": "o", "budget_ms": 500, "changed": 1}
    F.write([row], out)
    F.write([{**row, "changed": 2}], out)
    assert out.read_text().splitlines()[1:] == ["s,o,500,2"]
