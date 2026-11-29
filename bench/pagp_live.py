"""PAGP live service for the viewer's PAGP panel: runs the standalone kernel on a COPY of the viewer's current frame.

  python -m bench.pagp_live            -> http://127.0.0.1:8010

It is its own process. The correction server (core.server, port 8000) never imports or calls it, and nothing here
changes a solver result: it calls unmodified core functions on its own objects. It writes no benchmark results; live
timings exist only in the reply. Temporary kernel files go to native/build/live/ and are removed after each run.

  GET  /status    cached build result, backends, machine and power state. It never starts a build
  POST /describe  {snapshot, profile?} -> shape of the colour-difference problem for that frame (no kernel run)
  POST /run       {snapshot, profile?, backends, reps} -> build a workload from the frame, check every backend, time it
  GET  /activity  is any PAGP work still going on? The panel's only evidence, besides a reply, that its work has ended
A client that stops waiting does NOT stop a job: it runs in a worker thread to its end. A reply to /describe or /run
is sent only after that request's job, including its native processes, has returned.
A timing is reported only if the backend passed the correctness check AND the timed process produced byte-for-byte the
checked output with no unstable repeats (the rule of the benchmark scripts).

WHAT THE LIVE WORKLOAD IS: colours, pairs, observers and white point are those of Problem(Scene.from_snapshot(frame))
under the observers the live server optimises for. The candidate palettes are NOT the live solver's: they come from
re-running the same deterministic search (first 8 active entries, 2 iterations, no deadline), as for the captured
benchmark workloads. The live allocator solves subsets of the problem under a time budget."""
from __future__ import annotations
import argparse
import hashlib
import os
import shutil
import subprocess
import threading
import time
import uuid
from pathlib import Path

import numpy as np
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / "native/build/live"
PORT = 8010
API_VERSION = 4            # raise when the reply shape changes: the panel refuses a service of another version
LOCAL_ORIGIN = r"http://(localhost|127\.0\.0\.1):\d+"
MAX_OBJECTS = 600          # recorded frames have under 100
BACKENDS = ("seq", "neon", "omp", "metal", "hybrid")
GPU = ("metal", "hybrid")


class FrameIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    snapshot: dict
    profile: dict | None = None          # calibration summary, needed only for "profile:<id>" observers


class RunIn(FrameIn):
    backends: list[str] = Field(default_factory=lambda: list(BACKENDS))
    reps: int = Field(5, ge=3, le=15)


def settings(threads: int | None = None) -> dict:
    """backend -> (label, CLI options): the study's fixed default settings, not chosen per frame."""
    from native.harness import hybrid_options, omp_options
    t = threads or min(10, os.cpu_count() or 1)
    return {"seq": ("1 thread", []), "neon": ("1 thread", ["--backend", "neon"]),
            "omp": (f"{t} threads, guided", omp_options(t, "guided")),
            "metal": ("all candidates on the GPU", ["--backend", "metal"]),
            "hybrid": (f"50 % GPU, CPU: OpenMP {t}", hybrid_options(0.5, threads=t))}


def problem_for(frame: FrameIn):
    """-> (snapshot, selected observer, observers the live server optimises for), or an HTTP error."""
    from core.profiles import PROFILE_PREFIX, profile_observer
    from core.server import observer_table, solver_observers
    from protocol.models import Snapshot
    try:
        snap = Snapshot.model_validate({**frame.snapshot, "session_id": None})
    except ValueError as e:
        raise HTTPException(422, f"invalid snapshot: {str(e)[:400]}")
    if len(snap.objects) > MAX_OBJECTS:
        raise HTTPException(413, f"more than {MAX_OBJECTS} objects")
    if not snap.objects:
        raise HTTPException(422, "the frame has no objects in view")
    table = observer_table()
    if snap.observer_id.startswith(PROFILE_PREFIX):
        if frame.profile is None:
            raise HTTPException(422, "this is a calibrated profile: its summary is required")
        try:
            obs = profile_observer(snap.observer_id[len(PROFILE_PREFIX):], frame.profile)
        except (KeyError, TypeError, ValueError):
            raise HTTPException(422, "unusable profile summary")
    else:
        obs = table.get(snap.observer_id)
        if obs is None:
            raise HTTPException(404, f"unknown observer_id {snap.observer_id}")
    return snap, obs, solver_observers(obs, table)


