"""The product flow in a real browser (headless Chromium, WebGL through SwiftShader), per scene: observer setup (typed
strong protan) -> upload -> analysis -> Explore -> first correction. Two passes per scene: "names" blocks the model
download (the page must say AI analysis is unavailable) and "ai" lets CLIP run. One CSV row per pass.

  PLAYWRIGHT_BROWSERS_PATH is set to <repo>/.playwright-browsers. Install once:
  PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python -m playwright install chromium
  .venv/bin/python scripts/e2e_check.py [GLB or folder ...] [--out CSV] [--modes names ai] [--shots DIR]
                                       [--snapshots DIR]
  .venv/bin/python scripts/e2e_check.py --report [--out CSV]

Default folder: ~/SemanticVision_glbs/named. Starts vite on port 5173 (core's CORS allows no other origin; the port must
be free) and, for EVERY pass, a new correction server with a temporary profile database: the solver reuses work from
earlier requests, so passes sharing one are not comparable. Browser requests to :8000 are redirected to it, so a server
already on :8000 is not used. No labels file is read or uploaded.
Rows already in the CSV with status ok are skipped and a call stops itself, so repeat it until it prints "complete".
SwiftShader renders on the CPU, so the app's reduce-motion and performance settings are on; timings are not product
timings. lit_y_ratio_* = area-weighted lit luminance, returned (reply) or handed to the renderer (applied) / original, over the
objects of the first Explore request. Not a score under any observer. One run each; the solver is wall-clock budgeted."""
from __future__ import annotations
import argparse
import csv
import json
import os
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from collections import Counter
from contextlib import contextmanager, nullcontext
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", str(ROOT / ".playwright-browsers"))

from core.perception import color as C
from core.solver.problem import LAMP_CLASSES, SAFETY_TAGS, Scene
from protocol.models import Overrides, Snapshot
from scripts import darkness_diagnosis as D, flat_diagnosis as F

OUT = ROOT / "extras" / "results" / "e2e_named_cold.csv"
DEFAULT_GLBS = Path("~/SemanticVision_glbs/named").expanduser()
SEVERITY, KIND = 1.0, "protan"
WEB, VITE_PORT = "http://localhost:5173", 5173
GL_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
MODEL_HOSTS = ("huggingface.co", "hf.co")
UNAVAILABLE = "AI analysis unavailable, using names and cue rules only"
ANALYSIS_MS, CORRECT_MS, STOP_S = 420_000, 90_000, 420.0
FIELDS = ["file", "mode", "status", "error", "meshes", "analysis_state", "unavailable_shown", "unknown_loader",
          "unknown_rate", "rows_name", "rows_clip", "analysis_s", "body_observer_id", "body_observer", "objects_sent",
          "sent_labelled", "sent_tagged", "safety_lamps", "table_classes", "changed_reply", "changed_applied", "lit_y_ratio_reply", "lit_y_ratio_applied",
          "correct_ms", "webgl", "explore_alert", "page_errors",
          "unclassed_rate", "rows_cue", "rows_copy", "analysis_stages"]
TABLE_JS = """() => [...document.querySelectorAll('tbody tr')].map(r => ({
  id: r.querySelector('th').textContent, cls: r.querySelector('input[aria-label^="class of"]').value,
  source: r.querySelector('[data-col="source"]').textContent,
  confidence: r.querySelector('[data-col="confidence"]').textContent }))"""


def files(paths: list[Path]) -> list[Path]:
    out = []
    for p in paths:
        p = p.expanduser()
        out += sorted(p.glob("*.glb")) if p.is_dir() else [p]
    missing = [str(p) for p in out if not p.is_file()]
    if missing or not out:
        raise SystemExit(f"no GLB at {missing or paths}")
    return [p.resolve() for p in out]


def unknown_rate(rows: list[dict], cue_counts: bool = True) -> float:
    """No class; with cue_counts, a row whose source is a cue has a role and is not unknown."""
    unknown = sum(r["cls"] in ("object", "unknown") and not (cue_counts and r.get("source", "").startswith("cue"))
                  for r in rows)
    return round(unknown / len(rows), 3) if rows else 0.0


