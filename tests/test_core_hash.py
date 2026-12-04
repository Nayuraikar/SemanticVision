"""Frozen-core proof: the held-out dashboard environment runs on a frozen core; any changed, added or removed file
fails. No regenerate switch. core_hash_v1.json (provenance only) was written before the dashboard was built and covers
the first dashboard transfer run; core_hash_v2.json (provenance only) was written after the two pipeline-integrity fixes
(identity round trip, budget accounting; toy, synthetic and traffic evidence only) and covers the v2 transfer run;
core_hash_v3.json (provenance only) was written after the stale-colour stabiliser fix (synthetic/toy evidence only) and
covers the v3 transfer run; core_hash_v4.json (provenance only; differs from v3 in server.py and allocator.py, below)
covers the cvd_verify run and the critical_verify baselines; core_hash_v5.json (provenance only) covers the safety-lamp
priority, scope and close-up runs; core_hash_v6.json (provenance only) differs from v5 by the added core/gate.py and
core/server.py calling it at the /correct API only (product behaviour; solve and Corrector, used by benchmarks, are
unchanged; no calibration or solver methodology changed); it covers the first gate_verify and gate browser close-up
runs. core_hash_v7.json (provenance only) differs from v6 in core/gate.py only: when no needed pair is fixed or
improved, every lamp change is reverted (two entries could justify only each other; found with a synthetic input, kept
as a regression in tests/test_lamp_gate.py); it covers the B/C trace audit, and bench/gate_prev.py is a verbatim copy
of its gate. core_hash.json differs from v7 in core/gate.py only: pruning also keeps an entry that adds more than
MIN_GAIN on a needed pair (controlled product experiment, bench/gate_experiment.py; user approved; evidence: one
observer's captured traffic requests; guarantees and thresholds unchanged). core_hash.json now also differs from
core_hash_v9.json (the previous baseline) in core/solver/problem.py, core/server.py and core/gate.py: speed only
(batched _cluster, one scene per /correct request), checked by tests/test_perf_identity.py. core_hash_v10.json
(the previous baseline) differs from core_hash.json in core/allocator/allocator.py only: the enforced
no-new-confusion guard (docs/SCOPE.md, approved; it FAILED the retained-share bar, extras/results/guard_eval.csv). core_hash_v11.json (the
previous baseline) differs from core_hash.json in core/allocator/allocator.py (guard behind the disabled
GUARD_CONFUSION flag) and core/solver/solver.py (display_colors adds each entry's Lab change to every member's own
colour); docs/SCOPE.md, approved. core_hash_v12.json (the previous baseline) differs from core_hash.json in
protocol/models.py, core/server.py, core/solver/problem.py, core/solver/solver.py, core/allocator/allocator.py and
core/stabiliser/stabiliser.py: per-object hold (docs/SCOPE.md, approved). v5 differs from v4 in
core/solver/problem.py and core/allocator/allocator.py for safety-lamp priority (neutral lamp pairs are not targets,
informative ones get full weight and are planned first, lit safety lamps are held like memory colours, no new
informative confusion under the solver observers; traffic and synthetic evidence only, the transfer run was not
repeated). v4 itself differs from v3 in two files (traffic and synthetic evidence only):
core/server.py - /correct no longer reports same-palette-entry pairs as confusion pairs, matching the solver's own
definition (reporting only, colours unchanged); core/allocator/allocator.py - cached corrections are keyed by the solver
observers, so a server shared between observers no longer replays one CVD type's correction for another (transfer used
one corrector per single-observer stream)."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASELINE = ROOT / "tests/fixtures/core_hash.json"
DIRS = ("core", "protocol", "calibration", "learning")
EXTRA = ("core/allocator/tables.json", "core/allocator/learned.onnx", "core/importance/mlp.npz")


def current_hashes():
    files = [p for d in DIRS for p in (ROOT / d).rglob("*.py")] + [ROOT / f for f in EXTRA if (ROOT / f).exists()]
    return {p.relative_to(ROOT).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(files)}


def diff_against_baseline():
    base, cur = json.loads(BASELINE.read_text()), current_hashes()
    return dict(added=sorted(set(cur) - set(base)), removed=sorted(set(base) - set(cur)),
                changed=sorted(k for k in set(base) & set(cur) if base[k] != cur[k]))


def assert_core_unchanged():
    d = diff_against_baseline()
    assert d == dict(added=[], removed=[], changed=[]), f"frozen core differs from baseline: {d}"


def test_core_matches_baseline():
    assert set(EXTRA) <= set(json.loads(BASELINE.read_text()))
    assert_core_unchanged()
