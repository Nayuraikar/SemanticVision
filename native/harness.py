"""File format, the Python reference (unmodified core functions), running the binary, and comparison."""
from __future__ import annotations
import inspect
import os
import struct
import subprocess
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

from core.observers import Observer
from core.perception import color as C, cvd, distance as Dst
from native import tolerances as T

ROOT = Path(__file__).resolve().parent
BUILD = ROOT / "build"
BINARY = BUILD / "pagp_kernel"
NONE, MATRIX, BRETTEL = 0, 1, 2
_PERCEIVED = inspect.signature(Dst.perceived).parameters
L_A, F = float(_PERCEIVED["L_A"].default), float(_PERCEIVED["F"].default)   # the values the app uses


@dataclass
class Case:
    """One kernel workload with its expected outputs. rgb (B,E,3) linear; pairs (P,2); observers: Observer or None
    (None = no observer model); white_xyz None = no adaptation; ref_de00 (B,M,P); ref_lab (B,M,E,3)."""
    name: str
    source: str                       # "synthetic" | "captured"
    rgb: np.ndarray
    observers: list
    pairs: np.ndarray
    white_xyz: np.ndarray | None
    ref_de00: np.ndarray
    ref_lab: np.ndarray
    meta: dict = field(default_factory=dict)


def perceive_kw(obs: Observer | None, white_xyz) -> dict:
    kw = {} if obs is None else dict(obs.sim_kwargs())
    if white_xyz is not None:
        kw["illum_xyz"] = white_xyz
    return kw


def reference_lab(rgb, observers, white_xyz):
    """Perceived Lab (B,M,E,3) from core.perception, the calls Problem.distance_tensor makes."""
    B, E = rgb.shape[:2]
    out = [C.linear_to_lab(Dst.perceived(rgb.reshape(-1, 3), **perceive_kw(o, white_xyz))).reshape(B, E, 3)
           for o in observers]
    return np.stack(out, 1) if out else np.zeros((B, 0, E, 3))


def reference_de00(lab, pairs):
    i, j = pairs[:, 0], pairs[:, 1]
    return C.ciede2000(lab[:, :, i], lab[:, :, j])


def make_case(name, source, rgb, observers, pairs, white_xyz, ref_de00=None, **meta) -> Case:
    rgb = np.asarray(rgb, np.float64)
    pairs = np.asarray(pairs, np.int64).reshape(-1, 2)
    lab = reference_lab(rgb, observers, white_xyz)
    return Case(name, source, rgb, list(observers), pairs, None if white_xyz is None else np.asarray(white_xyz, float),
                reference_de00(lab, pairs) if ref_de00 is None else ref_de00, lab, meta)


# ---- binary format (native/README.md) ----
def _observer_bytes(o: Observer | None) -> bytes:
    """Resolve (model, kind, severity) into the kernel's parameters with core.perception.cvd."""
    model, blend, matrix, p1, p2, sep, sign1 = NONE, 1.0, np.zeros(9), np.zeros(9), np.zeros(9), np.zeros(3), 1.0
    if o is not None:
        if o.model == "machado":
            model, matrix = MATRIX, cvd.machado_matrix(o.kind, o.severity)
        elif o.model == "vienot":
            model, blend, matrix = MATRIX, o.severity, cvd.vienot_matrix(o.kind)
        elif o.model == "brettel":
            P1, P2, sep, sign1 = cvd.brettel_matrices(o.kind)
            model, blend, p1, p2 = BRETTEL, o.severity, P1, P2
        else:
            raise ValueError(f"unknown observer model {o.model}")
    values = np.concatenate([[blend], np.ravel(matrix), np.ravel(p1), np.ravel(p2), np.ravel(sep), [sign1]])
    return struct.pack("<II", model, 0) + values.astype("<f8").tobytes()


def pack_workload(rgb, observers, pairs, white_xyz, la=L_A, f=F) -> bytes:
    B, E = rgb.shape[:2]
    adapt = white_xyz is not None
    head = b"PAGPW001" + struct.pack("<6I", B, E, len(observers), len(pairs), int(adapt), 0)
    white = np.r_[white_xyz if adapt else np.zeros(3), la, f]
    return b"".join([head, white.astype("<f8").tobytes(), *map(_observer_bytes, observers),
                     np.asarray(pairs, "<u4").tobytes(), np.ascontiguousarray(rgb, "<f8").tobytes()])


