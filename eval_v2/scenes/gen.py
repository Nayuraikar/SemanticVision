"""Deterministic SYNTHETIC scene generator (repo scene format: scene.glb + labels.json + manifest.json). Master seed 20261203; scene i uses 20261203+i.
Each scene: ground, floor/walls (Tier 2 'light' class), Tier-1 objects (lit/dim signal lamps, signs, emergency items) and deliberately confusable Tier-2 colour pairs placed adjacent.
Confusable pairs: rejection-sampled so typical dE00 in [12,30] and simulated dE00 < 7 under >= 1 of M1/M2-type dichromat simulation at severity 0.7.
usage: gen.py [--out DIR]   (writes DIR/<id>/..., DIR/scenes.json)"""
import json, struct, math, sys, pathlib
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / "eval"))
MASTER = 20261203
import colour
from observers import m1_apply, m2_apply
from colours import de00, lin as srgb8_to_lin

THEMES = {  # theme: (floor class/colour, wall?, pairable Tier-2 classes (class, role, dims), fixed Tier-1 kinds)
 "traffic":   dict(floor=("road", "surface_path", "#3b3d40"), classes=[("car", "agent", (1.9, 1.2, 4.0)), ("bus", "agent", (2.5, 2.6, 8.0)), ("van", "agent", (2.0, 1.8, 4.5)), ("building", "structure_decor", (4, 5, 4)), ("tree", "structure_decor", (1.6, 3.0, 1.6))], t1=["traffic light", "sign", "sign"]),
 "rail_yard": dict(floor=("ballast", "surface_path", "#5b5750"), classes=[("wagon", "structure_decor", (2.8, 2.6, 8.0)), ("container", "structure_decor", (2.4, 2.6, 6.0)), ("shed", "structure_decor", (4, 3.5, 5)), ("tree", "structure_decor", (1.6, 3.0, 1.6)), ("locomotive", "agent", (2.8, 3.8, 9.0))], t1=["signal", "signal", "sign"]),
 "ward":      dict(floor=("floor", "surface_path", "#c9c5b8"), walls=True, classes=[("bed", "interactive", (1.0, 0.6, 2.0)), ("curtain", "structure_decor", (1.8, 2.0, 0.08)), ("cabinet", "structure_decor", (0.9, 1.6, 0.5)), ("chair", "interactive", (0.6, 0.9, 0.6)), ("trolley", "interactive", (0.8, 1.0, 0.6))], t1=["status lamp", "status lamp", "fire extinguisher", "exit sign"]),
 "warehouse": dict(floor=("floor", "surface_path", "#8a8780"), walls=True, classes=[("crate", "interactive", (1.2, 1.2, 1.2)), ("pallet", "interactive", (1.2, 0.8, 1.0)), ("shelf", "structure_decor", (2.4, 3.0, 0.8)), ("barrel", "interactive", (0.8, 1.1, 0.8)), ("forklift", "agent", (1.3, 2.1, 2.6))], t1=["status lamp", "alarm", "exit sign"]),
 "kitchen":   dict(floor=("floor", "surface_path", "#b8b4aa"), walls=True, classes=[("counter", "structure_decor", (2.0, 0.9, 0.7)), ("fridge", "structure_decor", (0.8, 1.9, 0.7)), ("vegetable crate", "interactive", (0.6, 0.35, 0.4)), ("pot", "interactive", (0.4, 0.3, 0.4)), ("tray", "interactive", (0.6, 0.05, 0.4))], t1=["indicator", "indicator", "fire extinguisher"]),
 "control_room": dict(floor=("floor", "surface_path", "#6b6f73"), walls=True, classes=[("desk", "structure_decor", (1.6, 0.75, 0.8)), ("cabinet", "structure_decor", (0.8, 2.0, 0.6)), ("chair", "interactive", (0.6, 0.9, 0.6)), ("rack", "structure_decor", (0.7, 2.0, 0.9)), ("console", "interactive", (1.4, 1.0, 0.8))], t1=["status lamp", "status lamp", "indicator", "alarm"]),
 "parking":   dict(floor=("asphalt", "surface_path", "#46484b"), classes=[("car", "agent", (1.9, 1.3, 4.3)), ("van", "agent", (2.0, 1.9, 4.8)), ("barrier", "hazard", (2.0, 0.9, 0.2)), ("bin", "structure_decor", (0.5, 0.9, 0.5)), ("kiosk", "structure_decor", (1.4, 2.2, 1.4))], t1=["traffic light", "sign", "sign"]),
 "construction": dict(floor=("ground", "surface_path", "#7a6a55"), classes=[("barrier", "hazard", (2.0, 1.0, 0.25)), ("cone", "hazard", (0.4, 0.7, 0.4)), ("excavator", "agent", (2.4, 2.6, 5.0)), ("site container", "structure_decor", (2.4, 2.6, 6.0)), ("tree", "structure_decor", (1.6, 3.0, 1.6))], t1=["signal", "sign", "sign", "alarm"]),
 "park":      dict(floor=("grass", "surface_path", "#4f7a3a"), classes=[("tree", "structure_decor", (1.8, 3.2, 1.8)), ("bush", "structure_decor", (1.2, 1.0, 1.2)), ("flower bed", "structure_decor", (2.0, 0.3, 1.0)), ("bench", "interactive", (1.6, 0.5, 0.5)), ("kiosk", "structure_decor", (1.6, 2.2, 1.6))], t1=["sign", "sign", "street lamp"]),
 "apron":     dict(floor=("apron", "surface_path", "#6e7074"), classes=[("aircraft", "agent", (3.0, 3.0, 9.0)), ("tug", "agent", (1.6, 1.5, 3.0)), ("baggage cart", "agent", (1.4, 1.2, 2.6)), ("container", "interactive", (1.5, 1.6, 1.5)), ("cone", "hazard", (0.4, 0.7, 0.4))], t1=["signal", "sign", "beacon"]),
}
SPEC = [("g01", "traffic"), ("g02", "rail_yard"), ("g03", "ward"), ("g04", "warehouse"), ("g05", "kitchen"), ("g06", "control_room"), ("g07", "parking"),
        ("g08", "construction"), ("g09", "park"), ("g10", "apron"), ("g11", "traffic"), ("g12", "ward"), ("g13", "warehouse"), ("g14", "rail_yard"), ("g15", "control_room")]
