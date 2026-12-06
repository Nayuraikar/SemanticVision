"""Fault injection + detection/false-alarm evaluation for maskval, and v3_3 flip audit (read-only on captures).
Clean = v3_3 captures with ids flipped to match A (the D27-corrected orientation). Faults are injected into other clean captures, scratch dir only.
Tuning of maskval thresholds used DEV scenes g28-g30; this evaluation uses held-out scenes g31-g33 (and the full v3_3 set for the flip audit, which is descriptive)."""
import sys, json, shutil, pathlib, argparse, random, numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import maskval as mv
ROOT = pathlib.Path(__file__).resolve().parents[3]; V33 = ROOT / "docs/final_eval_v3/v3_3"
GLB = str(V33 / "scenes/out/{scene}/scene.glb")
FAULTS = ["flipped", "shifted", "swapped_ids", "missing_mask", "duplicate_ids", "wrong_visibility"]

def _visible(ids, names, min_area=400):
    return [k + 1 for k in range(len(names)) if (ids == k + 1).sum() >= min_area]

def inject(kind, A_dir, out_dir, rng, k_shift=8):
    """Copy capture A_dir (ids flipped to correct orientation) to out_dir with fault `kind`. Returns description."""
    out_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy(A_dir / "A.png", out_dir / "A.png"); shutil.copy(A_dir / "meta.json", out_dir / "meta.json")
    ids = np.load(A_dir / "ids.npy")[::-1].copy(); names = json.load(open(A_dir / "names.json")); vis = _visible(ids, names); info = {}
    if kind == "flipped": ids = ids[::-1].copy()
    elif kind == "shifted":
        dx, dy = rng.choice([(k_shift, 0), (-k_shift, 0), (0, k_shift), (0, -k_shift)]); s = np.zeros_like(ids)
        H, W = ids.shape; s[max(dy, 0):H + min(dy, 0), max(dx, 0):W + min(dx, 0)] = ids[max(-dy, 0):H + min(-dy, 0), max(-dx, 0):W + min(-dx, 0)]; ids = s; info = dict(dx=dx, dy=dy)
    elif kind == "swapped_ids":
        a, b = rng.sample(vis, 2); ma, mb = ids == a, ids == b; ids[ma] = b; ids[mb] = a; info = dict(a=names[a - 1], b=names[b - 1])
    elif kind == "missing_mask": pass   # ids.npy not written
    elif kind == "duplicate_ids":
        a, b = rng.sample(vis, 2); ids[ids == b] = a; names = list(names); names[b - 1] = names[a - 1]; info = dict(a=names[a - 1])
    elif kind == "wrong_visibility":
        if rng.random() < 0.5: a = rng.choice(vis); ids[ids == a] = 0; info = dict(erased=names[a - 1])
        else:
            H, W = ids.shape; a = rng.choice([k for k in range(1, len(names) + 1) if k not in vis] or vis); cy, cx = rng.randrange(60, H - 60), rng.randrange(60, W - 60)
            yy, xx = np.ogrid[:H, :W]; ids[(yy - cy) ** 2 + (xx - cx) ** 2 < 30 ** 2] = a; info = dict(painted=names[a - 1])
    if kind != "missing_mask": np.save(out_dir / "ids.npy", ids.astype(np.uint16))
    json.dump(names, open(out_dir / "names.json", "w")); return info

def captures(scenes):
    return sorted(d for s in scenes for d in V33.glob(f"data/captures/{s}/*/*/cam*") if (d / "ids.npy").exists())

def run(scratch, n=100, scenes=("g31", "g32", "g33"), seed=20261206, out_json=None):
    rng = random.Random(seed); caps = captures(scenes); rng.shuffle(caps)
    if len(caps) < 2 * n: raise SystemExit("not enough captures")
    clean_set, fault_pool = caps[:n], caps[n:]; shutil.rmtree(scratch, ignore_errors=True); rows = {"clean": []}
    for d in clean_set:
        r = mv.validate_capture(d, GLB.format(scene=next(x for x in d.parts if x in scenes)), flip_ids=True); rows["clean"].append(r["pass"])
    det = {}
    for kind in FAULTS:
        res = []
        for i, d in enumerate(fault_pool[:n]):
            sc = next(x for x in d.parts if x in scenes); o = scratch / kind / f"{i:03d}_{sc}" / d.parts[-1]; info = inject(kind, d, o, rng)
            r = mv.validate_capture(o, GLB.format(scene=sc), flip_ids=False); res.append(dict(src=str(d.relative_to(ROOT)), detected=not r["pass"], reasons=r["reasons"], info=info))
        det[kind] = res
    rep = dict(seed=seed, n_clean=len(rows["clean"]), false_alarm_rate=1 - float(np.mean(rows["clean"])), false_alarms=int(len(rows["clean"]) - sum(rows["clean"])),
               per_fault={k: dict(n=len(v), detected=sum(x["detected"] for x in v), detection_rate=float(np.mean([x["detected"] for x in v]))) for k, v in det.items()},
               params=mv.P, camera=mv.CAM, detail=det)
    if out_json: json.dump(rep, open(out_json, "w"), indent=1, default=str)
    return rep

def flip_audit(scenes=("g28", "g29", "g30", "g31", "g32", "g33"), out_json=None):
    """v3_3 captures, read-only: how many pass with ids as stored vs ids flipped."""
    out = {}
    for fl in (False, True):
        ok = tot = 0
        for d in captures(scenes):
            sc = next(x for x in d.parts if x in scenes); ok += mv.validate_capture(d, GLB.format(scene=sc), flip_ids=fl)["pass"]; tot += 1
        out["flip_applied" if fl else "as_stored"] = dict(passed=ok, total=tot)
    if out_json: json.dump(out, open(out_json, "w"), indent=1)
    return out

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--scratch", required=True); ap.add_argument("--out", required=True); ap.add_argument("--n", type=int, default=100); ap.add_argument("--skip-audit", action="store_true"); a = ap.parse_args()
    rep = run(pathlib.Path(a.scratch), a.n, out_json=a.out)
    print("clean", rep["n_clean"], "false alarms", rep["false_alarms"], f"FAR={rep['false_alarm_rate']:.3f}")
    for k, v in rep["per_fault"].items(): print(f"{k:18s} {v['detected']}/{v['n']}  DR={v['detection_rate']:.3f}")
    if not a.skip_audit: print(flip_audit(out_json=str(pathlib.Path(a.out).with_name("v3_3_flip_audit.json"))))
