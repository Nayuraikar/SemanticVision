"""PAGP live service: workload shape comes from the unmodified solver code, results are checked before they are timed,
and running it changes nothing the correction server produces."""
import json
import struct
import subprocess
import sys
import threading
import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from bench import pagp_live as L
from core.server import LIVE_CFG, create_app, observer_table, solver_observers
from core.solver.problem import Problem, Scene, SolverConfig
from native import harness as H
from protocol.models import Snapshot
from tests.test_core_hash import assert_core_unchanged, current_hashes

FIX = L.ROOT / "tests/fixtures"


def frame(name="toy_scene", observer="tr-0-001"):
    d = json.loads((FIX / f"{name}.ndjson").read_text().splitlines()[0])
    return {**d, "observer_id": observer, "session_id": None}


@pytest.fixture(scope="module")
def client():
    return TestClient(L.create_app())


@pytest.fixture(scope="module")
def built():
    try:
        return L.kernel_binary()
    except (RuntimeError, OSError) as e:
        pytest.skip(f"native kernel cannot be built here: {e}")


@pytest.mark.parametrize("observer", ["tr-0-001", "he-0-003"])
def test_description_is_the_solver_problem(client, observer):
    snap = frame("traffic_night", observer)
    d = client.post("/describe", json={"snapshot": snap}).json()
    table = observer_table()
    observers = solver_observers(table[observer], table)
    pb = Problem(Scene.from_snapshot(Snapshot.model_validate(snap)), observers, SolverConfig(**LIVE_CFG))
    assert (d["E"], d["P"], d["M"]) == (pb.E, len(pb.pairs), len(observers))
    assert d["distances_per_candidate"] == len(observers) * len(pb.pairs) and d["objects"] == len(snap["objects"])
    assert d["held_out_substitution"] is observer.startswith("he")
    assert all(o["split"] == "train" for o in d["solver_observers"])          # never optimise for a held-out observer
    assert "B" not in d                      # the candidate count is not a property of the frame


def test_description_follows_the_frame(client):
    shapes = {n: client.post("/describe", json={"snapshot": frame(n)}).json() for n in ("toy_scene", "traffic_night")}
    assert shapes["toy_scene"]["objects"] != shapes["traffic_night"]["objects"]
    assert shapes["toy_scene"]["white_xyz"] != shapes["traffic_night"]["white_xyz"]


def test_calibrated_profile_needs_its_summary(client):
    snap = frame(observer="profile:abc")
    assert client.post("/describe", json={"snapshot": snap}).status_code == 422
    params = {k: {"mean": v} for k, v in dict(e_protan=0.1, e_deutan=0.7, e_tritan=0.0, s_L=1.0, s_C=1.0, k=1.0).items()}
    d = client.post("/describe", json={"snapshot": snap, "profile": {"params": params}}).json()
    assert d["observer"]["kind"] == "deutan" and d["observer"]["severity"] == pytest.approx(0.7)


@pytest.mark.parametrize("body,code", [
    ({"snapshot": {"nonsense": 1}}, 422), ({"snapshot": frame(observer="nobody")}, 404),
    ({"snapshot": {**frame(), "objects": [], "events": []}}, 422), ({"snapshot": frame(), "extra": 1}, 422)])
def test_bad_input_is_refused(client, body, code):
    assert client.post("/describe", json=body).status_code == code


def test_only_local_pages_and_known_backends(client):
    r = client.post("/describe", json={"snapshot": frame()}, headers={"origin": "https://example.com"})
    assert r.status_code == 403
    assert client.post("/describe", json={"snapshot": frame()},
                       headers={"origin": "http://localhost:5173"}).status_code == 200
    r = client.post("/run", json={"snapshot": frame(), "backends": ["seq", "--lab"]})
    assert r.status_code in (422, 503)


