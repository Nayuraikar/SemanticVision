"""Cell loading for Track B. A scene view = A image + id buffer + per-object medians for one scene x camera (A is observer independent).
Reads eval_v2/data first, then eval/data (read-only). Tier 1 = corrector's rule; naturalness = corrector's rule (paletteCorrectorEnhanced.ts)."""
import sys, pathlib, json, re, numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
import objects as _o
from objects import Cell, MIN_OBJ_PX, EMERGENCY, pairs_near
ROOTS = [ROOT / "eval_v2" / "data", ROOT / "eval" / "data"]
VEG = re.compile(r"plant|tree|grass|bush|hedge|foliage|leaf|leaves|shrub|lawn|flower|vegetation|palm", re.I)
LIGHT_ONLY = re.compile(r"sky|road|asphalt|street|ground|floor|pavement|sidewalk|walkway|path|lane|wall|building|roof|ceiling|house|facade|terrain|soil|dirt|concrete|rail|track|ballast|platform", re.I)
def corr_tier1(l):
    cls = l.get("noun") or l.get("class") or ""
    lamp = l.get("role") == "status_indicator" or (l.get("class") in ("light", "indicator") and any(t in ("signal", "hazard") for t in l.get("task_tags", [])))
    return bool(lamp or l.get("role") == "wayfinding" or EMERGENCY.search(cls))
def corr_nat(l):
    c = l.get("noun") or l.get("class") or ""
    return "veg" if VEG.search(c) else "light" if (LIGHT_ONLY.search(c) or l.get("role") == "surface_path") else "free"
def find_root(scene):
    for r in ROOTS:
        if (r / scene).exists(): return r
    raise FileNotFoundError(scene)
def load(scene, kind, sev, variant, cam):
    """eval Cell loaded from whichever root has it; tier1/nat overridden by the corrector's rules; eval-side values kept in tier1_eval"""
    for r in ROOTS:
        if (r / scene / f"{kind}{float(sev):g}" / variant / f"cam{cam}" / "meta.json").exists():
            _o.DATA = r; c = Cell(scene, kind, sev, variant, cam); c.root = r
            c.tier1_eval = c.tier1.copy(); c.tier1 = np.array([corr_tier1(l) for l in c.labels]); c.nat = np.array([corr_nat(l) for l in c.labels])
            return c
    raise FileNotFoundError((scene, kind, sev, variant, cam))
def avail(scene, kind, sev, variant):
    out = set()
    for r in ROOTS:
        d = r / scene / f"{kind}{float(sev):g}" / variant
        if d.exists(): out |= {int(p.name[3:]) for p in d.glob("cam*") if (p / "meta.json").exists()}
    return sorted(out)
def source_cell(scene, cam):
    """A-source for Track B: any captured variant of this scene/camera (A, ids and labels do not depend on observer or variant; lighting off, geometry original)"""
    for r in ROOTS:
        for p in sorted((r / scene).glob(f"*/*/cam{cam}/meta.json")) if (r / scene).exists() else []:
            kd, var = p.parents[2].name, p.parents[1].name
            if var.startswith("shipped"): continue
            m = re.match(r"(deutan|protan|tritan)([0-9.]+)$", kd)
            if m and float(m.group(2)) > 0: return load(scene, m.group(1), float(m.group(2)), var, cam)
    raise FileNotFoundError((scene, cam))
def cams_of(scene):
    cs = set()
    for r in ROOTS:
        if (r / scene).exists(): cs |= {int(p.parent.name[3:]) for p in (r / scene).glob("*/*/cam*/meta.json") if not p.parents[2].name.startswith("shipped") and not p.parents[1].name.startswith("shipped")}
    return sorted(cs)