def measure(snapshot: dict, overrides: dict) -> dict:
    """-> lit Y ratio and number of objects whose lit colour moved by dE00 > 1."""
    snap, ov = Snapshot.model_validate(snapshot), Overrides.model_validate(overrides)
    before, after = Scene.from_snapshot(snap).colors, Scene.from_snapshot(F.shown(snap, ov)).colors
    area = np.array([o.screen_area for o in snap.objects], float)
    y0, y1 = before @ D.YL, after @ D.YL
    moved = C.ciede2000(C.linear_to_lab(before), C.linear_to_lab(after)) > 1.0
    total = float((area * y0).sum())
    return {"ratio": round(float((area * y1).sum()) / total, 3) if total > 0 else "", "changed": int(moved.sum())}


def safety_lamps(snapshot: dict) -> int:
    return sum(o["class"] in LAMP_CLASSES and bool(set(SAFETY_TAGS) & set(o.get("task_tags", []))) for o in snapshot["objects"])


def free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def wait_for(url: str, proc: subprocess.Popen, log: Path, seconds: float = 60) -> None:
    end = time.time() + seconds
    while time.time() < end:
        if proc.poll() is not None:
            raise SystemExit(f"server for {url} exited:\n{log.read_text()[-2000:]}")
        try:
            urllib.request.urlopen(url, timeout=2)
            return
        except OSError:
            time.sleep(0.3)
    raise SystemExit(f"no answer from {url}")


@contextmanager
def server(name: str, cmd: list, cwd: Path, url: str):
    """One server process with a temporary profile database; stopped on exit."""
    with tempfile.TemporaryDirectory(prefix=f"sv_e2e_{name}_") as tmp:
        log = Path(tmp) / f"{name}.log"
        env = {**os.environ, "SV_PROFILE_DB": str(Path(tmp) / "profiles.sqlite"), "SV_GT_DIR": str(Path(tmp) / "gt")}
        proc = subprocess.Popen(cmd, cwd=cwd, env=env, stdout=log.open("w"), stderr=subprocess.STDOUT)
        try:
            wait_for(url, proc, log)
            yield
        finally:
            proc.terminate()
            try:
                proc.wait(10)
            except subprocess.TimeoutExpired:
                proc.kill()


@contextmanager
def web_server():
    with socket.socket() as s:
        if s.connect_ex(("localhost", VITE_PORT)) == 0:
            raise SystemExit(f"port {VITE_PORT} is in use: stop that server first")
    cmd = ["node", "node_modules/vite/bin/vite.js", "--port", str(VITE_PORT), "--strictPort"]
    with server("vite", cmd, ROOT / "viewer", WEB):
        yield


@contextmanager
def core_server():
    """-> the base URL of a NEW correction server. One per pass: the solver keeps state between requests."""
    port = free_port()
    cmd = [sys.executable, "-m", "uvicorn", "extras.profile_app:app", "--port", str(port)]
    with server("core", cmd, ROOT, f"http://127.0.0.1:{port}/health"):
        yield f"http://127.0.0.1:{port}"


def redirect_to(api: str):
    """A route handler of exactly one argument: Playwright hands a two-argument handler the request as the second."""
    def handle(route):
        route.continue_(url=route.request.url.replace("http://localhost:8000", api))
    return handle