def test_run_checks_every_backend_before_timing_it(client, built):
    available = built[1]
    r = client.post("/run", json={"snapshot": frame("traffic_night"), "reps": 3})
    assert r.status_code == 200, r.text
    out = r.json()
    assert out["distances"] == out["B"] * out["M"] * out["P"] and out["B"] > 1
    assert [x["backend"] for x in out["results"]] == list(L.BACKENDS)
    for x in out["results"]:
        if x["backend"] not in available:
            assert not x["ok"] and x["median_ms"] is None and "not available" in x["error"]
            continue
        assert x["ok"], x
        assert x["correctness"]["passed"] and x["correctness"]["failures_vs_python"] == 0 and x["samples"] == 3
        if x["backend"] not in L.GPU:
            assert x["correctness"]["bit_identical"]
        assert x["median_ms"] > 0 and x["speedup"] == pytest.approx(out["results"][0]["median_ms"] / x["median_ms"])
    assert not list(L.WORK.glob("*"))                                      # temporary files removed


@pytest.mark.parametrize("fault,reason", [("corrupt", "differs from the output that passed"), ("unstable", "not stable"),
                                          ("silent", "not stable"), ("crash", "timed run failed")])
def test_an_untrustworthy_timed_run_is_rejected(built, monkeypatch, fault, reason):
    real = H.run_binary

    def faulty(binary, *args):
        a = [str(x) for x in args]
        if a[0] != "bench" or "neon" not in a:
            return real(binary, *args)
        if fault == "crash":
            return subprocess.CompletedProcess(a, 1, "", "injected")
        r = real(binary, *args)
        if fault == "corrupt":
            raw = bytearray(Path(a[2]).read_bytes())
            raw[24:32] = struct.pack("<d", 12345.0)
            Path(a[2]).write_bytes(raw)
        else:
            new = "unstable_repeats=2" if fault == "unstable" else ""
            r = subprocess.CompletedProcess(a, 0, r.stdout.replace("unstable_repeats=0", new), "")
        return r

    monkeypatch.setattr(H, "run_binary", faulty)
    out = L.run(L.RunIn(snapshot=frame(), backends=["neon"], reps=3), *built)
    neon = out["results"][1]
    assert not neon["ok"] and neon["median_ms"] is None and neon["speedup"] is None
    assert reason in neon["error"] and neon["timed_output_verified"] is False
    assert neon["correctness"]["passed"] and out["results"][0]["ok"]


def test_reports_what_actually_ran(built):
    out = L.run(L.RunIn(snapshot=frame("toy_scene"), reps=3), *built)
    rows = {x["backend"]: x for x in out["results"] if x["ok"]}
    assert all(x["timed_output_verified"] and x["threads_used"] >= (0 if k == "hybrid" else 1) for k, x in rows.items())
    assert rows["seq"]["threads_used"] == 1 and rows["seq"]["gpu_candidates"] == 0
    if "metal" in rows:
        assert rows["metal"]["gpu_candidates"] == out["B"] and rows["metal"]["cpu_candidates"] == 0
    if "hybrid" in rows:
        h = rows["hybrid"]
        assert h["cpu_candidates"] + h["gpu_candidates"] == out["B"] and h["threads_requested"] >= h["threads_used"]


@pytest.mark.parametrize("where,expected", [("run_kernel", "sequential reference run failed"),
                                            ("machine_state", "PAGP service error: ZeroDivisionError")])
def test_service_errors_are_readable_and_reach_the_page(built, monkeypatch, where, expected):
    from bench import pagp_cpu

    def broken(*a, **k):
        if where == "run_kernel":
            raise RuntimeError("live: injected")
        return 1 / 0

    monkeypatch.setattr(H if where == "run_kernel" else pagp_cpu, where, broken)
    r = TestClient(L.create_app()).post("/run", json={"snapshot": frame()}, headers={"origin": "http://localhost:5173"})
    assert r.status_code == 500 and expected in r.json()["detail"]
    assert r.headers["access-control-allow-origin"] == "http://localhost:5173"