def describe(frame: FrameIn) -> dict:
    from core.server import LIVE_CFG
    from core.solver.problem import Problem, Scene, SolverConfig
    t0 = time.perf_counter()
    snap, obs, solving = problem_for(frame)
    pb = Problem(Scene.from_snapshot(snap), solving, SolverConfig(**LIVE_CFG))
    white = pb.scene.illum_xyz
    return dict(frame=snap.frame, observer_id=snap.observer_id, objects=len(snap.objects), E=int(pb.E),
                P=int(len(pb.pairs)), M=len(solving), distances_per_candidate=int(len(solving) * len(pb.pairs)),
                observer=obs.to_dict(), solver_observers=[o.to_dict() for o in solving],
                held_out_substitution=obs.split != "train",
                active_entries=int(pb.active.sum()), adaptation=white is not None,
                white_xyz=None if white is None else [float(v) for v in white],
                elapsed_ms=(time.perf_counter() - t0) * 1e3)


def build_case(frame: FrameIn):
    from native.harness import make_case
    from native.workloads import solver_batches
    snap, observer, solving = problem_for(frame)
    try:
        pb, seen = solver_batches(snap, solving)
    except ValueError as e:
        raise HTTPException(422, f"no workload for this frame: {e}")
    if not seen or not len(pb.pairs):
        raise HTTPException(422, "this frame has no colour pairs to compare")
    rgb = np.concatenate([pb.to_rgb(X) for X, _ in seen])
    ref = np.concatenate([d for _, d in seen])          # the unmodified solver's own distances: the Python reference
    case = make_case("live", "live", rgb, solving, pb.pairs, pb.scene.illum_xyz, ref)
    case.meta.update(observer=observer.to_dict(), solver_observers=[o.to_dict() for o in solving],
                     held_out_substitution=observer.split != "train")
    return case, len(seen)


def kernel_binary():
    """-> (path, backends in this build). Builds with the project's Makefile if needed."""
    from native import harness as H
    binary = H.build()
    names = H.run_binary(binary, "backends").stdout.split()
    return binary, [b for b in BACKENDS if b in names]


def timed(binary, workload, result_path, options, reps, checked_de00):
    """The timed process of one backend -> (stdout header, per-call stats). Raises if it cannot be trusted."""
    from bench.pagp_gpu import parse_bench
    from native import harness as H
    r = H.run_binary(binary, "bench", workload, result_path, "--warmup", 1, "--reps", reps, *options)
    if r.returncode:
        raise RuntimeError(f"timed run failed (exit {r.returncode}): {r.stderr.strip() or 'no message'}")
    head, calls = parse_bench(r.stdout)
    if head.get("unstable_repeats") != 0:
        found = head.get("unstable_repeats")
        raise RuntimeError("rejected: the timed repeats were not stable "
                           f"({'not reported' if found is None else int(found)} differing)")
    if H.read_result(result_path).tobytes() != checked_de00.tobytes():
        raise RuntimeError("rejected: the timed output differs from the output that passed the correctness check")
    if not calls:
        raise RuntimeError("timed run reported no calls")
    return head, calls


