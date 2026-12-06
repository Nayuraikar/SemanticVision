"""Dataset/code hash manifest -> config/manifest.json (sha256 per file; capture folders hashed over (relative path, size, sha256))."""
import hashlib, json, pathlib, sys
R = pathlib.Path(__file__).resolve().parents[3]
def h(p):
    m = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): m.update(b)
    return m.hexdigest()
def tree(p, pat="*"):
    m = hashlib.sha256(); n = 0
    for q in sorted(p.rglob(pat)):
        if q.is_file(): m.update(f"{q.relative_to(p)}:{q.stat().st_size}:{h(q)}".encode()); n += 1
    return dict(files=n, sha256=m.hexdigest())
out = dict(rows={}, captures={}, code={})
V4 = R / "docs/final_eval_v4/data/rescored"
out["rows"]["v33_rescored"] = tree(V4 / "v33/rows"); out["rows"]["v32_rescored"] = tree(V4 / "v32/rows"); out["rows"]["v3_rescored"] = tree(V4 / "v3/rows")
cap = R / "docs/final_eval_v3/v3_3/data/captures"
for s in ["g28", "g29", "g30", "g31", "g32", "g33"]:
    out["captures"][s] = tree(cap / s)
for f in ["eval_v2/results/best_params.json", "eval_v2/methods/b1.py", "eval_v2/methods/b6.py", "eval_v2/methods/common.py", "eval_v2/constraints.py", "eval_v2/metrics2.py", "eval_v2/run_eval.py", "eval_v2/ablate_port.py", "eval_v2/ablate.py",
          "docs/final_eval_v3/code/baselines_v3.py", "docs/final_eval_v3/code/sims_v3.py", "docs/final_eval_v3/v3_3/code/run_v33.py", "docs/final_eval_v4/code/fliploader.py", "docs/final_eval_v3/v3_3/PREREG_V3_3.md",
          "docs/final_eval_v5/quick3/quick3.py"]:
    p = R / f; out["code"][f] = h(p) if p.exists() else "MISSING"
json.dump(out, open(pathlib.Path(__file__).resolve().parents[1] / "config/manifest.json", "w"), indent=1); print(json.dumps(out)[:600])