@pytest.mark.parametrize("fails", [False, True])
def test_activity_is_busy_until_a_delayed_job_has_ended(monkeypatch, fails):
    started, finish = threading.Event(), threading.Event()

    def slow(frame):
        started.set()
        assert finish.wait(20)
        if fails:
            raise RuntimeError("injected")
        return {}

    monkeypatch.setattr(L, "describe", slow)
    monkeypatch.setattr(L, "kernel_processes", lambda: False)
    with TestClient(L.create_app()) as c:
        busy = lambda: c.get("/activity").json()["busy"]
        assert busy() is False
        reply = []
        t = threading.Thread(target=lambda: reply.append(c.post("/describe", json={"snapshot": frame()}).status_code))
        t.start()
        try:
            assert started.wait(10)
            for _ in range(3):
                assert busy() is True
                time.sleep(0.05)
            assert not reply                                    # no reply before the job has ended
        finally:
            finish.set()
            t.join(10)
        assert reply == [500 if fails else 200] and busy() is False


def test_activity_goes_on_when_the_client_has_gone(monkeypatch):
    """A real server and a real client that gives up: the job goes on, and /activity says so until it ends."""
    import socket

    import httpx
    import uvicorn
    finish = threading.Event()
    monkeypatch.setattr(L, "describe", lambda f: finish.wait(20) and {})
    monkeypatch.setattr(L, "kernel_processes", lambda: False)
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    server = uvicorn.Server(uvicorn.Config(L.create_app(), host="127.0.0.1", port=port, log_level="critical"))
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()
    url = f"http://127.0.0.1:{port}"
    busy = lambda: httpx.get(f"{url}/activity", timeout=5).json()["busy"]

    def until(condition):
        end = time.time() + 10
        while time.time() < end:
            if condition():
                return True
            time.sleep(0.05)
        return False

    try:
        assert until(lambda: server.started)
        with pytest.raises(httpx.ReadTimeout):
            httpx.post(f"{url}/describe", json={"snapshot": frame()}, timeout=0.5)
        time.sleep(0.3)
        assert busy() is True
        finish.set()
        assert until(lambda: busy() is False)
    finally:
        finish.set()
        server.should_exit = True
        thread.join(10)


@pytest.mark.parametrize("found,busy", [(True, True), (None, True), (False, False)])
def test_activity_sees_a_leftover_kernel_process_and_fails_closed(monkeypatch, found, busy):
    monkeypatch.setattr(L, "kernel_processes", lambda: found)       # a new service instance with nothing of its own
    assert TestClient(L.create_app()).get("/activity").json() == {"service": "pagp-live", "version": L.API_VERSION,
                                                                  "busy": busy}


@pytest.mark.parametrize("code,expected", [(0, True), (1, False), (2, None), (OSError, None)])
def test_kernel_process_lookup(monkeypatch, code, expected):
    def fake(cmd, **kw):
        if code is OSError:
            raise OSError("no pgrep")
        return subprocess.CompletedProcess(cmd, code)

    monkeypatch.setattr(subprocess, "run", fake)
    assert L.kernel_processes() is expected


def stub_build(monkeypatch, results):
    """kernel_binary replaced: each call takes the next of `results` (an Exception is raised), after `gate` opens."""
    calls, gate, entered = [], threading.Event(), threading.Event()
    gate.set()

    def build():
        calls.append(None)
        entered.set()
        assert gate.wait(20)
        out = results[min(len(calls), len(results)) - 1]
        if isinstance(out, Exception):
            raise out
        return out

    monkeypatch.setattr(L, "kernel_binary", build)
    monkeypatch.setattr(L, "kernel_processes", lambda: False)
    return calls, gate, entered


def test_status_never_builds_also_after_a_failed_startup_build(monkeypatch):
    calls, _, _ = stub_build(monkeypatch, [RuntimeError("stub: no compiler")])
    app = L.create_app()
    with TestClient(app) as c:
        before = c.get("/status").json()
        assert calls == [] and before["available"] == [] and "no build" in before["build_error"]
        with pytest.raises(Exception, match="stub: no compiler"):
            app.state.build()                                   # what main() does at startup
        for _ in range(3):
            s = c.get("/status").json()
            assert s["available"] == [] and "stub: no compiler" in s["build_error"]
        assert len(calls) == 1 and c.get("/activity").json()["busy"] is False