SPLIT = {**{k: "dev" for k in ["g01", "g02", "g03", "g04", "g05", "g06", "g07"]}, **{k: "val" for k in ["g08", "g09", "g10", "g11"]}, **{k: "test" for k in ["g12", "g13", "g14", "g15"]}}

# ---------- geometry ----------
class G:
    def __init__(s, p, n, i): s.p, s.n, s.i = p, n, i
    def at(s, t): return G(s.p + np.asarray(t, float), s.n, s.i)
def box(sx, sy, sz, base=True):
    hx, hy, hz = sx / 2, sy / 2, sz / 2; P, N, I = [], [], []
    for ax, sg in ((0, 1), (0, -1), (1, 1), (1, -1), (2, 1), (2, -1)):
        u, v = [a for a in range(3) if a != ax]; nrm = np.zeros(3); nrm[ax] = sg; b = len(P)
        for du, dv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            p = np.zeros(3); p[ax] = sg * (hx, hy, hz)[ax]; p[u] = du * (hx, hy, hz)[u]; p[v] = dv * (hx, hy, hz)[v]; P.append(p); N.append(nrm)
        I += [[b, b + 1, b + 2], [b, b + 2, b + 3]] if (sg > 0) == (ax != 1) else [[b, b + 2, b + 1], [b, b + 3, b + 2]]
    g = G(np.array(P), np.array(N), np.array(I))
    # fix winding by normal
    a, b_, c = g.p[g.i[:, 0]], g.p[g.i[:, 1]], g.p[g.i[:, 2]]; fl = (np.cross(b_ - a, c - a) * g.n[g.i[:, 0]]).sum(1) < 0; g.i[fl] = g.i[fl][:, ::-1]
    return g.at((0, hy, 0)) if base else g
def cyl(r, h, seg=20):
    th = np.linspace(0, 2 * np.pi, seg, endpoint=False); cs, sn = np.cos(th), np.sin(th)
    P = np.vstack([np.c_[r * cs, np.zeros(seg), r * sn], np.c_[r * cs, np.full(seg, h), r * sn], [[0, 0, 0], [0, h, 0]]])
    N = np.vstack([np.c_[cs, np.zeros(seg), sn]] * 2 + [[[0, -1, 0], [0, 1, 0]]]); I = []
    for k in range(seg):
        k2 = (k + 1) % seg; I += [[k, k2, seg + k], [k2, seg + k2, seg + k], [2 * seg, k2, k], [2 * seg + 1, seg + k, seg + k2]]
    g = G(P, N, np.array(I)); a, b_, c = g.p[g.i[:, 0]], g.p[g.i[:, 1]], g.p[g.i[:, 2]]
    # caps use dedicated vertices with sideways normals: acceptable for flat-shaded eval scenes
    fl = (np.cross(b_ - a, c - a) * g.n[g.i[:, 0]]).sum(1) < 0; g.i[fl] = g.i[fl][:, ::-1]; return g

def hex_(rgb8): return "#%02x%02x%02x" % tuple(int(v) for v in rgb8)
def lin_of(h): return srgb8_to_lin(np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)])).round(4).tolist()