def run(request: RunIn, binary=None, available=None) -> dict:
    from bench.pagp_cpu import machine_state
    from native import harness as H
    from native.verify import against_sequential
    if binary is None:
        binary, available = kernel_binary()
    unknown = [b for b in request.backends if b not in BACKENDS]
    if unknown:
        raise HTTPException(422, f"unknown backend {unknown}")
    t0 = time.perf_counter()
    before = machine_state()
    case, batches = build_case(request)
    built_ms = (time.perf_counter() - t0) * 1e3
    work = WORK / uuid.uuid4().hex
    table, results = settings(), []
    try:
        try:
            seq = H.run_kernel(binary, case, work / "seq")
        except (RuntimeError, AssertionError, OSError) as e:
            raise HTTPException(500, f"the sequential reference run failed, so nothing could be checked: {str(e)[-300:]}")
        wanted = ["seq", *[b for b in BACKENDS[1:] if b in request.backends]]
        for name in wanted:
            label, options = table[name]
            row = dict(backend=name, setting=label, ok=False, error=None, correctness=None, median_ms=None,
                       p95_ms=None, samples=0, speedup=None, threads_used=None, threads_requested=None,
                       cpu_candidates=None, gpu_candidates=None, fallback_pairs=None, fallback_ms=None, gpu_ms=None,
                       timed_output_verified=False)
            if "--threads" in options:
                row["threads_requested"] = int(options[options.index("--threads") + 1])
            results.append(row)
            if name not in available:
                row["error"] = "not available in this build"
                continue
            try:
                info: dict = {}
                got = H.run_kernel(binary, case, work / name, options, info)
                python, vs = H.compare(case, *got), against_sequential(case, got, seq)
                gpu = name in GPU
                passed = python["failures"] == 0 and (vs["outside_tolerance_vs_seq"] == 0 if gpu else vs["bit_identical"])
                row.update(correctness=dict(
                    passed=passed, standard="tolerance" if gpu else "bit-identical",
                    bit_identical=vs["bit_identical"], max_diff_seq_de00=vs["max_diff_seq_de00"],
                    outside_tolerance_vs_seq=vs["outside_tolerance_vs_seq"], failures_vs_python=python["failures"]))
                if not passed:
                    row["error"] = "failed the correctness check: not timed"
                    continue
                head, calls = timed(binary, work / name / "live.workload.bin", work / name / "bench.bin", options,
                                    request.reps, got[0])
                ms = np.array([c["ns"] for c in calls]) / 1e6
                med = lambda key: float(np.median([c[key] for c in calls])) if key in calls[0] else None
                count = lambda key: None if med(key) is None else int(med(key))
                # what actually ran, as the timed process reported it
                split = {"metal": (0, int(case.ref_de00.shape[0])),
                         "hybrid": (count("cpu_candidates"), count("gpu_candidates"))}
                cpu_n, gpu_n = split.get(name, (int(case.ref_de00.shape[0]), 0))
                row.update(ok=True, samples=len(ms), median_ms=float(np.median(ms)), p95_ms=float(np.percentile(ms, 95)),
                           threads_used=int(head["threads_used"]), cpu_candidates=cpu_n, gpu_candidates=gpu_n,
                           fallback_pairs=count("fallback_pairs"), fallback_ms=med("fallback_ms"), gpu_ms=med("gpu_ms"),
                           timed_output_verified=True)
            except (RuntimeError, AssertionError, KeyError, IndexError, ValueError, OSError) as e:
                row["error"] = str(e)[-300:] or type(e).__name__
        digest = hashlib.sha256((work / "seq" / "live.workload.bin").read_bytes()).hexdigest()
    finally:
        shutil.rmtree(work, ignore_errors=True)
    base = results[0]["median_ms"]
    for row in results:
        if row["ok"] and base:
            row["speedup"] = base / row["median_ms"]
    B, M, P = case.ref_de00.shape
    after = machine_state()
    return dict(frame=request.snapshot.get("frame"), observer_id=request.snapshot.get("observer_id"),
                measured_at=time.strftime("%Y-%m-%d %H:%M:%S"), B=B, E=int(case.rgb.shape[1]), M=M, P=P,
                distances=int(case.ref_de00.size), batches=batches, workload_ms=built_ms,
                total_ms=(time.perf_counter() - t0) * 1e3, workload_sha256=digest, results=results,
                **{k: case.meta[k] for k in ("observer", "solver_observers", "held_out_substitution")},
                conditions=dict(low_power_mode=str(before.get("low_power_mode", "unknown")), power=before.get("power", ""),
                                load_before=before.get("loadavg"), load_after=after.get("loadavg")))


