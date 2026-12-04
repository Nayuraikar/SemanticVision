#!/usr/bin/env python
"""E3 crop labeller on junk GLBs in headless Chromium (SwiftShader), at the shipped batch size and at batch size 1.

    .venv/bin/python scripts/e3_eval.py <folder> --scenes scene08_supermarket ... [--out DIR]

Crops are rendered once and both passes classify the same pixels. Needs Playwright and port 5173 (--reuse-server takes a
vite server of this repo that is already there).
"""
import argparse
import csv
import sys
from contextlib import nullcontext
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import e2e_check as e2e

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "extras" / "results" / "e3_truthfix"
FIELDS = ["scene", "batch", "meshes", "scored", "excluded_no_truth", "class_accuracy", "unknown_rate", "role_accuracy",
          "top1_before_cutoff", "scored_with_score", "runtime_s", "crops", "changed_class_all", "changed_class_scored",
          "changed_top1_all", "truth_sha256"]

JS = """async (batchOne) => {
  const { loadGLB } = await import('/src/uploadScene/GLBLoader.ts');
  const { labelScene, BATCH } = await import('/src/labeller/CropLabeller.ts');
  const { createCropRenderer } = await import('/src/labeller/CropRenderer.ts');
  const { createClipClassifier } = await import('/src/labeller/classifier.ts');
  const { parseTruth, score, toCSV } = await import('/src/labeller/evaluate.ts');
  const file = async (u) => (await fetch(u)).arrayBuffer();
  const scene = await loadGLB(new File([await file('/__glb')], 's.glb'));
  const truth = parseTruth(new TextDecoder().decode(await file('/__labels')));
  const renderer = createCropRenderer(), clip = createClipClassifier(), made = new Map();
  const crops = { render: (m, v) => made.get(m) ?? (made.set(m, renderer.render(m, v)), made.get(m)), dispose() {} };
  const one = { classify: async (list) => { const out = []; for (const c of list) out.push((await clip.classify([c]))[0]); return out; } };
  const passes = {};
  for (const [size, classifier] of batchOne ? [[BATCH, clip], [1, one]] : [[BATCH, clip]]) {
    const start = performance.now();
    const proposals = await labelScene(scene, { crops, classifier });
    const report = score(proposals, truth, (performance.now() - start) / 1000);
    passes[size] = { report, csv: toCSV(report, '__SCENE__') };
  }
  renderer.dispose(); clip.dispose();
  return { batch: BATCH, passes };
}"""


def summarise(scene: str, batch: int, passes: dict, sha: str) -> list[dict]:
    """One row per pass; the change counts compare each pass with the shipped batch size, mesh by mesh."""
    base = {r["id"]: r for r in passes[str(batch)]["report"]["rows"]}
    top1 = lambda r: r["top"][0]["class"] if r["top"] else None
    rows = []
    for size, got in passes.items():
        rep = got["report"]
        scored = [r for r in rep["rows"] if r["truth"]]
        changed = [r for r in rep["rows"] if r["class"] != base[r["id"]]["class"]]
        rows.append(dict(
            scene=scene, batch=int(size), meshes=len(rep["rows"]), scored=rep["n"], excluded_no_truth=rep["noTruth"],
            class_accuracy=round(rep["classAccuracy"], 4), unknown_rate=round(rep["unknownRate"], 4),
            role_accuracy=round(rep["roleAccuracy"], 4),
            top1_before_cutoff=sum(top1(r) == r["truth"]["class"] for r in scored),
            scored_with_score=sum(bool(r["top"]) for r in scored), runtime_s=round(rep["runtimeS"], 1),
            crops=sum(r["via"] == "crop" for r in rep["rows"]), changed_class_all=len(changed),
            changed_class_scored=sum(bool(r["truth"]) for r in changed),
            changed_top1_all=sum(top1(r) != top1(base[r["id"]]) for r in rep["rows"]), truth_sha256=sha))
    return rows


def main(argv=None) -> None:
    import hashlib
    from playwright.sync_api import sync_playwright
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("folder", type=Path)
    ap.add_argument("--scenes", nargs="+", required=True)
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument("--reuse-server", action="store_true")
    ap.add_argument("--skip-batch-one", action="store_true")
    args = ap.parse_args(argv)
    args.out.mkdir(parents=True, exist_ok=True)
    sha = hashlib.sha256((ROOT / "viewer/src/labeller/truthMap.ts").read_bytes()).hexdigest()
    table = args.out / "summary.csv"
    with nullcontext() if args.reuse_server else e2e.web_server(), sync_playwright() as pw:
        for scene in args.scenes:
            context = pw.chromium.launch_persistent_context(str(ROOT / ".e2e-cache"), args=e2e.GL_ARGS, headless=True)
            try:
                page = context.new_page()
                for url, suffix in (("**/__glb", ".glb"), ("**/__labels", ".labels.json")):
                    path = args.folder / f"{scene}_junk{suffix}"
                    page.route(url, serve(path))
                page.goto(f"{e2e.WEB}/draco/", wait_until="domcontentloaded")
                got = page.evaluate(JS, not args.skip_batch_one)
            finally:
                context.close()
            for size, p in got["passes"].items():
                (args.out / f"{scene}_batch{size}.csv").write_text(p["csv"].replace("__SCENE__", f"{scene}_junk.glb"))
            old = [r for r in csv.DictReader(table.open()) if r["scene"] != scene] if table.exists() else []
            new = summarise(scene, got["batch"], got["passes"], sha)
            with table.open("w", newline="") as f:
                w = csv.DictWriter(f, fieldnames=FIELDS)
                w.writeheader()
                w.writerows(old + new)
            for r in new:
                print(" ".join(f"{k}={r[k]}" for k in FIELDS[:-1]), flush=True)


def serve(path: Path):
    def handle(route):
        route.fulfill(path=path)
    return handle


if __name__ == "__main__":
    main()