def flow(context, api: str, glb: Path, mode: str, shots: Path | None, snapshots: Path | None = None) -> dict:
    row = {k: "" for k in FIELDS} | {"file": glb.name, "mode": mode, "status": "error"}
    page = context.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("addEventListener('sv:applied', e => { window.__applied ??= e.detail; });")
    step, began = "open", time.perf_counter()

    def at(name: str) -> str:
        print(f"  {glb.name} {mode}: {name} at {time.perf_counter() - began:.0f} s", flush=True)
        return name
    try:
        # a clean visitor: no saved observer, no saved upload (the browser's model cache is kept)
        page.goto(f"{WEB}/draco/", wait_until="domcontentloaded")
        page.evaluate("() => new Promise(done => { localStorage.clear();"
                      " localStorage.setItem('sv.prefs', JSON.stringify({ reduceMotion: true, performance: true }));"
                      " let left = 2; for (const n of ['sv-upload', 'sv-guided-cache']) { const r = indexedDB.deleteDatabase(n);"
                      " r.onsuccess = r.onerror = r.onblocked = () => { if (!--left) done(); }; } })")
        step = at("observer")
        page.goto(f"{WEB}/#/upload-scene")
        page.get_by_text("Set up your observer").wait_for(timeout=60_000)   # unreachable without a profile
        page.get_by_label("type", exact=True).select_option(KIND)
        page.get_by_label("severity", exact=True).fill(str(SEVERITY))
        page.get_by_role("button", name="Save and continue").click()
        page.get_by_role("link", name="upload a scene").click()
        step = at("upload")
        asked = time.perf_counter()
        page.get_by_label("GLB file").set_input_files(str(glb))
        status = page.locator('[data-testid="analysis"]:not([data-state="running"])')
        step = at("analysis")
        status.wait_for(timeout=ANALYSIS_MS)
        row["analysis_s"] = round(time.perf_counter() - asked, 1)
        row["analysis_state"] = status.get_attribute("data-state")
        text = status.inner_text()
        row["unavailable_shown"] = int(UNAVAILABLE in text and status.is_visible())
        if row["analysis_state"] == "failed":
            row["error"] = text[:300]
        row["unknown_loader"] = text.split("unknown ")[1].split(" before")[0] if "unknown " in text else ""
        table = page.evaluate(TABLE_JS)
        counts = Counter(r["cls"] for r in table)
        row["table_classes"] = " ".join(f"{k.replace(' ', '_')}:{v}" for k, v in counts.most_common())
        row.update(meshes=len(table), unknown_rate=unknown_rate(table),
                   rows_name=sum(r["source"] == "name" for r in table), rows_clip=sum(r["source"] == "clip" for r in table),
                   rows_cue=sum(r["source"].startswith("cue") for r in table),
                   rows_copy=sum(r["source"] == "cluster-copy" for r in table),
                   unclassed_rate=unknown_rate(table, cue_counts=False),
                   analysis_stages=" ".join(page.get_by_test_id("stage-times").inner_text().split()))
        if shots:
            page.screenshot(path=str(shots / f"{glb.stem}_{mode}_upload.png"))
        step = at("explore")
        with page.expect_response(lambda r: r.url.endswith("/correct"), timeout=CORRECT_MS) as got:
            page.get_by_role("button", name="Explore this scene").click()
        reply = got.value
        if not reply.ok:
            raise RuntimeError(f"/correct HTTP {reply.status}")
        sent, answer = reply.request.post_data_json, reply.json()
        timing = reply.request.timing
        row["correct_ms"] = round(timing["responseEnd"] if timing["responseEnd"] > 0 else timing["responseStart"])
        page.wait_for_function("() => window.__applied", timeout=30_000)
        applied = page.evaluate("() => window.__applied")
        if snapshots:      # input of scripts/scope_eval.py
            (snapshots / f"{glb.stem}_{mode}.json").write_text(json.dumps({"sent": sent, "unsteered": applied["unsteered"]}))
        row["body_observer_id"] = sent["observer_id"]
        stored = page.request.get(f"{api}/profiles/{sent['observer_id'].removeprefix('profile:')}").json()
        p = stored["summary"]
        row["body_observer"] = f"{p['dominant']} {p['params']['severity']['mean']}"
        full, shown = measure(sent, answer), measure(applied["snapshot"], applied["applied"])
        row.update(objects_sent=len(sent["objects"]), safety_lamps=safety_lamps(sent),
                   sent_labelled=sum(o["class"] not in ("object", "unknown") for o in sent["objects"]),
                   sent_tagged=sum(bool(o.get("task_tags")) for o in sent["objects"]),
                   changed_reply=full["changed"], lit_y_ratio_reply=full["ratio"],
                   changed_applied=shown["changed"], lit_y_ratio_applied=shown["ratio"])
        page.wait_for_timeout(1500)
        row["webgl"] = page.evaluate("() => { const g = document.createElement('canvas').getContext('webgl2');"
                                     " if (!g) return 'none'; const d = g.getExtension('WEBGL_debug_renderer_info');"
                                     " return String(g.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : g.RENDERER)); }")
        row["explore_alert"] = " | ".join(a.inner_text()[:150] for a in page.get_by_role("alert").all())
        if shots:
            page.screenshot(path=str(shots / f"{glb.stem}_{mode}_explore.png"))
        # with every mesh named, no model is needed, so even a blocked download ends "done"
        expected = "failed" if mode == "names" and row["rows_name"] != row["meshes"] else "done"
        if row["analysis_state"] != expected:
            raise RuntimeError(f"analysis ended '{row['analysis_state']}', expected '{expected}' ({row['error']})")
        if row["body_observer"] != f"{KIND} {SEVERITY}":
            raise RuntimeError(f"/correct observer resolves to {row['body_observer']}")
        if "failed to render" in row["explore_alert"]:
            raise RuntimeError("Explore did not render")
        row["status"] = "ok"
    except Exception as e:  # one scene's failure is a row, not the end of the run
        row["error"] = f"{step}: {type(e).__name__}: {str(e).splitlines()[0][:300]}"
        if shots:
            page.screenshot(path=str(shots / f"{glb.stem}_{mode}_failed.png"))
    finally:
        row["page_errors"] = " | ".join(errors)[:300]
        page.close()
    return row


