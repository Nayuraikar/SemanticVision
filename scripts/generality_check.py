"""Generality check: every GLB in the given folders, loaded headlessly as Explore does (no manifest, no labels).
Each file gets a fresh uvicorn (so call 1 is cold); the load/snapshot//correct steps run in
viewer/src/explore/generality.test.ts. One CSV row per file.

  .venv/bin/python scripts/generality_check.py <glb_root> [--dirs named other] [--only SUBSTR]

--only reruns some files and keeps the other rows already in the CSV. Observer default is a held-out protan preset."""
from __future__ import annotations
import argparse
import csv
import json
import os
import signal
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "extras" / "results" / "generality.csv"
LIMIT_S = 60
FIELDS = [
    "dir", "file", "load", "meshes_loaded", "meshes_skipped", "skip_reasons", "textured_meshes",
    "file_textured_materials", "file_textured_primitives", "file_clips", "mixer_clips", "pointer_tracks",
    "unsupported_channels", "animation_path", "extensions", "classes", "unknown_rate", "default_lighting", "spawn",
    "mesh_in_view", "mesh_in_view_after_reaim", "objects_in_view1", "objects_sent1", "snapshot1_ms", "snapshot2_ms",
    "correct1_ms", "tier1", "correct2_ms", "tier2", "changed1", "changed2",
    "pairs_reported1", "pairs_before1", "pairs_after1", "pairs_reported2", "pairs_before2", "pairs_after2",
    "lamp_reverted1", "lamp_reverted2", "flags1", "flags2", "observer", "first_crash", "warnings",
]


def animation_path(rec: dict) -> str:
    if "mixer_clips" not in rec:
        return "unknown"
    used = [n for n, k in (("AnimationMixer", "mixer_clips"), ("KHR_animation_pointer fallback", "pointer_tracks")) if rec[k]]
    return " + ".join(used) or "none"


def row(folder: str, name: str, rec: dict) -> dict:
    """harness record -> flat CSV row; anything never reached stays empty"""
    out = {k: rec.get(k, "") for k in FIELDS}
    skipped = rec.get("skipped")
    compact = lambda v: json.dumps(v, sort_keys=True, ensure_ascii=False)
    out.update(dir=folder, file=name, animation_path=animation_path(rec), first_crash=rec.get("crash", ""))
    if skipped is not None:
        out.update(meshes_skipped=sum(skipped.values()), skip_reasons=compact(skipped))
    for k in ("classes", "extensions", "flags1", "flags2", "warnings"):
        if k in rec:
            out[k] = compact(rec[k])
    for k in ("unknown_rate", "snapshot1_ms", "snapshot2_ms", "correct1_ms", "correct2_ms"):
        if isinstance(out[k], float):
            out[k] = round(out[k], 3 if k == "unknown_rate" else 1)
    return out


def free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def run_one(glb: Path, observer: str, tmp: Path) -> dict:
    port = free_port()
    api, out = f"http://127.0.0.1:{port}", tmp / f"{glb.stem}.json"
    env = {**os.environ, "SV_PROFILE_DB": str(tmp / "profiles.db"), "SV_GT_DIR": str(tmp / "gt")}
    log = (tmp / f"{glb.stem}.server.log").open("w")
    server = subprocess.Popen([sys.executable, "-m", "uvicorn", "core.server:app", "--port", str(port)],
                              cwd=ROOT, env=env, stdout=log, stderr=log)
    try:
        for _ in range(150):
            try:
                urllib.request.urlopen(f"{api}/health", timeout=1)
                break
            except OSError:
                if server.poll() is not None:
                    break
                time.sleep(0.2)
        else:
            return {"crash": "server: did not start in 30 s"}
        if server.poll() is not None:
            return {"crash": "server: exited at start"}
        env.update(SV_GEN_GLB=str(glb), SV_GEN_OUT=str(out), SV_GEN_API=api, SV_GEN_OBS=observer)
        proc = subprocess.Popen(["npx", "vitest", "run", "src/explore/generality.test.ts"], cwd=ROOT / "viewer", env=env,
                                stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, start_new_session=True)
        why = ""
        try:
            text, _ = proc.communicate(timeout=LIMIT_S - 2)
            if proc.returncode:
                why = f"harness exit {proc.returncode}: {text[-400:]}"
        except subprocess.TimeoutExpired:
            os.killpg(proc.pid, signal.SIGKILL)
            proc.communicate()
            why = f"over {LIMIT_S - 2} s, killed"
        rec = json.loads(out.read_text()) if out.exists() else {}
        if rec.get("stage") != "done" and "crash" not in rec:
            rec["crash"] = f"{rec.get('stage', 'harness')}: {why or 'ended early'}"
        return rec
    finally:
        server.terminate()
        try:
            server.wait(5)
        except subprocess.TimeoutExpired:
            server.kill()
        log.close()


def main(argv=None) -> Path:
    ap = argparse.ArgumentParser()
    ap.add_argument("glb_root", type=Path)
    ap.add_argument("--dirs", nargs="+", default=["named", "other"])
    ap.add_argument("--only", default="")
    ap.add_argument("--observer", default="he-0-000")
    ap.add_argument("--out", type=Path, default=OUT)
    args = ap.parse_args(argv)
    rows: dict[tuple, dict] = {}
    if args.only and args.out.exists():
        rows = {(r["dir"], r["file"]): r for r in csv.DictReader(args.out.open())}
    tmp = Path(tempfile.mkdtemp(prefix="sv_gen_"))
    args.out.parent.mkdir(parents=True, exist_ok=True)
    for folder in args.dirs:
        d = args.glb_root.expanduser() / folder
        if not d.is_dir():
            print(f"missing folder: {d}")
            continue
        for glb in sorted(d.rglob("*.glb")):
            if args.only not in glb.name:
                continue
            t0 = time.monotonic()
            r = row(folder, glb.name, run_one(glb.resolve(), args.observer, tmp))
            rows[(folder, glb.name)] = r
            with args.out.open("w", newline="") as f:
                w = csv.DictWriter(f, fieldnames=FIELDS)
                w.writeheader()
                w.writerows(rows[k] for k in sorted(rows))
            print(f"{time.monotonic() - t0:.1f}s " + " ".join(f"{k}={r[k]}" for k in FIELDS if r[k] != ""), flush=True)
    print(f"{args.out}  (logs: {tmp})")
    return args.out


if __name__ == "__main__":
    main()
