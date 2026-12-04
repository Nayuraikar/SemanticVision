"""The scene-build speed-up changes no behaviour. Against references saved from the pre-change code (core_hash_v9):
grouping and palette, bit-equal. /correct replies (lamp gate on, solver seed 0) are wall-clock dependent when the
allocator deadline cuts the learned tier part-way (all three inputs: replies equal the saved one only in some runs; on
traffic_day the old and new paths gave the same two replies). So replies are compared bit-equal, old path vs new path in
one process with the deadline off. Latency fields are not compared.

  python -m tests.test_perf_identity capture   # writes the references (run on the OLD code only)
  python -m tests.test_perf_identity time      # prints timings of the current code as JSON"""
import json
import statistics
import sys
import tempfile
import time
from pathlib import Path
from types import SimpleNamespace

import numpy as np
import pytest
from fastapi.testclient import TestClient

import core.server as server
import core.solver.problem as problem
from core.allocator.allocator import Allocator
from core.perception import color as C
from core.server import create_app
from core.solver.problem import Scene
from protocol.models import Snapshot

ROOT = Path(__file__).resolve().parents[1]
REF = ROOT / "tests/fixtures/perf_ref"
MARKET = ROOT / "extras/dumps/market_protan.json"
INPUTS = ("market", "traffic_day", "dashboard_normal")
TIMING_KEYS = ("stage_latency_ms", "allocator_ms")


def load(name) -> dict:
    if name == "market":
        if not MARKET.exists():
            pytest.skip(f"{MARKET} is missing")
        body = json.loads(MARKET.read_text())["snapshot"]
    else:
        body = json.loads((ROOT / f"tests/fixtures/{name}.ndjson").read_text().splitlines()[0])
    return {**body, "session_id": "perf-ref"}


def _client(tmp):
    return TestClient(create_app(gt_dir=Path(tmp) / "gt", profiles_db=Path(tmp) / "p.db"))


def _post(client, body):
    t = time.perf_counter()
    r = client.post("/correct", json=body)
    ms = (time.perf_counter() - t) * 1e3
    assert r.status_code == 200, r.text
    return r.json(), ms


def outputs(name) -> dict:
    """Grouping, palette, and two requests of one session (a solving one, then a held/cached one)."""
    body = load(name)
    sc = Scene.from_snapshot(Snapshot.model_validate(body))
    out = {"groups": sc.groups.tolist(), "palette": [a.tolist() for a in sc.palette()], "replies": []}
    with tempfile.TemporaryDirectory() as tmp:
        client = _client(tmp)
        for k in range(2):
            reply, _ = _post(client, {**body, "frame": body["frame"] + k, "t": body["t"] + k / 30})
            for key in TIMING_KEYS:
                reply["diagnostics"].pop(key, None)
            out["replies"].append(reply)
    return out


def timings(name="market") -> dict:
    body = load(name)
    snap = Snapshot.model_validate(body)
    build = []
    for _ in range(3):
        t = time.perf_counter(); Scene.from_snapshot(snap); build.append((time.perf_counter() - t) * 1e3)
    with tempfile.TemporaryDirectory() as tmp:
        client = _client(tmp)
        first, a = _post(client, body)
        second, b = _post(client, {**body, "frame": body["frame"] + 1, "t": body["t"] + 1 / 30})
    return {"from_snapshot_ms_median3": statistics.median(build), "first_request_ms": a, "second_request_ms": b,
            "first_gate_ms": first["diagnostics"]["stage_latency_ms"].get("gate"),
            "second_gate_ms": second["diagnostics"]["stage_latency_ms"].get("gate")}


@pytest.mark.parametrize("name", INPUTS)
def test_grouping_and_palette_identical_to_the_pre_change_outputs(name):
    want = json.loads((REF / f"{name}.json").read_text())
    sc = Scene.from_snapshot(Snapshot.model_validate(load(name)))
    assert sc.groups.tolist() == want["groups"]
    assert [a.tolist() for a in sc.palette()] == want["palette"]


def _old_cluster(lab, keys, tol):
    """Verbatim copy of the pre-change core.solver.problem._cluster."""
    n = len(lab)
    par = list(range(n))

    def f(x):
        while par[x] != x:
            par[x] = par[par[x]]; x = par[x]
        return x
    for i in range(n):
        for j in range(i + 1, n):
            if keys[i] == keys[j] and float(C.ciede2000(lab[i], lab[j])) < tol:
                par[f(i)] = f(j)
    roots = {}
    return np.array([roots.setdefault(f(i), len(roots)) for i in range(n)])


@pytest.mark.parametrize("name", INPUTS)
def test_replies_equal_the_old_path_without_a_deadline(monkeypatch, name):
    execute = Allocator.execute
    monkeypatch.setattr(Allocator, "execute", lambda self, pb, plan, deadline=None: execute(self, pb, plan, None))
    new = outputs(name)
    with monkeypatch.context() as m:                    # old: per-pair clustering, every user builds its own scene
        m.setattr(problem, "_cluster", _old_cluster)
        m.setattr(server, "functools", SimpleNamespace(cache=lambda f: f))
        old = outputs(name)
    assert new == old                                   # exact float equality: bit-equal overrides


@pytest.mark.parametrize("seed", range(5))
def test_cluster_matches_the_old_loop_including_at_the_tolerance(seed):
    rng = np.random.default_rng(seed)
    lab = np.c_[rng.uniform(30, 60, 60), rng.uniform(-12, 12, (60, 2))]
    keys = [f"k{v}" for v in rng.integers(0, 3, 60)]
    exact = float(C.ciede2000(lab[0], lab[next(j for j in range(1, 60) if keys[j] == keys[0])]))
    for tol in (8.0, exact, np.nextafter(exact, np.inf)):
        assert problem._cluster(lab, keys, tol).tolist() == _old_cluster(lab, keys, tol).tolist()


def test_a_request_builds_the_original_scene_once(monkeypatch):
    seen = []
    build = Scene.from_snapshot.__func__
    monkeypatch.setattr(Scene, "from_snapshot", classmethod(
        lambda cls, snap, **kw: (seen.append(json.dumps(snap.model_dump(mode="json"))), build(cls, snap, **kw))[1]))
    body = load("traffic_day")                          # has safety lamps, so the gate runs
    original = json.dumps(Snapshot.model_validate(body).model_dump(mode="json"))
    with tempfile.TemporaryDirectory() as tmp:
        _post(_client(tmp), body)
    # once for analyse + solve + gate; the gate's other two have different colours
    assert seen.count(original) == 1 and len(seen) == 3


def test_timing_report():
    """No threshold: prints before/after for the market dump (see with pytest -s)."""
    before = json.loads((REF / "before_ms.json").read_text())
    after = timings()
    for k, v in after.items():
        print(f"{k:26s} before {before[k]:9.1f}  after {v:9.1f}" if v is not None else f"{k}: none")


if __name__ == "__main__":
    if sys.argv[1] == "capture":
        REF.mkdir(parents=True, exist_ok=True)
        for n in INPUTS:
            t = time.perf_counter()
            (REF / f"{n}.json").write_text(json.dumps(outputs(n)))
            print(n, round(time.perf_counter() - t, 1), "s", flush=True)
    else:
        print(json.dumps(timings(), indent=1))