def read(path: Path) -> dict:
    return {(r["file"], r["mode"]): r for r in csv.DictReader(path.open())} if path.exists() else {}


def report(rows: dict) -> list[str]:
    """One line per scene: names only -> with CLIP."""
    lines = []
    for name in sorted({f for f, _ in rows}):
        got = {m: rows.get((name, m), {}) for m in ("names", "ai")}
        pair = lambda k: " -> ".join(str(got[m].get(k, "")) or "-" for m in ("names", "ai"))
        lines.append(f"{name}: unknown {pair('unknown_rate')} | lit Y reply {pair('lit_y_ratio_reply')} | lit Y applied "
                     f"{pair('lit_y_ratio_applied')} | safety lamps {pair('safety_lamps')} | status {pair('status')}")
    return lines


def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("glbs", nargs="*", type=Path, default=[DEFAULT_GLBS])
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument("--modes", nargs="+", choices=("names", "ai"), default=["names", "ai"])
    ap.add_argument("--shots", type=Path)
    ap.add_argument("--snapshots", type=Path, help="save each pass's first Explore request here")
    ap.add_argument("--cache", type=Path, default=ROOT / ".e2e-cache", help="browser profile that keeps the model")
    ap.add_argument("--report", action="store_true")
    ap.add_argument("--reuse-server", action="store_true", help="use a vite server of this repo already on 5173")
    args = ap.parse_args(argv)
    rows = read(args.out)
    if not args.report:
        todo = [(g, m) for g in files(args.glbs) for m in args.modes if rows.get((g.name, m), {}).get("status") != "ok"]
        for folder in (args.shots, args.snapshots):
            if folder:
                folder.mkdir(parents=True, exist_ok=True)
        if todo:
            run(todo, rows, args)
    print("\n".join(report(rows)))


def run(todo, rows, args) -> None:
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        raise SystemExit("Playwright is not installed: the browser flow was not run")
    start, slowest = time.perf_counter(), 0.0
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with nullcontext() if args.reuse_server else web_server(), sync_playwright() as pw:
        for n, (glb, mode) in enumerate(todo):
            if n and time.perf_counter() - start + slowest > STOP_S:
                print(f"stopped with {len(todo) - n} passes left; run again")
                return
            t0 = time.perf_counter()
            options = dict(args=GL_ARGS, headless=True, viewport={"width": 1400, "height": 900})
            if mode == "ai":
                context = pw.chromium.launch_persistent_context(str(args.cache), **options)
                browser = None
            else:       # a fresh profile: no cached model can answer
                browser = pw.chromium.launch(args=GL_ARGS, headless=True)
                context = browser.new_context(viewport=options["viewport"])
                for host in MODEL_HOSTS:
                    context.route(f"**://{host}/**", lambda route: route.abort())
            try:
                with core_server() as api:
                    context.route("http://localhost:8000/**", redirect_to(api))
                    row = flow(context, api, glb, mode, args.shots, args.snapshots)
            finally:
                context.close()
                if browser:
                    browser.close()
            rows[(glb.name, mode)] = row
            with args.out.open("w", newline="") as f:
                w = csv.DictWriter(f, fieldnames=FIELDS)
                w.writeheader()
                w.writerows(rows[k] for k in sorted(rows))
            slowest = max(slowest, time.perf_counter() - t0)
            print(" ".join(f"{k}={row[k]}" for k in FIELDS if row[k] != ""), flush=True)
    print("complete")


if __name__ == "__main__":
    main()