def build(san: bool = False) -> Path:
    r = subprocess.run(["make", "-C", str(ROOT)] + (["SAN=1"] if san else []), capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(r.stdout + r.stderr)
    return BUILD / ("pagp_kernel_san" if san else "pagp_kernel")


def run_binary(binary, *args):
    return subprocess.run([str(binary), *map(str, args)], capture_output=True, text=True,
                          env={**os.environ, "UBSAN_OPTIONS": "print_stacktrace=1"})


THREAD_COUNTS = (1, 2, 4, 6, 8, 10)


def omp_options(threads, schedule="static", min_parallel=None):
    out = ["--backend", "omp", "--threads", str(threads), "--schedule", schedule]
    return out if min_parallel is None else out + ["--min-parallel", str(min_parallel)]


def verification_configs():
    """name -> backend options. OpenMP is FORCED parallel (--min-parallel 0) so small cases cannot pass by running on
    one thread; '-threshold' keeps the default serial cut-off; 'dynamic' (chunk 1) is there to vary interleavings."""
    configs = {"seq": [], "neon": ["--backend", "neon"]}
    configs |= {f"omp{t}-static": omp_options(t, min_parallel=0) for t in THREAD_COUNTS}
    configs |= {f"omp{t}-guided": omp_options(t, "guided", 0) for t in (4, 10)}
    configs |= {"omp10-dynamic": omp_options(10, "dynamic", 0), "omp10-threshold": omp_options(10)}
    return configs


HYBRID_FRACTIONS = (0.0, 0.25, 0.5, 0.75, 0.9, 1.0)


def hybrid_options(fraction, cpu="omp", threads=10, min_gpu=None, schedule="guided"):
    out = ["--backend", "hybrid", "--gpu-fraction", repr(float(fraction)), "--hybrid-cpu", cpu]
    if cpu == "omp":
        out += ["--threads", str(threads), "--schedule", schedule]
    return out if min_gpu is None else out + ["--min-gpu", str(min_gpu)]


def gpu_configs():
    """name -> options for the GPU paths. These are NOT expected to be bit-identical to sequential as a whole."""
    configs = {"metal": ["--backend", "metal"]}
    configs |= {f"hybrid-omp-{int(f * 100):03d}": hybrid_options(f) for f in HYBRID_FRACTIONS}
    configs |= {"hybrid-neon-050": hybrid_options(0.5, "neon"), "hybrid-seq-050": hybrid_options(0.5, "seq")}
    return configs


def gpu_candidates(fraction: float, candidates: int) -> int:
    """The split kernel_hybrid.cpp makes: llround (halves away from zero), unlike Python's round."""
    return min(int(np.floor(fraction * candidates + 0.5)), candidates)


def has_gpu(binary) -> bool:
    return " metal" in run_binary(binary, "backends").stdout


def parse_stats(text: str) -> dict:
    """The key=value tokens of the CLI's output (numbers only)."""
    out = {}
    for token in text.split():
        key, eq, value = token.partition("=")
        if eq:
            try:
                out[key] = float(value)
            except ValueError:
                pass
    return out


def read_result(path) -> np.ndarray:
    raw = Path(path).read_bytes()
    assert raw[:8] == b"PAGPD001"
    B, M, P, _ = struct.unpack_from("<4I", raw, 8)
    return np.frombuffer(raw, "<f8", offset=24).reshape(B, M, P)


def run_kernel(binary, case: Case, workdir: Path, options=(), info: dict | None = None):
    """-> (de00 (B,M,P), perceived lab (B,M,E,3)) computed by the C++ executable with the given backend options.
    info (out): every numeric key=value the executable printed (threads_used, and the GPU stage times)."""
    workdir.mkdir(parents=True, exist_ok=True)
    w, d, lab = (workdir / f"{case.name}.{ext}" for ext in ("workload.bin", "result.bin", "lab.bin"))
    w.write_bytes(pack_workload(case.rgb, case.observers, case.pairs, case.white_xyz))
    r = run_binary(binary, "run", w, d, "--lab", lab, *options)
    if r.returncode:
        raise RuntimeError(f"{case.name}: {r.stderr}")
    if info is not None:
        info.update(parse_stats(r.stdout))
        info["threads_used"] = int(info["threads_used"])
    raw = d.read_bytes()
    assert raw[:8] == b"PAGPD001"
    B, M, P, _ = struct.unpack_from("<4I", raw, 8)
    assert (B, M, P) == case.ref_de00.shape, ((B, M, P), case.ref_de00.shape)
    return (np.frombuffer(raw, "<f8", offset=24).reshape(B, M, P),
            np.fromfile(lab, "<f8").reshape(case.ref_lab.shape))


def compare(case: Case, de00, lab) -> dict:
    """Errors against the tolerances of native/tolerances.py. 'near neutral' is decided from the REFERENCE colours."""
    err = np.abs(de00 - case.ref_de00)
    grey = np.hypot(case.ref_lab[..., 1], case.ref_lab[..., 2]) < T.NEAR_NEUTRAL_CHROMA          # (B,M,E)
    near = grey[:, :, case.pairs[:, 0]] | grey[:, :, case.pairs[:, 1]]
    top = lambda x: float(x.max()) if x.size else 0.0
    fail = int((err[~near] > T.DE00).sum() + (err[near] > T.DE00_NEAR_NEUTRAL).sum() + (~np.isfinite(de00)).sum())
    lab_err = np.abs(lab - case.ref_lab)
    return dict(case=case.name, source=case.source, B=case.ref_de00.shape[0], E=case.rgb.shape[1],
                M=case.ref_de00.shape[1], P=case.ref_de00.shape[2], distances=int(err.size),
                near_neutral=int(near.sum()), max_err_general=top(err[~near]), max_err_near_neutral=top(err[near]),
                max_err_lab=top(lab_err), failures=fail + int((lab_err > T.LAB).sum()))
