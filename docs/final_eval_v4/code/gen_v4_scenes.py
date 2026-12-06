"""V4 richer synthetic scenes AUTHORED BY US (not independent, not external). NEW generator; eval_v2/scenes/gen.py is imported read-only for its helpers (box, cyl, confusable_pair, lin_of) and never edited.
Scene j (1..24): id sNN, seed SEED0+j, lighting LIGHTS[(j-1)%4], theme THEMES[(j-1)%6]. Output per scene: scene.glb (KHR_lights_punctual, embedded gradient textures), labels.json, manifest.json (+cameras).
usage: gen_v4_scenes.py OUTDIR [--ids 1,2,..] [--seed0 N] [--tag s]"""
import sys, json, struct, math, pathlib, io, argparse
import numpy as np
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[3]; sys.path.insert(0, str(ROOT / "eval_v2" / "scenes")); sys.path.insert(0, str(ROOT / "eval"))
import gen as G0
from gen import G, box, cyl, confusable_pair, lin_of, hex_
SEED0 = 20270100
LIGHTS = ["day", "dusk", "indoor_warm", "mixed_colour"]
THEMES = ["plaza", "market", "lab", "control_hall", "depot", "clinic"]
INDOOR = {"lab", "control_hall", "clinic"}
W, D = 18.0, 12.0
# ---------------- primitives (all return G(p, n, i)) ----------------
def _grid(fn, nu, nv):
    """fn(u,v)->(pos, normal); u in [0,1) wraps, v in [0,1]; returns G"""
    P, N = [], []
    for a in range(nv + 1):
        for b in range(nu):
            p, n = fn(b / nu, a / nv); P.append(p); N.append(n)
    I = []
    for a in range(nv):
        for b in range(nu):
            b2 = (b + 1) % nu; i0, i1, i2, i3 = a * nu + b, a * nu + b2, (a + 1) * nu + b, (a + 1) * nu + b2; I += [[i0, i2, i1], [i1, i2, i3]]
    return _orient(G(np.array(P, float), np.array(N, float), np.array(I)))
def _orient(g):
    a, b, c = g.p[g.i[:, 0]], g.p[g.i[:, 1]], g.p[g.i[:, 2]]; fn = np.cross(b - a, c - a); vn = g.n[g.i].mean(1); fl = (fn * vn).sum(1) < 0; g.i[fl] = g.i[fl][:, ::-1]; return g
