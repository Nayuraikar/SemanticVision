"""TEST ONLY: the real PAGP live service with faults injected into its real native runs, for the browser checks.
  .venv/bin/python -m bench.browser.pagp_fault_service <mode-file> [port]     (default port 8012)
The mode file is re-read on every run: none | timed | gate | reference | crash."""
import os
import struct
import subprocess
import sys
import time
from pathlib import Path

os.environ["SV_PROFILE_DB"] = ":memory:"

from bench import pagp_cpu, pagp_live as L      # noqa: E402
from native import harness as H                 # noqa: E402

MODE_FILE = Path(sys.argv[1])
real_binary, real_kernel, real_state = H.run_binary, H.run_kernel, pagp_cpu.machine_state


def mode():
    return MODE_FILE.read_text().strip() if MODE_FILE.exists() else "none"


def run_binary(binary, *args):
    a = [str(x) for x in args]
    r = real_binary(binary, *args)
    if mode() != "timed" or a[0] != "bench" or "--backend" not in a:
        return r
    backend = a[a.index("--backend") + 1]
    if backend == "neon":                       # the timed process writes a different first distance
        raw = bytearray(Path(a[2]).read_bytes())
        raw[24:32] = struct.pack("<d", 12345.0)
        Path(a[2]).write_bytes(raw)
    if backend == "omp":                        # the kernel reports unstable repeats
        return subprocess.CompletedProcess(a, 0, r.stdout.replace("unstable_repeats=0", "unstable_repeats=2"), "")
    if backend == "metal":                      # the timed process dies
        return subprocess.CompletedProcess(a, 1, "", "injected crash of the timed process")
    return r


def run_kernel(binary, case, workdir, options=(), info=None):
    if mode() == "reference" and not options:
        time.sleep(3)                           # long enough to close the panel during the run
        raise RuntimeError("live: injected failure of the sequential kernel")
    de00, lab = real_kernel(binary, case, workdir, options, info)
    if mode() == "gate" and "metal" in options:
        de00 = de00 + 1.0
    return de00, lab


def machine_state():
    if mode() == "crash" and sys._getframe(1).f_code.co_name == "run":
        raise ZeroDivisionError("injected unexpected error")
    return real_state()


H.run_binary, H.run_kernel, pagp_cpu.machine_state = run_binary, run_kernel, machine_state
raise SystemExit(L.main(["--port", sys.argv[2] if len(sys.argv) > 2 else "8012"]))