# ---------- confusable colour pairs ----------
def confusable_pair(rng, kind, veg=False):
    """returns two sRGB8 colours: typical dE00 in [12,30], simulated (sev 0.7, M1 or M2 type) dE00 < 7. veg: both stay green/yellow hue (naturalness)"""
    for _ in range(4000):
        c1 = rng.integers(40, 235, 3) if not veg else np.array([rng.integers(40, 120), rng.integers(100, 190), rng.integers(30, 90)])
        c2 = np.clip(c1 + rng.integers(-60, 61, 3), 20, 245)
        if veg and not (c2[1] > c2[0] and c2[1] > c2[2]): continue
        l1, l2 = srgb8_to_lin(c1), srgb8_to_lin(c2); t = float(de00(l1, l2))
        if not 12 <= t <= 30: continue
        s = float(de00(m1_apply(l1, kind, 0.7), m1_apply(l2, kind, 0.7)))
        if s < 7: return c1, c2, t, s
    raise RuntimeError("no confusable pair found")

def build(sid, theme, idx):
    rng = np.random.default_rng(MASTER + idx); T = THEMES[theme]; meshes = []; labels = {}; mats = {}; pairs = []
    def add(name, g, hexc, lab, emis=None, rough=0.7):
        assert name not in labels and name not in {m[0] for m in meshes}
        mats[name] = (lin_of(hexc), rough, emis); meshes.append((name, g, name))
        if lab: labels[name] = lab
    fc, fr, fcol = T["floor"]; W, D = 16.0, 12.0
    add("ground_plane", box(W + 1, 0.2, D + 1).at((0, -0.2, 0)), "#7d8a72" if theme in ("park", "traffic", "parking") else "#6e6a64", None)
    add("floor_main", box(W, 0.06, D).at((0, 0, 0)), fcol, dict(**{"class": fc, "role": fr}))
    if T.get("walls"):
        add("wall_back", box(W, 3.2, 0.2).at((0, 0, -D / 2)), "#d8d4c8", {"class": "wall", "role": "structure_decor"})
        add("wall_left", box(0.2, 3.2, D).at((-W / 2, 0, 0)), "#cfcbc0", {"class": "wall", "role": "structure_decor"})
    # confusable pairs: slots in two rows
    n_pairs = 5; kinds = ["deutan", "protan", "tritan", "deutan", "protan"]; pi = 0
    for p in range(n_pairs):
        cls, role, dims = T["classes"][p % len(T["classes"])]; veg = cls in ("tree", "bush", "flower bed")
        c1, c2, typ, sim = confusable_pair(rng, kinds[p], veg=veg)
        row = p % 2; x0 = -W / 2 + 1.6 + (p // 2) * 5.0 + rng.uniform(-0.1, 0.1); z0 = -D / 2 + 2.4 + row * 3.6 + rng.uniform(-0.1, 0.1)
        names = []
        for q, c in enumerate((c1, c2)):
            nm = f"{cls.replace(' ', '_')}_{p + 1}{'ab'[q]}"; sx, sy, sz = min(dims[0], 1.9), min(dims[1], 1.8), min(dims[2], 1.9)
            g = (cyl(sx / 2, sy) if cls in ("tree", "barrel", "pot", "cone") else box(sx, sy, sz))
            add(nm, g.at((x0 + q * (sx + 0.15), 0.03, z0)), hex_(c), {"class": cls, "role": role, **({"task_tags": ["hazard"]} if role == "hazard" else {})}); names.append(nm)
        pairs.append(dict(a=names[0], b=names[1], kind=kinds[p], typ_dE00=round(typ, 2), sim_dE00_M1_0p7=round(sim, 2), cls=cls))
    # Tier-1 objects
    for k, t1 in enumerate(T["t1"]):
        x = -W / 2 + 2.0 + k * 3.6; z = D / 2 - 1.4
        if t1 in ("traffic light", "signal", "status lamp", "indicator", "beacon", "street lamp"):
            housing = ("signal_housing", "structure_decor", box(0.8, 1.8, 0.4), "#202020")
            add(f"{t1.replace(' ', '_')}_{k}_housing", housing[2].at((x, 0.03, z)), "#1e1e1e", {"class": "housing", "role": "structure_decor"})
            states = [("red", "#d6130d", [1.0, 0.04, 0.03]), ("amber", "#e8a010", [1.0, 0.45, 0.02]), ("green", "#1ea44a", [0.03, 0.8, 0.12])]
            lit = int(rng.integers(0, 3))
            for j, (st, hx, em) in enumerate(states):
                dim = {"red": "#4a0907", "amber": "#4a3305", "green": "#06301a"}[st]
                cls_ = "indicator" if t1 in ("indicator", "status lamp") else "light"
                add(f"{t1.replace(' ', '_')}_{k}_lamp_{st}", cyl(0.2, 0.1).at((x, 0.03 + 0.35 + 0.55 * j, z + 0.2)), hx if j == lit else dim,
                    {"class": cls_, "role": "status_indicator", "state": st, "task_tags": ["signal"]}, emis=em if j == lit else None, rough=0.3)
        elif t1 in ("sign", "exit sign"):
            add(f"{t1.replace(' ', '_')}_{k}_post", cyl(0.04, 2.2).at((x, 0.03, z)), "#808080", {"class": "pole", "role": "structure_decor"})
            col = ["#1f5fbf", "#e8e8e4", "#16a34a", "#d6130d"][int(rng.integers(0, 4))]
            add(f"{t1.replace(' ', '_')}_{k}_plate", box(0.9, 0.9, 0.05).at((x, 2.2, z)), col, {"class": t1, "role": "wayfinding", "task_tags": ["sign"]})
        elif t1 in ("fire extinguisher", "alarm"):
            add(f"{t1.replace(' ', '_')}_{k}", (cyl(0.1, 0.5) if t1 == "fire extinguisher" else box(0.25, 0.25, 0.12)).at((x, 0.03 if t1 == "fire extinguisher" else 1.4, z)), "#c81e14",
                {"class": t1, "role": "interactive", "task_tags": ["hazard"]})
    return meshes, labels, mats, pairs

def write_glb(path, meshes, mats, title):
    names = [m[2] for m in meshes]; blob = bytearray(); views, accs, ms, nodes = [], [], [], []
    def push(arr, target):
        b = arr.tobytes(); off = len(blob); blob.extend(b); blob.extend(b"\0" * (-len(b) % 4)); views.append({"buffer": 0, "byteOffset": off, "byteLength": len(b), "target": target}); return len(views) - 1
    for i, (name, g, mat) in enumerate(meshes):
        p = g.p.astype(np.float32); nrm = g.n.astype(np.float32); idx = g.i.astype(np.uint32).reshape(-1); a0 = len(accs)
        accs.append({"bufferView": push(p, 34962), "componentType": 5126, "count": len(p), "type": "VEC3", "min": p.min(0).tolist(), "max": p.max(0).tolist()})
        accs.append({"bufferView": push(nrm, 34962), "componentType": 5126, "count": len(nrm), "type": "VEC3"})
        accs.append({"bufferView": push(idx, 34963), "componentType": 5125, "count": len(idx), "type": "SCALAR"})
        ms.append({"name": name, "primitives": [{"attributes": {"POSITION": a0, "NORMAL": a0 + 1}, "indices": a0 + 2, "material": i}]}); nodes.append({"name": name, "mesh": i})
    gm = [{"name": n, "pbrMetallicRoughness": {"baseColorFactor": [*mats[n][0], 1], "metallicFactor": 0, "roughnessFactor": mats[n][1]}, **({"emissiveFactor": mats[n][2]} if mats[n][2] else {})} for n in names]
    j = {"asset": {"version": "2.0", "generator": "eval_v2/scenes/gen.py"}, "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}], "nodes": nodes, "meshes": ms, "materials": gm,
         "accessors": accs, "bufferViews": views, "buffers": [{"byteLength": len(blob)}]}
    js = json.dumps(j, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4)
    path.write_bytes(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(blob), 0x004E4942) + bytes(blob))

if __name__ == "__main__":
    out = pathlib.Path(sys.argv[sys.argv.index("--out") + 1]) if "--out" in sys.argv else ROOT / "eval_v2" / "scenes" / "out"; index = []
    for i, (sid, theme) in enumerate(SPEC, 1):
        meshes, labels, mats, pairs = build(sid, theme, i); d = out / sid; d.mkdir(parents=True, exist_ok=True)
        write_glb(d / "scene.glb", meshes, mats, sid); (d / "labels.json").write_text(json.dumps(labels, indent=1))
        (d / "manifest.json").write_text(json.dumps({"file": "scene.glb", "units": "metres", "title": sid, "description": f"SYNTHETIC {theme} scene {sid} (eval_v2 generator, seed {MASTER + i})"}, indent=1))
        index.append(dict(id=sid, theme=theme, seed=MASTER + i, split=SPLIT[sid], objects=len(meshes), tier1=sum(1 for v in labels.values() if v.get("role") in ("status_indicator", "wayfinding")), pairs=pairs, synthetic=True))
        print(sid, theme, len(meshes), "objects", len(pairs), "pairs", flush=True)
    (out / "scenes.json").write_text(json.dumps(index, indent=1))