def _nz(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def sphere(r, sy=1.0, nu=24, nv=14):
    def f(u, v):
        th, ph = 2 * np.pi * u, np.pi * v; n = np.array([np.sin(ph) * np.cos(th), np.cos(ph), np.sin(ph) * np.sin(th)]); return r * n * np.array([1, sy, 1]) , _nz(n * np.array([1, 1 / sy, 1]))
    return _grid(f, nu, nv).at((0, r * sy, 0))
def cone(r, h, seg=24):
    th = np.linspace(0, 2 * np.pi, seg, endpoint=False); cs, sn = np.cos(th), np.sin(th); sl = r / h; P = [[0, h, 0]] * seg + [[r * c, 0, r * s] for c, s in zip(cs, sn)] + [[0, 0, 0]]
    N = [_nz(np.array([c, sl, s])) for c, s in zip(cs, sn)] * 2 + [np.array([0, -1.0, 0])]; I = []
    for k in range(seg): k2 = (k + 1) % seg; I += [[k, seg + k, seg + k2], [2 * seg, seg + k2, seg + k]]
    P2 = np.array(P, float); N2 = np.array(N, float); N2[2 * seg] = [0, -1, 0]
    return _orient(G(P2, N2, np.array(I)))
def torus(R, r, nu=28, nv=12):
    def f(u, v):
        a, b = 2 * np.pi * u, 2 * np.pi * v; n = np.array([np.cos(b) * np.cos(a), np.sin(b), np.cos(b) * np.sin(a)]); c = np.array([R * np.cos(a), 0, R * np.sin(a)]); return c + r * n, n
    return _grid(f, nu, nv).at((0, r, 0))
def lathe(prof, seg=24):
    """prof: list of (radius, height) bottom->top; smooth normals from the profile tangent"""
    prof = np.array(prof, float); n = len(prof); t = np.gradient(prof, axis=0); nr = np.c_[t[:, 1], -t[:, 0]]; nr = nr / np.maximum(np.linalg.norm(nr, axis=1, keepdims=True), 1e-9)
    def f(u, v):
        k = min(int(round(v * (n - 1))), n - 1); th = 2 * np.pi * u; r, h = prof[k]; return np.array([r * np.cos(th), h, r * np.sin(th)]), np.array([nr[k, 0] * np.cos(th), nr[k, 1], nr[k, 0] * np.sin(th)])
    return _grid(f, seg, n - 1)
def prism(poly, h):
    """extruded polygon (xz outline, counter-clockwise), flat shaded"""
    poly = np.array(poly, float); n = len(poly); P, N, I = [], [], []
    for k in range(n):
        a, b = poly[k], poly[(k + 1) % n]; e = b - a; nn = _nz(np.array([e[1], 0, -e[0]])); b0 = len(P)
        P += [[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]]; N += [nn] * 4; I += [[b0, b0 + 1, b0 + 2], [b0, b0 + 2, b0 + 3]]
    for y, ny in ((0, -1.0), (h, 1.0)):
        b0 = len(P); P += [[q[0], y, q[1]] for q in poly]; N += [[0, ny, 0]] * n
        I += [[b0, b0 + k + 1, b0 + k + 2] for k in range(n - 2)]
    g = G(np.array(P, float), np.array(N, float), np.array(I)); a, b, c = g.p[g.i[:, 0]], g.p[g.i[:, 1]], g.p[g.i[:, 2]]; fl = (np.cross(b - a, c - a) * g.n[g.i[:, 0]]).sum(1) < 0; g.i[fl] = g.i[fl][:, ::-1]; return g
def merge(gs):
    P, N, I, o = [], [], [], 0
    for g in gs: P.append(g.p); N.append(g.n); I.append(g.i + o); o += len(g.p)
    return G(np.vstack(P), np.vstack(N), np.vstack(I))
def blob(rng, r, k=5):
    """irregular merged mesh: k jittered ellipsoids fused into ONE mesh"""
    parts = []
    for _ in range(k):
        rr = r * rng.uniform(0.45, 0.8); off = rng.normal(0, r * 0.35, 3); off[1] = abs(off[1]) * 0.6
        parts.append(sphere(rr, rng.uniform(0.7, 1.3)).at(off))
    g = merge(parts); return g.at((0, -g.p[:, 1].min(), 0))
def rot(g, ax, ang):
    c, s = math.cos(ang), math.sin(ang); R = {0: [[1, 0, 0], [0, c, -s], [0, s, c]], 1: [[c, 0, s], [0, 1, 0], [-s, 0, c]], 2: [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax]; R = np.array(R)
    return G(g.p @ R.T, g.n @ R.T, g.i)
def recenter_base(g): return g.at((0, -g.p[:, 1].min(), 0))
# class -> builder(rng, scale) ; every class used in pairs
SHAPES = {
 "planter": lambda r, s: sphere(0.55 * s, 0.9), "bollard": lambda r, s: cyl(0.2 * s, 0.9 * s), "fountain": lambda r, s: lathe([(0.01, 0), (0.7 * s, 0), (0.7 * s, 0.25 * s), (0.25 * s, 0.35 * s), (0.2 * s, 0.9 * s), (0.45 * s, 1.0 * s), (0.01, 1.0 * s)]),
 "tree": lambda r, s: blob(r, 0.8 * s), "bench": lambda r, s: box(1.5 * s, 0.5 * s, 0.5 * s), "cone": lambda r, s: cone(0.35 * s, 0.8 * s),
 "melon": lambda r, s: sphere(0.38 * s, 0.85), "jar": lambda r, s: lathe([(0.01, 0), (0.3 * s, 0), (0.33 * s, 0.4 * s), (0.2 * s, 0.7 * s), (0.12 * s, 0.85 * s), (0.18 * s, 0.95 * s), (0.01, 0.95 * s)]), "basket": lambda r, s: torus(0.35 * s, 0.14 * s),
 "umbrella": lambda r, s: cone(0.8 * s, 0.6 * s), "barrel": lambda r, s: lathe([(0.01, 0), (0.3 * s, 0), (0.38 * s, 0.4 * s), (0.3 * s, 0.85 * s), (0.01, 0.85 * s)]), "crate": lambda r, s: box(0.8 * s, 0.6 * s, 0.8 * s),
 "flask": lambda r, s: lathe([(0.01, 0), (0.33 * s, 0), (0.3 * s, 0.3 * s), (0.1 * s, 0.6 * s), (0.1 * s, 0.9 * s), (0.14 * s, 0.95 * s)]), "drum": lambda r, s: cyl(0.4 * s, 0.9 * s), "spool": lambda r, s: torus(0.4 * s, 0.17 * s),
 "cabinet": lambda r, s: box(0.7 * s, 1.5 * s, 0.5 * s), "beaker": lambda r, s: lathe([(0.01, 0), (0.22 * s, 0), (0.25 * s, 0.5 * s), (0.27 * s, 0.55 * s)]), "lamp": lambda r, s: cone(0.28 * s, 0.6 * s),
 "console": lambda r, s: prism([(-0.6 * s, -0.4 * s), (0.6 * s, -0.4 * s), (0.6 * s, 0.1 * s), (0.2 * s, 0.4 * s), (-0.6 * s, 0.4 * s)], 0.9 * s), "stool": lambda r, s: lathe([(0.01, 0), (0.15 * s, 0), (0.08 * s, 0.4 * s), (0.28 * s, 0.45 * s), (0.28 * s, 0.5 * s), (0.01, 0.5 * s)]),
 "pipe_loop": lambda r, s: rot(torus(0.5 * s, 0.1 * s), 0, math.pi / 2).at((0, 0.6 * s, 0)), "tank": lambda r, s: cyl(0.55 * s, 1.3 * s), "wheel": lambda r, s: torus(0.38 * s, 0.14 * s),
 "tent": lambda r, s: cone(0.9 * s, 1.1 * s, 4), "container": lambda r, s: box(1.6 * s, 1.0 * s, 0.9 * s), "bed": lambda r, s: box(1.0 * s, 0.5 * s, 1.9 * s), "iv_bag": lambda r, s: sphere(0.2 * s, 1.6),
 "bin": lambda r, s: cyl(0.25 * s, 0.7 * s), "ball": lambda r, s: sphere(0.3 * s), "cushion": lambda r, s: blob(r, 0.45 * s, 3),
}
CLASSES = {"plaza": ["planter", "bollard", "fountain", "tree", "bench", "cone"], "market": ["melon", "jar", "basket", "umbrella", "barrel", "crate"], "lab": ["flask", "drum", "spool", "cabinet", "beaker", "lamp"],
           "control_hall": ["console", "stool", "pipe_loop", "tank", "cabinet", "drum"], "depot": ["bollard", "barrel", "drum", "wheel", "tent", "container"], "clinic": ["bed", "iv_bag", "bin", "ball", "cushion", "cabinet"]}
VEGC = {"tree"}
# ---------------- canonical semantic colours (also used by Task B legend swatches) ----------------
SEM = {  # family -> {state: sRGB hex}
 "signal": {"red": "#d6130d", "amber": "#e8a010", "green": "#1ea44a"},
 "led": {"fault": "#e0201c", "ok": "#26b24a", "standby": "#2a62d8"},
 "region": {"water": "#2a6fd0", "forest": "#2f9a45", "urban": "#d9342b", "desert": "#e0c040"},
 "sign": {"blue": "#1f5fbf", "white": "#e8e8e4", "green": "#16a34a", "red": "#d6130d"},
 "cable": {"red": "#cc1a14", "blue": "#2255cc", "green": "#1f9b3d", "yellow": "#e6c619"},
 "fruit": {"ripe": "#c0281c", "unripe": "#5ea02c", "overripe": "#d9b81c"},
}
EMIS = {"red": [1.0, 0.04, 0.03], "amber": [1.0, 0.45, 0.02], "green": [0.03, 0.8, 0.12], "fault": [1.0, 0.05, 0.03], "ok": [0.04, 0.8, 0.14], "standby": [0.05, 0.2, 0.9]}
def build(sid, j, seed, theme=None, light=None):
    rng = np.random.default_rng(seed); theme = theme or THEMES[(j - 1) % 6]; light = light or LIGHTS[(j - 1) % 4]; indoor = theme in INDOOR
    meshes, labels, mats, pairs = [], {}, {}, []
    def add(name, g, hexc, lab=None, emis=None, rough=0.7, tex=None, mix=1.0):
        assert name not in labels and name not in {m[0] for m in meshes}, name
        mats[name] = dict(col=lin_of(hexc), hex=hexc, rough=rough, emis=emis, tex=tex); meshes.append((name, g, name))
        if lab: labels[name] = lab
    add("ground_plane", box(W + 1, 0.2, D + 1).at((0, -0.2, 0)), "#7d8a72" if not indoor else "#5a5650", None, tex="grad")
    add("floor_main", box(W, 0.06, D), {"plaza": "#8d8a84", "market": "#a09070", "lab": "#bdb9ae", "control_hall": "#6b6f73", "depot": "#5b5750", "clinic": "#cfd0c8"}[theme], dict(**{"class": "floor", "role": "surface_path"}), tex="grad")
    if indoor:
        add("wall_back", box(W, 3.4, 0.2).at((0, 0, -D / 2)), "#d8d4c8", {"class": "wall", "role": "structure_decor"}, tex="grad"); add("wall_left", box(0.2, 3.4, D).at((-W / 2, 0, 0)), "#cfcbc0", {"class": "wall", "role": "structure_decor"}, tex="grad")
    # --- 6 confusable pairs of non-box-dominated classes, 3 columns x 2 rows ---
    cls_list = CLASSES[theme]; kinds = ["deutan", "protan", "tritan"]; ko = int(rng.integers(0, 3)); slots = []
    for p in range(6):
        cls = cls_list[(p + j) % 6]; kind = kinds[(p + ko) % 3]; c1, c2, typ, sim = confusable_pair(rng, kind, veg=False)
        col, row = p % 3, p // 3; x0 = -W / 2 + 2.6 + col * 5.6 + rng.uniform(-0.2, 0.2); z0 = -1.2 + row * 3.4 + rng.uniform(-0.2, 0.2); s = float(rng.uniform(0.9, 1.3)); names = []; gp = [SHAPES[cls](rng, s) for _ in range(2)]
        for q, c in enumerate((c1, c2)):
            g = gp[q] if cls not in ("tree", "cushion") else SHAPES[cls](rng, s); w = float(g.p[:, 0].max() - g.p[:, 0].min()); nm = f"{cls}_{p + 1}{'ab'[q]}"
            add(nm, g.at((x0 + q * (w + 0.15), 0.03, z0)), hex_(c), {"class": cls.replace("_", " "), "role": "interactive"}, tex="grad" if rng.random() < 0.6 else None, rough=float(rng.uniform(0.3, 0.9))); names.append(nm)
        pairs.append(dict(a=names[0], b=names[1], kind=kind, typ_dE00=round(typ, 2), sim_dE00_M1_0p7=round(sim, 2), cls=cls)); slots.append((x0, z0))
    # --- clutter + occluders ---
    for k in range(int(rng.integers(10, 15))):
        x, z = rng.uniform(-W / 2 + 1, W / 2 - 1), rng.uniform(-3.4, 5.0); g = blob(rng, float(rng.uniform(0.2, 0.45)), int(rng.integers(3, 6))); gray = int(rng.integers(90, 190)); hc = hex_((gray, gray - int(rng.integers(0, 15)), gray - int(rng.integers(0, 25))))
        add(f"clutter_{k}", g.at((x, 0.03, z)), hc, {"class": "debris", "role": "interactive"}, tex="grad")
    for k in range(3):   # occluders: tall thin columns/screens in front of pair rows
        x, z = slots[k * 2][0] + rng.uniform(-0.5, 1.5), slots[k * 2][1] + rng.uniform(1.4, 2.0); g = cyl(0.18, 2.2) if k % 2 == 0 else box(1.1, 1.8, 0.1); add(f"occluder_{k}", g.at((x, 0.03, z)), "#7a7f86", {"class": "column" if k % 2 == 0 else "screen", "role": "structure_decor"})
    # --- semantic Tier-1 ---
    zT = -D / 2 + 1.3
    def legend(fam, x, z, y=0.03, dz=0.0):
        for q, (st, hx) in enumerate(SEM[fam].items()):
            add(f"legend_{fam}_{st}", box(0.45, 0.5, 0.06).at((x + q * 0.55, y, z + dz)), hx, {"class": "legend swatch", "role": "wayfinding", "family": fam, "state": st, "legend": True, "task_tags": ["legend"]}, rough=0.6)
    # signals: single lamp on a post, colour = state
    for k in range(3):
        x = -W / 2 + 1.8 + k * 1.5; st = ["red", "amber", "green"][int(rng.integers(0, 3))]
        add(f"signal_{k}_post", cyl(0.04, 2.0).at((x, 0.03, zT)), "#6c6c6c", {"class": "pole", "role": "structure_decor"}); add(f"signal_{k}_housing", box(0.42, 0.42, 0.3).at((x, 2.0, zT)), "#1e1e1e", {"class": "housing", "role": "structure_decor"})
        add(f"signal_{k}_lamp", sphere(0.15).at((x, 2.06, zT + 0.2)), SEM["signal"][st], {"class": "light", "role": "status_indicator", "family": "signal", "state": st, "task_tags": ["signal"]}, emis=EMIS[st], rough=0.3)
    legend("signal", -W / 2 + 1.8, zT + 0.35, 0.03)
    # status LEDs on a panel
    xp = -W / 2 + 7.0; add("led_panel", box(2.0, 0.9, 0.1).at((xp, 0.9, zT)), "#2b2e33", {"class": "panel", "role": "structure_decor"})
    for k in range(4):
        st = list(SEM["led"])[int(rng.integers(0, 3))]; add(f"led_{k}", sphere(0.07).at((xp - 0.7 + k * 0.45, 1.2, zT + 0.12)), SEM["led"][st], {"class": "indicator", "role": "status_indicator", "family": "led", "state": st, "task_tags": ["signal"]}, emis=EMIS[st], rough=0.3)
    legend("led", xp - 0.6, zT + 0.35, 0.03)
    # colour-coded map panel: 6 regions (separate meshes) from 4 categories
    xm = 2.0; add("map_board", box(3.4, 2.1, 0.08).at((xm, 0.6, zT - 0.1)), "#3a3a3a", {"class": "board", "role": "structure_decor"}); cats = list(SEM["region"])
    for k in range(6):
        st = cats[k % 4] if k < 4 else cats[int(rng.integers(0, 4))]; cx, cy = (k % 3) * 1.05 - 1.05, (k // 3) * 0.95 + 0.9
        add(f"map_region_{k}", box(1.0, 0.9, 0.04).at((xm + cx, 0.6 + cy - 0.45 + 0.0, zT - 0.02)), SEM["region"][st], {"class": "map region", "role": "wayfinding", "family": "region", "state": st, "task_tags": ["map"]}, rough=0.6)
    legend("region", xm - 0.8, zT + 0.45, 0.03)
    # signs
    for k in range(3):
        x = 4.8 + k * 1.0; st = list(SEM["sign"])[int(rng.integers(0, 4))]
        add(f"sign_{k}_post", cyl(0.04, 2.0).at((x, 0.03, zT)), "#808080", {"class": "pole", "role": "structure_decor"}); add(f"sign_{k}_plate", box(0.8, 0.8, 0.05).at((x, 2.0, zT)), SEM["sign"][st], {"class": "sign", "role": "wayfinding", "family": "sign", "state": st, "task_tags": ["sign"]})
    legend("sign", 4.6, zT + 0.45, 0.03)
    # wiring-style coloured cables: thin long cylinders (lying, slightly curved by two segments)
    for k in range(5):
        st = list(SEM["cable"])[k % 4]; g = rot(cyl(0.05, 2.4), 2, math.pi / 2).at((-3.2 + 1.2 - 1.2 + 0.0, 0.2 + 0.12 * k, zT + 1.4 + 0.18 * k)); add(f"cable_{k}", g, SEM["cable"][st], {"class": "cable", "role": "wayfinding", "family": "cable", "state": st, "task_tags": ["wire"]}, rough=0.4)
    legend("cable", -4.4, zT + 2.4, 0.03)
    # fruit tray (Tier 2): spheres, ripeness by colour
    xf = 7.6; zf = zT + 1.2; add("fruit_tray", box(2.0, 0.08, 0.9).at((xf, 0.5, zf)), "#8a7a60", {"class": "tray", "role": "structure_decor"}); add("fruit_table", box(2.2, 0.5, 1.1).at((xf, 0.0, zf)), "#6b5b45", {"class": "table", "role": "structure_decor"})
    for k in range(5):
        st = list(SEM["fruit"])[int(rng.integers(0, 3))]; add(f"fruit_{k}", sphere(0.14).at((xf - 0.8 + k * 0.4, 0.58, zf)), SEM["fruit"][st], {"class": "fruit", "role": "interactive", "family": "fruit", "state": st, "task_tags": ["ripeness"]}, rough=0.5, tex="grad")
    legend("fruit", xf - 0.8, zf + 1.0, 0.03)
    return meshes, labels, mats, pairs, theme, light
# ---------------- lighting ----------------
def lights_for(light, indoor):
    """list of dict(type, color, intensity, dir|pos). Directional intensity in lux-like three units, point in candela."""
    L = []
    if light == "day": L += [dict(type="directional", color=[1, .97, .9], intensity=3.0, dir=[-0.4, -1, -0.3]), dict(type="directional", color=[.6, .7, 1], intensity=0.9, dir=[0.5, -0.6, 0.6])]
    elif light == "dusk":
        L += [dict(type="directional", color=[1, .55, .3], intensity=2.2, dir=[-1, -0.3, -0.4]), dict(type="directional", color=[.3, .35, .7], intensity=0.9, dir=[0.6, -0.5, 0.5])]
        L += [dict(type="point", color=[1, .7, .4], intensity=40.0, pos=[x, 3.0, 2.0]) for x in (-6, 0, 6)]
    elif light == "indoor_warm":
        L += [dict(type="point", color=[1, .75, .5], intensity=60.0, pos=[x, 2.9, z]) for x in (-5, 5) for z in (-2, 3)] + [dict(type="directional", color=[1, .8, .6], intensity=0.8, dir=[0.2, -1, 0.4])]
    else:
        L += [dict(type="directional", color=[1, 1, 1], intensity=0.9, dir=[0.3, -1, 0.3]), dict(type="point", color=[1, .15, .15], intensity=90.0, pos=[-6, 2.6, 1]), dict(type="point", color=[.15, .3, 1], intensity=90.0, pos=[6, 2.6, 1]), dict(type="point", color=[.2, 1, .3], intensity=70.0, pos=[0, 2.6, -2]), dict(type="point", color=[1, .8, .5], intensity=40.0, pos=[0, 3.0, 4])]
    return L
# ---------------- GLB writer (textures + lights) ----------------
def tex_png(hexc, mode, seed):
    c = np.array([int(hexc[i:i + 2], 16) for i in (1, 3, 5)], float); y = np.linspace(1.12, 0.88, 32)[:, None, None]; x = 1 + 0.05 * np.sin(np.linspace(0, 6 * np.pi, 32))[None, :, None] * (1 if mode == "grad" else 0)
    im = np.clip(c[None, None, :] * y * x, 0, 255).astype(np.uint8); im = np.broadcast_to(im, (32, 32, 3)); b = io.BytesIO(); Image.fromarray(np.ascontiguousarray(im)).save(b, "PNG"); return b.getvalue()
def write_glb(path, meshes, mats, title, lights, hasuv=True):
    blob = bytearray(); views, accs, ms, nodes, imgs, texs, gm = [], [], [], [], [], [], []
    def push(b, target=None):
        off = len(blob); blob.extend(b); blob.extend(b"\0" * (-len(b) % 4)); v = {"buffer": 0, "byteOffset": off, "byteLength": len(b)}
        if target: v["target"] = target
        views.append(v); return len(views) - 1
    tcache = {}
    for i, (name, g, mat) in enumerate(meshes):
        p = g.p.astype(np.float32); nrm = g.n.astype(np.float32); idx = g.i.astype(np.uint32).reshape(-1); a0 = len(accs); lo, hi = p.min(0), p.max(0); span = np.maximum(hi - lo, 1e-6)
        uv = np.c_[(p[:, 0] - lo[0]) / span[0], 1 - (p[:, 1] - lo[1]) / span[1]].astype(np.float32)
        accs.append({"bufferView": push(p.tobytes(), 34962), "componentType": 5126, "count": len(p), "type": "VEC3", "min": lo.tolist(), "max": hi.tolist()}); accs.append({"bufferView": push(nrm.tobytes(), 34962), "componentType": 5126, "count": len(nrm), "type": "VEC3"})
        accs.append({"bufferView": push(idx.tobytes(), 34963), "componentType": 5125, "count": len(idx), "type": "SCALAR"}); accs.append({"bufferView": push(uv.tobytes(), 34962), "componentType": 5126, "count": len(uv), "type": "VEC2"})
        ms.append({"name": name, "primitives": [{"attributes": {"POSITION": a0, "NORMAL": a0 + 1, "TEXCOORD_0": a0 + 3}, "indices": a0 + 2, "material": i}]}); nodes.append({"name": name, "mesh": i})
        m = mats[name]; pbr = {"baseColorFactor": [*m["col"], 1], "metallicFactor": 0, "roughnessFactor": m["rough"]}
        if m["tex"]:
            key = (m["hex"], m["tex"])
            if key not in tcache:
                imgs.append({"bufferView": push(tex_png(m["hex"], m["tex"], 0)), "mimeType": "image/png"}); texs.append({"source": len(imgs) - 1, "sampler": 0}); tcache[key] = len(texs) - 1
            pbr = {"baseColorFactor": [1, 1, 1, 1], "baseColorTexture": {"index": tcache[key]}, "metallicFactor": 0, "roughnessFactor": m["rough"]}
        gm.append({"name": name, "doubleSided": True, "pbrMetallicRoughness": pbr, **({"emissiveFactor": m["emis"]} if m["emis"] else {})})
    ln = []
    for k, L in enumerate(lights):
        d = {"type": L["type"], "color": L["color"], "intensity": L["intensity"], "name": f"light{k}"}; ln.append(d)
        nd = {"name": f"light{k}", "extensions": {"KHR_lights_punctual": {"light": k}}}
        if L["type"] == "point": nd["translation"] = L["pos"]
        else:
            dv = np.array(L["dir"], float); dv /= np.linalg.norm(dv); # rotate -Z to dv
            z = np.array([0, 0, -1.0]); ax = np.cross(z, dv); s = np.linalg.norm(ax); c = float(z @ dv)
            q = [0, 0, 0, 1.0] if s < 1e-9 else (ax / s * math.sin(math.atan2(s, c) / 2)).tolist() + [math.cos(math.atan2(s, c) / 2)]
            nd["rotation"] = q
        nodes.append(nd)
    j = {"asset": {"version": "2.0", "generator": "final_eval_v4/code/gen_v4_scenes.py"}, "extensionsUsed": ["KHR_lights_punctual"], "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}], "nodes": nodes, "meshes": ms, "materials": gm,
         "accessors": accs, "bufferViews": views, "buffers": [{"byteLength": len(blob)}], "extensions": {"KHR_lights_punctual": {"lights": ln}}}
    if imgs: j.update(images=imgs, textures=texs, samplers=[{"magFilter": 9729, "minFilter": 9729, "wrapS": 33071, "wrapT": 33071}])
    js = json.dumps(j, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4)
    path.write_bytes(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(blob), 0x004E4942) + bytes(blob))
def cameras_for(labels=None, meshes=None):
    """geometric camera rule (PREREG_V4 section 2); units metres; world frame of the GLB. R0 = half footprint diagonal."""
    R0 = math.hypot(W, D) / 2; close_t = [0, 1.0, -D / 2 + 1.3]
    if labels is not None:
        c = np.array([(g.p.min(0) + g.p.max(0)) / 2 for n, g, _ in meshes if labels.get(n, {}).get("role") in ("status_indicator", "wayfinding") and not labels[n].get("legend")]); close_t = [round(float(c[:, 0].mean()), 3), 1.0, round(float(c[:, 2].mean()), 3)]
    return {"orbit": dict(target=[0, 0.8, 0], azimuth_deg=0, elevation_deg=20, radius=round(1.15 * R0, 3)),
            "eye": dict(target=[0, 1.6, 0], azimuth_deg=0, elevation_deg=2, radius=round(0.75 * R0, 3)),
            "close": dict(target=close_t, azimuth_deg=0, elevation_deg=12, radius=round(0.38 * R0, 3))}
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("out"); ap.add_argument("--ids", default=",".join(str(i) for i in range(1, 25))); ap.add_argument("--seed0", type=int, default=SEED0); ap.add_argument("--tag", default="s"); a = ap.parse_args()
    out = pathlib.Path(a.out); index = []
    for j in [int(x) for x in a.ids.split(",")]:
        sid = f"{a.tag}{j:02d}"; seed = a.seed0 + j; meshes, labels, mats, pairs, theme, light = build(sid, j, seed); d = out / sid; d.mkdir(parents=True, exist_ok=True)
        write_glb(d / "scene.glb", meshes, mats, sid, lights_for(light, theme in INDOOR)); (d / "labels.json").write_text(json.dumps(labels, indent=1))
        (d / "manifest.json").write_text(json.dumps({"file": "scene.glb", "units": "metres", "title": sid, "description": f"SYNTHETIC richer scene {sid} authored by us ({theme}, {light}, seed {seed}); not independent, not external", "cameras": cameras_for(labels, meshes)}, indent=1))
        t1 = sum(1 for v in labels.values() if v.get("role") in ("status_indicator", "wayfinding")); index.append(dict(id=sid, theme=theme, light=light, seed=seed, objects=len(meshes), tier1=t1, pairs=pairs, synthetic=True)); print(sid, theme, light, len(meshes), "objects", t1, "tier1", len(pairs), "pairs")
    (out / "scenes.json").write_text(json.dumps(index, indent=1))