def test_concurrent_status_and_run_make_one_build_which_activity_reports(monkeypatch):
    calls, gate, entered = stub_build(monkeypatch, [RuntimeError("stub: first build"), ("stub-binary", ["seq"])])
    monkeypatch.setattr(L, "run", lambda request, binary, available: {"binary": binary})
    app = L.create_app()
    with pytest.raises(Exception, match="first build"):
        app.state.build()
    gate.clear()
    entered.clear()
    with TestClient(app) as c:
        reply = []
        t = threading.Thread(target=lambda: reply.append(c.post("/run", json={"snapshot": frame()}).json()))
        t.start()
        try:
            assert entered.wait(10)                             # /run is rebuilding
            statuses = [c.get("/status").json() for _ in range(4)]
            assert len(calls) == 2                              # no build of /status's own
            assert all("first build" in s["build_error"] for s in statuses)
            assert c.get("/activity").json()["busy"] is True
            assert c.post("/run", json={"snapshot": frame()}).status_code == 409 and len(calls) == 2
        finally:
            gate.set()
            t.join(10)
        assert reply == [{"binary": "stub-binary"}] and c.get("/activity").json()["busy"] is False
        s = c.get("/status").json()
        assert s["available"] == ["seq"] and s["build_error"] is None and len(calls) == 2


def test_a_build_is_busy_and_single_whoever_asks(monkeypatch):
    calls, gate, entered = stub_build(monkeypatch, [("stub-binary", ["seq"])])
    gate.clear()
    app = L.create_app()
    with TestClient(app) as c:
        threads = [threading.Thread(target=app.state.build) for _ in range(2)]
        try:
            threads[0].start()
            assert entered.wait(10)
            threads[1].start()
            time.sleep(0.2)
            assert c.get("/activity").json()["busy"] is True and len(calls) == 1
        finally:
            gate.set()
            for t in threads:
                t.join(10)
        assert len(calls) == 1 and c.get("/activity").json()["busy"] is False


def test_a_wrong_backend_answer_is_not_timed(built, monkeypatch):
    real = H.run_kernel

    def corrupt(binary, case, workdir, options=(), info=None):
        de00, lab = real(binary, case, workdir, options, info)
        if "neon" in options:
            de00 = de00 + 1.0
        return de00, lab

    monkeypatch.setattr(H, "run_kernel", corrupt)
    out = L.run(L.RunIn(snapshot=frame(), backends=["neon"], reps=3), *built)
    neon = out["results"][1]
    assert not neon["ok"] and neon["median_ms"] is None and neon["speedup"] is None
    assert neon["correctness"]["passed"] is False


def test_running_pagp_changes_no_correction_and_writes_no_results(tmp_path, built):
    """The same frame gives byte-identical overrides before and after PAGP work on it, and core files are unchanged."""
    assert_core_unchanged()
    hashes = current_hashes()
    results = L.ROOT / "bench/results"
    before = {p: p.stat().st_mtime_ns for p in results.rglob("*") if p.is_file()}
    snap = {**frame("toy_scene"), "budget_ms": 60000}

    def correct():
        server = TestClient(create_app(gt_dir=tmp_path, profiles_db=":memory:"))
        d = server.post("/correct", json=snap).json()
        return json.dumps({k: d[k] for k in ("palette_overrides", "cues", "confusion_pairs")}, sort_keys=True)

    first = correct()
    L.describe(L.FrameIn(snapshot=snap))
    L.run(L.RunIn(snapshot=snap, reps=3), *built)
    assert correct() == first
    assert current_hashes() == hashes
    assert {p: p.stat().st_mtime_ns for p in results.rglob("*") if p.is_file()} == before


def test_the_correction_side_never_uses_pagp():
    for folder in ("core", "calibration", "learning", "protocol", "adapters"):
        for f in (L.ROOT / folder).rglob("*"):
            if f.suffix in (".py", ".ts") and "__pycache__" not in f.parts:
                text = f.read_text(errors="ignore")
                assert "pagp" not in text.lower() or f.name.endswith(".test.ts"), f
    assert sys.modules["core.server"]
