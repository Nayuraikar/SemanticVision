#!/usr/bin/env python
"""Experiment: mesh clusters, name-free cue rules (docs/CUE_RULES.md) and three CLIP views on cluster representatives.
Development scenes only. Headless Chromium, SwiftShader; one run per scene.

    .venv/bin/python scripts/cluster_cue_eval.py run <folder> --scenes <scene> ... [--sheets N]
    .venv/bin/python scripts/cluster_cue_eval.py report

run needs Playwright and port 5173 (--reuse-server takes a vite server of this repo that is already there). A scene already in the output folder is run again and overwritten.
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import struct
import sys
from collections import Counter
from contextlib import nullcontext
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "extras" / "results" / "cluster_cue"
VARIANTS = ("a", "b", "c")
METHODS = ("cue", *VARIANTS, *(f"cue+{v}" for v in VARIANTS), *(f"{v}+cue" for v in VARIANTS))
FIELDS = ["scene", "method", "meshes", "scored", "correct", "wrong", "unknown", "role_accuracy", "coverage_scored",
          "coverage_all"]
DEV = re.compile(r"scene(0[4-9]|10)_")

JS = """async (every) => {
  const { runScene } = await import('/src/labeller/experiment/run.ts');
  const glb = await (await fetch('/__glb')).arrayBuffer();
  return runScene(glb, await (await fetch('/__labels')).text(), every);
}"""


def predict(row: dict, method: str) -> str:
    """-> the role this method gives the mesh, "" if unlabelled; "x+y" falls back to y where x gives nothing."""
    for part in method.split("+"):
        role = row["cue_role" if part == "cue" else f"{part}_role"]
        if role:
            return role
    return ""


def score(rows: list[dict], method: str) -> dict:
    scored = [r for r in rows if r["truth_role"]]
    got = [(predict(r, method), r["truth_role"]) for r in scored]
    correct = sum(p == t for p, t in got)
    unknown = sum(not p for p, _ in got)
    labelled = len(got) - unknown
    share = lambda a, b: round(a / b, 4) if b else ""
    return dict(method=method, meshes=len(rows), scored=len(got), correct=correct, wrong=labelled - correct,
                unknown=unknown, role_accuracy=share(correct, labelled), coverage_scored=share(labelled, len(got)),
                coverage_all=share(sum(bool(predict(r, method)) for r in rows), len(rows)))


def cluster_stats(rows: list[dict]) -> dict:
    sizes = Counter(str(r["cluster"]) for r in rows)
    roles: dict[str, set] = {}
    for r in rows:
        if r["truth_role"]:
            roles.setdefault(str(r["cluster"]), set()).add(r["truth_role"])
    return dict(meshes=len(rows), clusters=len(sizes),
                share_in_3plus=round(sum(n for n in sizes.values() if n >= 3) / len(rows), 4),
                croppable=sum(int(r["croppable"]) for r in rows),
                scored_clusters=len(roles), mixed_role_clusters=sum(len(s) > 1 for s in roles.values()))


def glb_names(data: bytes) -> dict:
    """Animation clip and material names kept in the file: for reporting only."""
    size = struct.unpack("<I", data[12:16])[0]
    doc = json.loads(data[20:20 + size])
    out = {}
    for key in ("animations", "materials"):
        items = doc.get(key, [])
        names = Counter(x["name"] for x in items if x.get("name"))
        out[key] = dict(total=len(items), named=sum(names.values()), distinct=len(names), names=dict(sorted(names.items())))
    return out


def run(args) -> None:
    from playwright.sync_api import sync_playwright
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import e2e_check as e2e
    from e3_eval import serve
    bad = [s for s in args.scenes if not DEV.match(s)]
    if bad:
        raise SystemExit(f"development scenes 04-10 only, got {bad}")
    args.out.mkdir(parents=True, exist_ok=True)
    with nullcontext() if args.reuse_server else e2e.web_server(), sync_playwright() as pw:
        for scene in args.scenes:
            glb = args.folder / f"{scene}_junk.glb"
            context = pw.chromium.launch_persistent_context(str(ROOT / ".e2e-cache"), args=e2e.GL_ARGS, headless=True)
            try:
                page = context.new_page()
                page.route("**/__glb", serve(glb))
                page.route("**/__labels", serve(args.folder / f"{scene}_junk.labels.json"))
                page.goto(f"{e2e.WEB}/draco/", wait_until="domcontentloaded")
                got = page.evaluate(JS, args.sheets)
            finally:
                context.close()
            with (args.out / f"{scene}_meshes.csv").open("w", newline="") as f:
                w = csv.DictWriter(f, fieldnames=list(got["rows"][0]))
                w.writeheader()
                w.writerows(got["rows"])
            meta = dict(times=got["times"], unmatched=got["unmatched"], names=glb_names(glb.read_bytes()))
            (args.out / f"{scene}_meta.json").write_text(json.dumps(meta, indent=1))
            if args.sheets:
                import base64
                for v, urls in got["sheets"].items():
                    for i, url in enumerate(urls):
                        (args.sheet_dir / f"{scene}_{v}_{i}.png").write_bytes(base64.b64decode(url.split(",")[1]))
            print(scene, cluster_stats(got["rows"]), {v: {k: round(x, 1) for k, x in t.items()} for v, t in got["times"].items()},
                  flush=True)


def report(args) -> None:
    table, pooled = [], []
    for path in sorted(args.out.glob("*_meshes.csv")):
        scene = path.name.removesuffix("_meshes.csv")
        rows = list(csv.DictReader(path.open()))
        meta = json.loads((args.out / f"{scene}_meta.json").read_text())
        pooled += [dict(r, cluster=f"{scene}:{r['cluster']}") for r in rows]
        c = cluster_stats(rows)
        print(f"\n{scene}  " + " ".join(f"{k}={v}" for k, v in c.items()) + f" unmatched={meta['unmatched']}")
        for key, n in meta["names"].items():
            print(f"  {key}: total={n['total']} named={n['named']} distinct={n['distinct']}")
            if n["names"]:
                print("    " + ", ".join(f"{k} x{v}" for k, v in n["names"].items()))
        for m in METHODS:
            s = score(rows, m)
            table.append(dict(scene=scene, **s))
            print("  " + " ".join(f"{k}={s[k]}" for k in FIELDS[1:] if k in s))
        for v, t in meta["times"].items():
            reps = [r for r in rows if int(r["representative"]) and r["truth_role"]]
            s = score(reps, v)
            print(f"  {v}: render_s={t['render_s']:.1f} classify_s={t['classify_s']:.1f}; scored representatives only: "
                  f"correct={s['correct']} wrong={s['wrong']} unknown={s['unknown']}")
    print("\nALL " + " ".join(f"{k}={v}" for k, v in cluster_stats(pooled).items()))
    for m in METHODS:
        s = score(pooled, m)
        table.append(dict(scene="ALL", **s))
        print("  " + " ".join(f"{k}={s[k]}" for k in FIELDS[1:]))
    print("  scored truth classes:", dict(Counter(r["truth_class"] for r in pooled if r["truth_class"]).most_common()))
    print("  cue rule: correct/scored", {k: f"{sum(r['cue_role'] == r['truth_role'] for r in g)}/{len(g)}" for k, g in
          sorted(((k, [r for r in pooled if r["truth_role"] and r["cue_rule"] == k]) for k in
                  {r["cue_rule"] for r in pooled if r["cue_rule"]}), key=lambda x: int(x[0])) if g})
    with (args.out / "summary.csv").open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(table)


def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("command", choices=["run", "report"])
    ap.add_argument("folder", type=Path, nargs="?")
    ap.add_argument("--scenes", nargs="+", default=[])
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument("--sheets", type=int, default=0, help="save every N-th representative image to --sheet-dir")
    ap.add_argument("--sheet-dir", type=Path)
    ap.add_argument("--reuse-server", action="store_true")
    args = ap.parse_args(argv)
    (run if args.command == "run" else report)(args)


if __name__ == "__main__":
    main()
