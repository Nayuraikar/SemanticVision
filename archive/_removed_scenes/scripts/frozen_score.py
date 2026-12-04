#!/usr/bin/env python
"""Scores the frozen labeller pipeline (viewer/src/uploadScene/analysis.ts, as shipped) on junk GLBs against
reference/<name>.truth.json, with the mapping in docs/TRUTH_MAPPING.md.

    .venv/bin/python scripts/frozen_score.py run <dataset> [--reuse-server]   # browser; never opens a truth file
    .venv/bin/python scripts/frozen_score.py score <dataset>

run refuses to overwrite a scene's predictions: one run per scene. Headless Chromium, SwiftShader.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from collections import Counter, defaultdict
from contextlib import nullcontext
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "extras" / "results" / "frozen_score"
MAPPING = ROOT / "docs" / "TRUTH_MAPPING.md"
SCENES = ("scene11_restaurant_kitchen", "scene12_warehouse", "scene13_greenhouse_farm")

JS = """async () => {
  const { loadGLB } = await import('/src/uploadScene/GLBLoader.ts');
  const { analyseScene } = await import('/src/uploadScene/analysis.ts');
  const f = await import('/src/labeller/experiment/features.ts');
  const scene = await loadGLB(new File([await (await fetch('/__glb')).arrayBuffer()], 's.glb'));
  const start = performance.now();
  const got = await analyseScene(scene, scene.labels);
  const seconds = (performance.now() - start) / 1000;
  const coded = f.codedIds(scene);
  const clusters = f.clusterIds([...scene.meshes.values()].map(f.clusterKey));
  return { seconds, failure: got.failure, rows: [...scene.meshes.keys()].map((id, i) => {
    const l = got.updates[id] ?? scene.labels[id];
    return { id, cluster: clusters[i], coded: coded.has(id), class: l.class, role: l.role ?? null,
      source: l.source ?? null, rule: l.rule ?? null, confidence: l.confidence ?? null };
  }) };
}"""


def mapping(text: str) -> dict:
    """The class table of docs/TRUTH_MAPPING.md; "-" -> None (no class predicted)."""
    rows = text.split("| labeller class | truth class |")[1].split("\n\n")[0].splitlines()[2:]
    pairs = (tuple(c.strip() for c in r.strip("|").split("|")) for r in rows)
    return {a: None if b == "-" else b for a, b in pairs}


def share(a: int, b: int):
    return round(a / b, 3) if b else None


def join(pred: list[dict], truth: dict, table: dict) -> list[dict]:
    ids = {r["id"] for r in pred}
    if ids != set(truth):
        raise SystemExit(f"mesh/truth mismatch: {len(ids - set(truth))} meshes without truth, "
                         f"{len(set(truth) - ids)} truth entries without a mesh")
    return [dict(r, pclass=table.get(r["class"], "other"), t_role=truth[r["id"]]["role"],
                 t_class=truth[r["id"]]["class"], t_set=truth[r["id"]]["coded_set"]) for r in pred]


def hits(rows: list[dict]) -> int:
    return sum(r["role"] == r["t_role"] for r in rows)


def acc(rows: list[dict]) -> dict:
    covered = [r for r in rows if r["role"]]
    return dict(meshes=len(rows), with_role=len(covered), correct=hits(covered), accuracy=share(hits(covered), len(covered)))


def metrics(rows: list[dict]) -> dict:
    n = len(rows)
    covered = [r for r in rows if r["role"]]
    classed = [r for r in rows if r["pclass"]]
    right_class = sum(r["pclass"] == r["t_class"] for r in classed)
    majority, m = Counter(r["t_role"] for r in rows).most_common(1)[0]
    per_role = {}
    for role in sorted({r["t_role"] for r in rows} | {r["role"] for r in covered}):
        true = [r for r in rows if r["t_role"] == role]
        said = [r for r in rows if r["role"] == role]
        tp = hits(said)
        per_role[role] = dict(truth=len(true), predicted=len(said), tp=tp, missed=len(true) - tp,
                              false_positive=len(said) - tp, precision=share(tp, len(said)), recall=share(tp, len(true)),
                              missed_as=dict(Counter(r["role"] or "(none)" for r in true if r["role"] != role)),
                              false_from=dict(Counter(r["t_role"] for r in said if r["t_role"] != role)))
    lamps = [r for r in rows if r["t_class"] == "lamp"]
    sources = defaultdict(list)
    for r in rows:
        key = f"cue:{r['rule']}" if r["source"] == "cue" else r["source"] or "none"
        sources[key].append(r)
    confusions = Counter((r["t_role"], r["role"]) for r in covered if r["role"] != r["t_role"])
    return dict(
        meshes=n, role_correct=hits(covered), role_covered=len(covered), role_accuracy=share(hits(covered), len(covered)),
        role_coverage=share(len(covered), n), role_accuracy_all=share(hits(covered), n),
        classed=len(classed), class_share=share(len(classed), n), class_correct=right_class,
        class_accuracy=share(right_class, len(classed)),
        majority_role=majority, majority_correct=m, majority_accuracy=share(m, n), per_role=per_role,
        truth_class_lamp=dict(truth=len(lamps), as_status_indicator=sum(r["role"] == "status_indicator" for r in lamps),
                              class_lamp_predicted=sum(r["pclass"] == "lamp" for r in rows),
                              missed_as=dict(Counter(r["role"] or "(none)" for r in lamps if r["role"] != "status_indicator"))),
        sources={k: acc(v) for k, v in sorted(sources.items())},
        confusions=[[t, p, c] for (t, p), c in confusions.most_common()])


def coded_sets(rows: list[dict]) -> dict:
    """rows of ONE scene."""
    detected, truth = defaultdict(set), defaultdict(set)
    for r in rows:
        if r["coded"]:
            detected[r["cluster"]].add(r["id"])
        if r["t_set"]:
            truth[r["t_set"]].add(r["id"])
    by_id = {r["id"]: r for r in rows}
    match = exact = 0
    for members in detected.values():
        top = Counter(by_id[i]["t_set"] for i in members if by_id[i]["t_set"]).most_common(1)
        match += bool(top) and top[0][1] * 2 > len(members)
        exact += members in truth.values()
    member = [r for r in rows if r["t_set"]]
    marked = [r for r in rows if r["coded"]]
    return dict(truth_sets=len(truth), truth_members=len(member), members_found=sum(r["coded"] for r in member),
                marked=len(marked), marked_in_a_truth_set=sum(bool(r["t_set"]) for r in marked),
                detected_sets=len(detected), matching=match, exact=exact,
                truth_sets_touched=sum(any(by_id[i]["coded"] for i in s) for s in truth.values()))


def representatives(rows: list[dict]) -> dict:
    """rows of ONE scene. The representative of a cluster is its CLIP-sourced mesh."""
    copies = defaultdict(list)
    for r in rows:
        if r["source"] == "cluster-copy":
            copies[r["cluster"]].append(r)
    out = Counter()
    for rep in (r for r in rows if r["source"] == "clip"):
        mine = copies.get(rep["cluster"], [])
        wrong = rep["role"] != rep["t_role"]
        kind = "with_copies" if mine else "single"
        out[f"reps_{kind}"] += 1
        if not wrong:
            out[f"right_reps_{kind}"] += 1
            out["copies_of_right_reps"] += len(mine)
            out["wrong_copies_of_right_reps"] += sum(c["role"] != c["t_role"] for c in mine)
            continue
        out[f"wrong_reps_{kind}"] += 1
        out[f"wrong_reps_{kind}_{'wrong_role' if rep['role'] else 'unknown'}"] += 1
        out["copies_of_wrong_reps"] += len(mine)
        bad = sum(c["role"] != c["t_role"] for c in mine)
        out["inherited_error"] += bad
        out["inherited_wrong_role" if rep["role"] else "inherited_unknown"] += bad
    return dict(sorted(out.items()))


def run(args) -> None:
    from playwright.sync_api import sync_playwright
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import e2e_check as e2e
    from e3_eval import serve
    args.out.mkdir(parents=True, exist_ok=True)
    with nullcontext() if args.reuse_server else e2e.web_server(), sync_playwright() as pw:
        for scene in SCENES:
            path = args.out / f"{scene}_pred.json"
            if path.exists():
                raise SystemExit(f"{path} exists: one run per scene")
            glb = args.dataset / "heldout" / f"{scene}_junk.glb"
            context = pw.chromium.launch_persistent_context(str(ROOT / ".e2e-cache"), args=e2e.GL_ARGS, headless=True)
            try:
                page = context.new_page()
                page.route("**/__glb", serve(glb))
                page.goto(f"{e2e.WEB}/draco/", wait_until="domcontentloaded")
                got = page.evaluate(JS)
            finally:
                context.close()
            got["glb_sha256"] = hashlib.sha256(glb.read_bytes()).hexdigest()
            path.write_text(json.dumps(got, indent=1))
            print(scene, f"seconds={got['seconds']:.1f} failure={got['failure']} meshes={len(got['rows'])}", flush=True)


def score(args) -> None:
    text = MAPPING.read_text()
    table = mapping(text)
    result, pooled = {"mapping_sha256": hashlib.sha256(MAPPING.read_bytes()).hexdigest(), "scenes": {}}, []
    codes, reps = Counter(), Counter()
    for scene in SCENES:
        pred = json.loads((args.out / f"{scene}_pred.json").read_text())
        truth = json.loads((args.dataset / "reference" / f"{scene}.truth.json").read_text())
        rows = join(pred["rows"], truth, table)
        c, p = coded_sets(rows), representatives(rows)
        codes.update(c)
        reps.update(p)
        result["scenes"][scene] = dict(metrics(rows), coded=c, representatives=p, seconds=round(pred["seconds"], 1),
                                       failure=pred["failure"])
        pooled += rows
    result["pooled"] = dict(metrics(pooled), coded=dict(codes), representatives=dict(sorted(reps.items())))
    (args.out / "score.json").write_text(json.dumps(result, indent=1))
    for name, m in [*result["scenes"].items(), ("POOLED", result["pooled"])]:
        print(f"\n== {name}")
        for key, value in m.items():
            if key in ("per_role", "sources"):
                for k, v in value.items():
                    print(f"  {key[:6]} {k}: {v}")
            elif key == "confusions":
                print(f"  top5 confusions: {value[:5]}")
            else:
                print(f"  {key}: {value}")


def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("command", choices=["run", "score"])
    ap.add_argument("dataset", type=Path)
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument("--reuse-server", action="store_true")
    args = ap.parse_args(argv)
    (run if args.command == "run" else score)(args)


if __name__ == "__main__":
    main()