def kernel_processes() -> bool | None:
    """Is a native kernel process running on this machine? It can outlive a killed service, so a new service instance
    must look for it. None: could not tell."""
    try:
        code = subprocess.run(["pgrep", "-x", "pagp_kernel"], capture_output=True, timeout=3).returncode
    except (OSError, subprocess.SubprocessError):
        return None
    return {0: True, 1: False}.get(code)


def create_app() -> FastAPI:
    app = FastAPI(title="SemanticVision PAGP live (standalone)")
    app.add_middleware(CORSMiddleware, allow_origin_regex=LOCAL_ORIGIN, allow_methods=["*"], allow_headers=["*"])
    busy = threading.Lock()
    built: dict = {}
    working = [0]       # /describe and /run requests received and not yet answered (changed on the event loop only)

    @app.middleware("http")
    async def count_work(request: Request, call_next):
        if request.method != "POST":
            return await call_next(request)
        working[0] += 1
        try:
            return await call_next(request)
        finally:
            working[0] -= 1

    @app.middleware("http")
    async def local_pages_only(request: Request, call_next):
        import re
        origin = request.headers.get("origin")
        if origin and not re.fullmatch(LOCAL_ORIGIN, origin):
            return JSONResponse({"detail": "origin not allowed"}, status_code=403)
        return await call_next(request)

    build_lock = threading.Lock()       # one build at a time
    building = []                       # one entry per caller inside binary() that found nothing built

    def binary():
        """The built kernel, building it if there is none. Called only at startup and by /run, never by /status."""
        if "binary" not in built:
            building.append(None)
            try:
                with build_lock:
                    if "binary" not in built:
                        try:
                            path, names = kernel_binary()
                        except (RuntimeError, OSError) as e:
                            built["error"] = f"native kernel not built: {str(e)[-300:]}"
                            raise HTTPException(503, built["error"])
                        built.update(binary=path, backends=names)
                        built.pop("error", None)
            finally:
                building.pop()
        return built["binary"], built["backends"]

    app.state.build = binary

    def one_at_a_time(job):
        if not busy.acquire(blocking=False):
            raise HTTPException(409, "PAGP is busy with another request")
        try:
            return job()
        except HTTPException:
            raise
        except Exception as e:      # an unhandled error would reach the page without CORS headers, as "Failed to fetch"
            raise HTTPException(500, f"PAGP service error: {type(e).__name__}: {str(e)[-300:]}")
        finally:
            busy.release()

    @app.get("/activity")
    def activity():
        # fails closed: if the process list cannot be read, the service does not claim to be idle
        busy_now = working[0] > 0 or busy.locked() or bool(building) or kernel_processes() is not False
        return dict(service="pagp-live", version=API_VERSION, busy=busy_now)

    @app.get("/status")
    def status():
        from bench.pagp_cpu import machine_state
        # reports what a build has produced; it never starts one, so it cannot compile beside a running job
        available = built.get("backends", [])
        error = None if "binary" in built else built.get("error", "native kernel not built: no build has been run")
        state = machine_state()
        return dict(service="pagp-live", version=API_VERSION, available=available, build_error=error,
                    settings={k: v[0] for k, v in settings().items()},
                    low_power_mode=str(state.get("low_power_mode", "unknown")), power=state.get("power", ""))

    @app.post("/describe")
    def post_describe(frame: FrameIn):
        return one_at_a_time(lambda: describe(frame))

    @app.post("/run")
    def post_run(request: RunIn):
        return one_at_a_time(lambda: run(request, *binary()))

    return app


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="python -m bench.pagp_live")
    ap.add_argument("--port", type=int, default=PORT)
    port = ap.parse_args(argv).port
    # importing core.server builds its app object; keep this process away from the user's calibration profiles
    os.environ["SV_PROFILE_DB"] = ":memory:"
    import uvicorn
    app = create_app()
    try:                    # compile now, not during a viewer request (the viewer holds the solver while it waits)
        print("native backends:", " ".join(app.state.build()[1]), flush=True)
    except HTTPException as e:
        print(e.detail, flush=True)
    print(f"PAGP live service on http://127.0.0.1:{port} (Ctrl+C to stop)", flush=True)
    uvicorn.run(app, host="127.0.0.1", port=port, log_level="warning")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
