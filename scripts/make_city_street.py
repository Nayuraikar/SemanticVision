"""Writes examples/city_street/{scene.glb,labels.json,manifest.json}: one detailed street (road, zebra crossing, traffic lights, cars,
buildings, trees, street furniture). Pure numpy + scipy (no extra install). Flat base colours only, no textures. Y up, metres.
Refuses to overwrite without --force.   Usage: .venv/bin/python scripts/make_city_street.py [--force]"""
import json, struct, sys, math
from pathlib import Path
import numpy as np
from scipy.spatial import ConvexHull

OUT = Path(__file__).resolve().parent.parent / "examples" / "city_street"
RNG = np.random.default_rng(7)

# ---------------- geometry --------------------------------------------------------------------------------------------
class G:
    """triangle soup with per-vertex normals"""
    def __init__(s, p=None, n=None, i=None):
        s.p = np.zeros((0, 3)) if p is None else p; s.n = np.zeros((0, 3)) if n is None else n; s.i = np.zeros((0, 3), np.int64) if i is None else i
    def __add__(s, o):
        return G(np.vstack([s.p, o.p]), np.vstack([s.n, o.n]), np.vstack([s.i, o.i + len(s.p)]))
    def at(s, t=(0, 0, 0), ry=0.0, rx=0.0, rz=0.0, sc=1.0):
        R = rot_y(ry) @ rot_x(rx) @ rot_z(rz)
        return G((s.p * sc) @ R.T + np.asarray(t, float), s.n @ R.T, s.i)

def rot_y(a): c, s_ = math.cos(math.radians(a)), math.sin(math.radians(a)); return np.array([[c, 0, s_], [0, 1, 0], [-s_, 0, c]])
def rot_x(a): c, s_ = math.cos(math.radians(a)), math.sin(math.radians(a)); return np.array([[1, 0, 0], [0, c, -s_], [0, s_, c]])
def rot_z(a): c, s_ = math.cos(math.radians(a)), math.sin(math.radians(a)); return np.array([[c, -s_, 0], [s_, c, 0], [0, 0, 1]])
def merge(gs):
    out = G()
    for g in gs: out = out + g
    return out

def hull(points):
    """convex solid, flat-shaded faces"""
    pts = np.asarray(points, float); h = ConvexHull(pts); P, N, I = [], [], []
    for simplex, eq in zip(h.simplices, h.equations):
        a, b, c = pts[simplex]
        nrm = np.cross(b - a, c - a)
        tri = simplex if np.dot(nrm, eq[:3]) > 0 else simplex[::-1]
        base = len(P)
        P += [pts[tri[0]], pts[tri[1]], pts[tri[2]]]; N += [eq[:3]] * 3; I.append([base, base + 1, base + 2])
    return G(np.array(P), np.array(N), np.array(I))

def box(sx, sy, sz, c=0.0, base=False):
    """chamfered box, centred (or sitting on y=0 when base)"""
    hx, hy, hz = sx / 2, sy / 2, sz / 2; c = min(c, hx * 0.9, hy * 0.9, hz * 0.9); pts = []
    for ax in (-1, 1):
        for ay in (-1, 1):
            for az in (-1, 1):
                if c <= 0: pts.append((ax * hx, ay * hy, az * hz)); continue
                pts += [(ax * hx, ay * (hy - c), az * (hz - c)), (ax * (hx - c), ay * hy, az * (hz - c)), (ax * (hx - c), ay * (hy - c), az * hz)]
    g = hull(pts)
    return g.at((0, hy, 0)) if base else g

def cyl(r0, r1, h, seg=24, caps=True):
    """along +Y from 0 to h, smooth side normals"""
    th = np.linspace(0, 2 * np.pi, seg, endpoint=False); cs, sn = np.cos(th), np.sin(th)
    slope = (r0 - r1) / h
    P = np.vstack([np.c_[r0 * cs, np.zeros(seg), r0 * sn], np.c_[r1 * cs, np.full(seg, h), r1 * sn]])
    N = np.vstack([np.c_[cs, np.full(seg, slope), sn]] * 2); N /= np.linalg.norm(N, axis=1, keepdims=True)
    I = []
    for k in range(seg):
        k2 = (k + 1) % seg; I += [[k, k2, seg + k], [k2, seg + k2, seg + k]]
    g = G(P, N, np.array(I))
    # winding: outward
    if caps:
        for y, r, up in ((0, r0, -1), (h, r1, 1)):
            if r <= 0: continue
            c0 = 0; ring = np.c_[r * cs, np.full(seg, y), r * sn]
            pts = np.vstack([[0, y, 0], ring]); nn = np.tile([0, up, 0], (seg + 1, 1))
            idx = [[c0, c0 + 1 + (k + 1) % seg, c0 + 1 + k] if up > 0 else [c0, c0 + 1 + k, c0 + 1 + (k + 1) % seg] for k in range(seg)]
            g = g + G(pts, nn, np.array(idx))
    return fix_winding(g)

def fix_winding(g):
    a, b, c = g.p[g.i[:, 0]], g.p[g.i[:, 1]], g.p[g.i[:, 2]]
    nn = np.cross(b - a, c - a); avg = (g.n[g.i[:, 0]] + g.n[g.i[:, 1]] + g.n[g.i[:, 2]])
    flip = (nn * avg).sum(1) < 0; i = g.i.copy(); i[flip] = i[flip][:, ::-1]
    return G(g.p, g.n, i)

def ico(r, sub=2, squash=1.0):
    t = (1 + 5 ** 0.5) / 2
    v = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]
    f = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9),
         (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    v = [np.array(p, float) / np.linalg.norm(p) for p in v]
    for _ in range(sub):
        cache, nf = {}, []
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in cache: m = v[a] + v[b]; v.append(m / np.linalg.norm(m)); cache[k] = len(v) - 1
            return cache[k]
        for a, b, c in f:
            ab, bc, ca = mid(a, b), mid(b, c), mid(c, a); nf += [(a, ab, ca), (b, bc, ab), (c, ca, bc), (ab, bc, ca)]
        f = nf
    P = np.array(v); N = P.copy(); P = P * r; P[:, 1] *= squash
    return fix_winding(G(P, N, np.array(f)))

def plane(sx, sz, y=0.0):
    p = np.array([[-sx / 2, y, -sz / 2], [sx / 2, y, -sz / 2], [sx / 2, y, sz / 2], [-sx / 2, y, sz / 2]]); n = np.tile([0, 1, 0], (4, 1))
    return G(p, n, np.array([[0, 2, 1], [0, 3, 2]]))

def slab(p0, p1, p2, p3, t=0.01):
    """thin quad slab (corners in order), thickness t outward along the normal"""
    p = np.array([p0, p1, p2, p3], float); nrm = np.cross(p[1] - p[0], p[3] - p[0]); nrm /= np.linalg.norm(nrm)
    return hull(np.vstack([p, p + nrm * t]))

# ---------------- materials (sRGB hex, roughness, metalness, emissive linear rgb | None) ----------------------------------
def lin(hexs):
    c = np.array([int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).round(4).tolist()
MAT = {
    "asphalt": ("#3b3d40", .95, 0, None), "road_line_white": ("#e8e8e4", .7, 0, None), "kerb_stone": ("#9a9a96", .85, 0, None),
    "pavement_slab": ("#b3aea4", .9, 0, None), "paving_joint": ("#6c6a64", .95, 0, None), "grass_ground": ("#4d6b3a", 1, 0, None),
    "pole_grey": ("#7d848a", .5, .6, None), "housing_black": ("#1d1e20", .6, .2, None),
    "lamp_red_lit": ("#d6130d", .3, 0, [1.0, 0.04, 0.03]), "lamp_red_dim": ("#4a0907", .4, 0, None),
    "lamp_amber_dim": ("#5e3a06", .4, 0, None), "lamp_green_dim": ("#0a3a14", .4, 0, None), "lamp_green_lit": ("#14c24a", .3, 0, [0.04, 1.0, 0.18]),
    "paint_red": ("#c1121f", .35, .25, None), "paint_green": ("#1f8f3c", .35, .25, None), "paint_blue": ("#1d4fb3", .35, .25, None),
    "paint_white": ("#ececec", .35, .25, None), "paint_orange": ("#f07a12", .35, .25, None), "paint_grey": ("#7b7f85", .35, .25, None),
    "glass_dark": ("#16222c", .08, .1, None), "tyre_black": ("#151515", .9, 0, None), "headlight_white": ("#f4f1de", .2, 0, None),
    "brake_red_dim": ("#7a0c0c", .4, 0, None), "indicator_amber": ("#e69a00", .4, 0, None),
    "brick_red": ("#8f4a3a", .9, 0, None), "wall_beige": ("#d3c3a4", .9, 0, None), "wall_grey": ("#8a8f95", .9, 0, None),
    "wall_sand": ("#c9b27c", .9, 0, None), "wall_terracotta": ("#b86a45", .9, 0, None), "roof_dark": ("#3a3f45", .8, .1, None),
    "window_dark": ("#26323d", .1, .1, None), "window_lit": ("#ffd36b", .5, 0, [1.0, 0.62, 0.17]), "door_brown": ("#5b3a29", .7, 0, None),
    "trunk_brown": ("#5a3f2a", 1, 0, None), "leaf_a": ("#2f7d32", 1, 0, None), "leaf_b": ("#3d8f3a", 1, 0, None), "leaf_c": ("#27682b", 1, 0, None),
    "sign_red": ("#d1121a", .5, .1, None), "sign_yellow": ("#f5c400", .5, .1, None), "sign_blue": ("#1456b8", .5, .1, None), "sign_white": ("#f2f2f2", .5, .1, None),
    "lamp_head_warm": ("#fff1c9", .3, 0, [1.0, 0.85, 0.5]), "wood_bench": ("#8a5a33", .8, 0, None), "bin_green": ("#2c5a3a", .7, .2, None),
    "shelter_metal": ("#5d6a73", .5, .6, None), "shelter_glass": ("#7fa3b3", .08, 0, None), "bollard_yellow": ("#e8c21a", .6, .1, None),
}
MATS = {k: dict(rgb=lin(v[0]), rough=v[1], metal=v[2], emis=v[3]) for k, v in MAT.items()}

# ---------------- scene -----------------------------------------------------------------------------------------------
MESHES: list[tuple[str, G, str]] = []
LABELS: dict[str, dict] = {}
def add(name, g, mat, label=None):
    assert name not in {m[0] for m in MESHES}, name
    MESHES.append((name, g, mat))
    if label: LABELS[name] = label
def lab(cls, role, state=None, tags=None):
    d = {"class": cls, "role": role}
    if state: d["state"] = state
    if tags: d["task_tags"] = tags
    return d

ROAD_Z, PAV0, PAV1, KERB_H = 4.0, 4.2, 7.2, 0.15
# ground, road, kerbs, pavements ----------------------------------------------------------------------------------------
add("ground_plane", box(140, 0.2, 80).at((0, -0.1, 0)), "grass_ground")
add("road_asphalt", box(100, 0.04, 2 * ROAD_Z + 0.4).at((0, 0.0, 0)), "asphalt", lab("road", "surface_path"))
for sgn, nm in ((1, "south"), (-1, "north")):
    add(f"kerb_{nm}", box(100, KERB_H, 0.2, 0.02).at((0, KERB_H / 2, sgn * (ROAD_Z + 0.1))), "kerb_stone", lab("kerb", "structure_decor"))
    add(f"pavement_{nm}", box(100, KERB_H - 0.01, PAV1 - PAV0).at((0, (KERB_H - 0.01) / 2, sgn * (PAV0 + PAV1) / 2)), "pavement_slab", lab("pavement", "surface_path"))
    joints = [box(0.04, 0.004, PAV1 - PAV0).at((x, KERB_H - 0.008, sgn * (PAV0 + PAV1) / 2)) for x in np.arange(-48, 48.1, 1.5)]
    joints += [box(100, 0.004, 0.04).at((0, KERB_H - 0.008, sgn * (PAV0 + PAV1) / 2 + d)) for d in (-0.75, 0.75)]
    add(f"pavement_{nm}_joints", merge(joints), "paving_joint")
# markings
for k, x in enumerate([x for x in np.arange(-42, 43, 6.0) if abs(x) > 5]):
    add(f"road_centre_dash_{k + 1}", box(3.0, 0.006, 0.15).at((x, 0.022, 0)), "road_line_white", lab("road marking", "wayfinding"))
for nm, z in (("south", 3.65), ("north", -3.65)):
    add(f"road_edge_line_{nm}", box(100, 0.006, 0.12).at((0, 0.022, z)), "road_line_white", lab("road marking", "wayfinding"))
for k, x in enumerate(np.arange(-2.4, 2.41, 0.6)):
    add(f"crossing_stripe_{k + 1}", box(0.36, 0.008, 7.0).at((x, 0.024, 0)), "road_line_white", lab("zebra crossing", "surface_path", tags=["crossing"]))
for nm, x in (("west", -3.6), ("east", 3.6)):
    add(f"stop_line_{nm}", box(0.3, 0.006, 3.6).at((x, 0.022, 1.9 if nm == "west" else -1.9)), "road_line_white", lab("road marking", "wayfinding"))

# traffic lights --------------------------------------------------------------------------------------------------------
def traffic_light(n, x, z, face, mast=False):
    """face: +1 lamps look toward +x, -1 toward -x"""
    add(f"traffic_light_{n}_pole", cyl(0.07, 0.06, 3.4, 24).at((x, KERB_H, z)), "pole_grey", lab("pole", "structure_decor"))
    add(f"traffic_light_{n}_base", cyl(0.12, 0.1, 0.25, 24).at((x, KERB_H, z)), "pole_grey")
    hx = x + face * 0.1; hy = KERB_H + 3.0
    add(f"traffic_light_{n}_housing", box(0.28, 1.0, 0.34, 0.03).at((hx + face * 0.05, hy, z)), "housing_black", lab("traffic light housing", "structure_decor"))
    for k, (nm, mat, state, dy) in enumerate((("red", "lamp_red_lit" if n == 1 else "lamp_red_dim", "red", 0.32), ("amber", "lamp_amber_dim", "amber", 0.0),
                                              ("green", "lamp_green_lit" if n == 2 else "lamp_green_dim", "green", -0.32))):
        add(f"traffic_light_{n}_lamp_{nm}", cyl(0.115, 0.115, 0.07, 24).at((hx + face * 0.2, hy + dy, z), rz=-90 * face), mat,
            lab("traffic light", "status_indicator", state, ["signal"]))
        add(f"traffic_light_{n}_visor_{nm}", cyl(0.14, 0.14, 0.1, 24, caps=False).at((hx + face * 0.2, hy + dy, z), rz=-90 * face), "housing_black")
    if mast:
        add(f"traffic_light_{n}_arm", box(0.9, 0.06, 0.06).at((x + face * 0.4, KERB_H + 3.35, z)), "pole_grey")
# light 1 (south pavement, facing the spawn side) shows red; light 2 (north pavement) shows green for the cross traffic
traffic_light(1, -3.5, 4.55, -1)
traffic_light(2, 3.5, -4.55, 1, mast=True)
# pedestrian signal (north side, faces +z / the spawn)
add("pedestrian_signal_1_pole", cyl(0.05, 0.05, 2.5, 24).at((-2.9, KERB_H, -4.55)), "pole_grey", lab("pole", "structure_decor"))
add("pedestrian_signal_1_housing", box(0.34, 0.62, 0.2, 0.03).at((-2.9, KERB_H + 2.2, -4.45)), "housing_black", lab("pedestrian signal housing", "structure_decor"))
add("pedestrian_signal_1_lamp_red", cyl(0.1, 0.1, 0.06, 24).at((-2.9, KERB_H + 2.35, -4.34), rx=90), "lamp_red_lit", lab("pedestrian signal", "status_indicator", "red", ["signal"]))
add("pedestrian_signal_1_lamp_green", cyl(0.1, 0.1, 0.06, 24).at((-2.9, KERB_H + 2.06, -4.34), rx=90), "lamp_green_dim", lab("pedestrian signal", "status_indicator", "green", ["signal"]))
add("pedestrian_signal_1_button", box(0.1, 0.14, 0.06, 0.01).at((-2.9, KERB_H + 1.2, -4.5 + 0.07)), "housing_black", lab("push button", "interactive"))

# cars ------------------------------------------------------------------------------------------------------------------
def car(n, mat, x, z, yaw, state, braking=False):
    """car along +x (front at +x) before rotation; local origin on the ground"""
    parts = []
    def put(name, g, m, label=None):
        add(f"car_{n}_{name}", g.at((0, 0, 0), ry=yaw).at((x, 0, z)), m, label)
    put("body", box(4.2, 0.62, 1.8, 0.1).at((0, 0.66, 0)), mat, lab("car", "agent", state, ["vehicle"]))
    # tapered cabin: wider at the base, shorter at the roof
    cab = hull([(1.0, .97, .78), (1.0, .97, -.78), (-1.05, .97, .78), (-1.05, .97, -.78), (.45, 1.43, .66), (.45, 1.43, -.66), (-.8, 1.43, .66), (-.8, 1.43, -.66)])
    put("cabin", cab, mat, lab("car", "agent", state, ["vehicle"]))
    f = lambda a, b, t: a + (b - a) * t
    def face(p, q, r, s, inset=0.1):
        c = (np.array(p) + np.array(q) + np.array(r) + np.array(s)) / 4
        return [c + (np.array(v) - c) * (1 - inset) for v in (p, q, r, s)]
    wf = face((1.0, .97, -.78), (1.0, .97, .78), (.45, 1.43, .66), (.45, 1.43, -.66))
    put("windscreen", slab(*wf, t=0.02), "glass_dark", lab("car window", "neutral"))
    wr = face((-1.05, .97, .78), (-1.05, .97, -.78), (-.8, 1.43, -.66), (-.8, 1.43, .66))
    put("rear_window", slab(*wr, t=0.02), "glass_dark", lab("car window", "neutral"))
    for s_, nm in ((1, "left"), (-1, "right")):
        sw = face((.95, .99, s_ * .79), (-1.0, .99, s_ * .79), (-.75, 1.41, s_ * .67), (.4, 1.41, s_ * .67), 0.12)
        sw = sw if s_ > 0 else sw[::-1]
        put(f"side_window_{nm}", slab(*sw, t=0.02), "glass_dark", lab("car window", "neutral"))
    for k, (wx, wz) in enumerate(((1.35, .88), (1.35, -.88), (-1.35, .88), (-1.35, -.88))):
        put(f"wheel_{k + 1}", cyl(0.34, 0.34, 0.24, 24).at((wx, .34, wz - 0.1 if wz > 0 else wz + 0.1), rx=90 if wz > 0 else -90), "tyre_black", lab("wheel", "structure_decor"))
        put(f"hubcap_{k + 1}", cyl(0.18, 0.18, 0.02, 24).at((wx, .34, wz + 0.14 if wz > 0 else wz - 0.14), rx=90 if wz > 0 else -90), "pole_grey")
    for s_, nm in ((1, "left"), (-1, "right")):
        put(f"headlight_{nm}", box(0.1, 0.16, 0.38, 0.02).at((2.1, .78, s_ * .6)), "headlight_white", lab("headlight", "status_indicator", "off", ["signal"]))
        put(f"brake_light_{nm}", box(0.08, 0.14, 0.34, 0.02).at((-2.1, .8, s_ * .64)), "lamp_red_lit" if braking else "brake_red_dim",
            lab("brake light", "status_indicator", "red" if braking else "off", ["signal"]))
    put("indicator_side", box(0.2, 0.06, 0.04, 0.01).at((1.7, .78, .91)), "indicator_amber", lab("indicator light", "status_indicator", "off"))
    put("front_bumper", box(0.18, 0.2, 1.84, 0.04).at((2.12, .4, 0)), "housing_black")
    put("rear_bumper", box(0.18, 0.2, 1.84, 0.04).at((-2.12, .4, 0)), "housing_black")
car(1, "paint_red", -12.0, 2.0, 0, "moving", braking=True)
car(2, "paint_white", 9.0, -2.0, 180, "moving")
car(3, "paint_green", -21.0, 2.95, 0, "parked")
car(4, "paint_blue", 15.0, 2.95, 0, "parked")
car(5, "paint_orange", -16.0, -2.95, 180, "parked")
car(6, "paint_grey", 24.0, -2.95, 180, "parked")

# buildings -------------------------------------------------------------------------------------------------------------
def building(n, mat, x, z, w, d, h, side):
    """side +1: building on the south (z>0, street face at lower z); -1: on the north (street face at higher z)"""
    add(f"building_{n}_body", box(w, h, d, 0.05).at((x, h / 2, z)), mat, lab("building", "structure_decor"))
    fz = z - side * d / 2          # street face z
    rim = [box(w + .3, .35, .3).at((x, h + .17, fz + side * -0.0)), box(w + .3, .35, .3).at((x, h + .17, z + side * d / 2)),
           box(.3, .35, d + .3).at((x - w / 2, h + .17, z)), box(.3, .35, d + .3).at((x + w / 2, h + .17, z))]
    add(f"building_{n}_roof_edge", merge(rim), "roof_dark")
    add(f"building_{n}_door", box(1.3, 2.3, .12).at((x - w / 2 + 1.6, 1.15, fz - side * 0.04)), "door_brown", lab("door", "interactive"))
    add(f"building_{n}_door_frame", box(1.6, 2.5, .08).at((x - w / 2 + 1.6, 1.25, fz - side * 0.02)), "roof_dark")
    cols = int((w - 1.5) // 2.4); floors = max(1, int((h - 3.4) // 3.1)) + 1; k = 0
    for fl in range(floors):
        y = 4.1 + fl * 3.1 if fl or True else 1.5
        if y + .8 > h - .3: break
        for c in range(cols):
            wx = x - (cols - 1) * 1.2 + c * 2.4
            if fl == 0 and abs(wx - (x - w / 2 + 1.6)) < 1.6: continue
            k += 1; lit = RNG.random() < 0.28
            add(f"building_{n}_window_{k}", box(1.2, 1.5, .1, 0.02).at((wx, y, fz - side * 0.04)), "window_lit" if lit else "window_dark")
    # ground-floor shop windows
    for c in range(max(0, int((w - 4) // 3))):
        k += 1; wx = x - w / 2 + 4.3 + c * 3.0
        if wx > x + w / 2 - 1.5: break
        add(f"building_{n}_window_{k}", box(2.2, 1.6, .1, 0.02).at((wx, 1.5, fz - side * 0.04)), "window_dark")
building(1, "wall_terracotta", -26, -13, 12, 9, 14, -1)
building(2, "wall_beige", -9, -13, 10, 9, 22, -1)
building(3, "wall_grey", 13, -13, 14, 9, 10, -1)
building(4, "brick_red", -19, 13, 14, 9, 8, 1)
building(5, "wall_sand", 10, 13, 12, 9, 17, 1)

# trees -----------------------------------------------------------------------------------------------------------------
TREES = [(-14, 6.3), (-4, -6.3), (6, 6.3), (17, -6.3), (-30, 6.3), (28, 6.3)]
for n, (x, z) in enumerate(TREES, 1):
    add(f"tree_{n}_trunk", cyl(0.24, 0.12, 3.4, 24).at((x, KERB_H, z)), "trunk_brown")
    base = [(0, 4.4, 0, 1.45, "a"), (0.9, 4.0, 0.5, 1.1, "b"), (-0.8, 4.2, -0.5, 1.2, "c"), (0.1, 5.2, -0.3, 1.0, "b")]
    for k, (dx, dy, dz, r, m) in enumerate(base, 1):
        jitter = RNG.uniform(-0.15, 0.15, 3)
        add(f"tree_{n}_foliage_{k}", ico(r, 2, 0.88).at((x + dx + jitter[0], KERB_H + dy, z + dz + jitter[2])), f"leaf_{m}")

# street furniture ------------------------------------------------------------------------------------------------------
for n, (x, z, face) in enumerate([(-8, 4.7, -1), (12, 4.7, -1), (-18, -4.7, 1), (22, -4.7, 1)], 1):
    add(f"street_lamp_{n}_pole", cyl(0.09, 0.06, 6.2, 24).at((x, KERB_H, z)), "pole_grey", lab("street lamp pole", "structure_decor"))
    dz = -1 if z > 0 else 1
    add(f"street_lamp_{n}_arm", box(0.07, 0.07, 1.3).at((x, KERB_H + 6.15, z + dz * 0.6)), "pole_grey")
    add(f"street_lamp_{n}_head", box(0.3, 0.12, 0.55, 0.03).at((x, KERB_H + 6.1, z + dz * 1.2)), "housing_black")
    add(f"street_lamp_{n}_bulb", box(0.2, 0.04, 0.4).at((x, KERB_H + 6.03, z + dz * 1.2)), "lamp_head_warm", lab("street lamp", "status_indicator", "on", ["signal"]))
# signs
def sign_post(n, x, z, shape, face_mat, name, cls):
    add(f"sign_{n}_post", cyl(0.035, 0.035, 2.4, 24).at((x, KERB_H, z)), "pole_grey")
    if shape == "octagon":
        g = cyl(0.42, 0.42, 0.04, 8, True).at(ry=22.5).at(rx=90)
    elif shape == "triangle":
        g = hull([(0, .45, 0), (-.5, -.35, 0), (.5, -.35, 0), (0, .45, .04), (-.5, -.35, .04), (.5, -.35, .04)])
    else:
        g = box(1.0, .3, .04, .01)
    add(f"sign_{n}_plate_{name}", g.at((x, KERB_H + 2.2, z + 0.06)), face_mat, lab(cls, "wayfinding", None, ["sign"]))
    if shape == "octagon":
        add(f"sign_{n}_text_bar", box(0.5, .08, .02).at((x, KERB_H + 2.2, z + .09)), "sign_white")
    if shape == "triangle":
        add(f"sign_{n}_inner", hull([(0, .3, 0), (-.34, -.22, 0), (.34, -.22, 0), (0, .3, .02), (-.34, -.22, .02), (.34, -.22, .02)]).at((x, KERB_H + 2.2, z + .1)), "sign_white")
sign_post(1, -6.0, 4.6, "octagon", "sign_red", "stop", "stop sign")
sign_post(2, 6.5, 4.6, "triangle", "sign_yellow", "give_way", "road sign")
sign_post(3, 14.0, 4.6, "rect", "sign_blue", "direction", "road sign")
# bollards, bench, bin, bus stop
for k, x in enumerate((-5.4, -4.7, 4.7, 5.4, 18, 19), 1):
    zz = 4.55 if k <= 4 else -4.55
    add(f"bollard_{k}", cyl(0.07, 0.07, 0.8, 24).at((x, KERB_H, zz)), "bollard_yellow", lab("bollard", "hazard"))
add("bench_seat", box(1.6, 0.06, 0.45, 0.01).at((-1.5, 0.5, 6.5)), "wood_bench", lab("bench", "structure_decor"))
add("bench_back", box(1.6, 0.4, 0.05, 0.01).at((-1.5, 0.8, 6.7)), "wood_bench")
add("bench_leg_left", box(0.06, 0.4, 0.4).at((-2.2, 0.35, 6.5)), "pole_grey"); add("bench_leg_right", box(0.06, 0.4, 0.4).at((-0.8, 0.35, 6.5)), "pole_grey")
add("bin_body", cyl(0.25, 0.22, 0.9, 24).at((0.7, KERB_H, 6.6)), "bin_green", lab("bin", "structure_decor"))
add("bin_lid", cyl(0.27, 0.27, 0.06, 24).at((0.7, KERB_H + 0.9, 6.6)), "pole_grey")
BX, BZ = 24, 6.0
add("bus_stop_roof", box(3.4, 0.08, 1.6, 0.02).at((BX, KERB_H + 2.5, BZ)), "shelter_metal", lab("bus stop", "structure_decor"))
add("bus_stop_back_panel", box(3.2, 1.9, 0.04).at((BX, KERB_H + 1.4, BZ + 0.7)), "shelter_glass")
for k, dx in enumerate((-1.6, 1.6), 1):
    add(f"bus_stop_post_{k}", cyl(0.05, 0.05, 2.5, 24).at((BX + dx, KERB_H, BZ - 0.7)), "shelter_metal")
    add(f"bus_stop_post_back_{k}", cyl(0.05, 0.05, 2.5, 24).at((BX + dx, KERB_H, BZ + 0.7)), "shelter_metal")
add("bus_stop_bench", box(2.2, 0.06, 0.4, 0.01).at((BX, KERB_H + 0.5, BZ + 0.45)), "wood_bench")
add("bus_stop_sign_pole", cyl(0.04, 0.04, 2.8, 24).at((BX + 2.4, KERB_H, 4.7)), "pole_grey")
add("bus_stop_sign_plate", box(0.5, 0.5, 0.03, 0.01).at((BX + 2.4, KERB_H + 2.6, 4.76)), "sign_blue", lab("bus stop sign", "wayfinding", None, ["sign"]))

# ---------------- GLB -------------------------------------------------------------------------------------------------
SPAWN, SPAWN_YAW = [-5.0, 1.7, 5.4], -43
def write_glb(path):
    names = list(MATS); mi = {k: i for i, k in enumerate(names)}
    blob = bytearray(); views, accs, meshes, nodes = [], [], [], []
    def push(arr, target):
        b = arr.tobytes(); off = len(blob); blob.extend(b); blob.extend(b"\0" * (-len(b) % 4))
        views.append({"buffer": 0, "byteOffset": off, "byteLength": len(b), "target": target}); return len(views) - 1
    for name, g, mat in MESHES:
        p = g.p.astype(np.float32); nrm = g.n.astype(np.float32); idx = g.i.astype(np.uint32).reshape(-1)
        a0 = len(accs); accs.append({"bufferView": push(p, 34962), "componentType": 5126, "count": len(p), "type": "VEC3", "min": p.min(0).tolist(), "max": p.max(0).tolist()})
        accs.append({"bufferView": push(nrm, 34962), "componentType": 5126, "count": len(nrm), "type": "VEC3"})
        accs.append({"bufferView": push(idx, 34963), "componentType": 5125, "count": len(idx), "type": "SCALAR"})
        meshes.append({"name": name, "primitives": [{"attributes": {"POSITION": a0, "NORMAL": a0 + 1}, "indices": a0 + 2, "material": mi[mat]}]})
        nodes.append({"name": name, "mesh": len(meshes) - 1})
    # the live viewer starts the walk at a GLB node named fp_camera_spawn (a manifest position alone is accepted but not used there)
    th = math.radians(SPAWN_YAW) / 2; nodes.append({"name": "fp_camera_spawn", "translation": SPAWN, "rotation": [0, math.sin(th), 0, math.cos(th)]})
    mats = [{"name": k, "pbrMetallicRoughness": {"baseColorFactor": [*MATS[k]["rgb"], 1], "metallicFactor": MATS[k]["metal"], "roughnessFactor": MATS[k]["rough"]},
             **({"emissiveFactor": MATS[k]["emis"]} if MATS[k]["emis"] else {})} for k in names]
    j = {"asset": {"version": "2.0", "generator": "scripts/make_city_street.py"}, "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}], "nodes": nodes,
         "meshes": meshes, "materials": mats, "accessors": accs, "bufferViews": views, "buffers": [{"byteLength": len(blob)}]}
    js = json.dumps(j, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4)
    path.write_bytes(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(blob), 0x004E4942) + bytes(blob))

if __name__ == "__main__":
    force = "--force" in sys.argv
    targets = [OUT / "scene.glb", OUT / "labels.json", OUT / "manifest.json"]
    if any(t.exists() for t in targets) and not force:
        sys.exit(f"{OUT} already has files; refusing to overwrite (use --force)")
    OUT.mkdir(parents=True, exist_ok=True)
    write_glb(OUT / "scene.glb")
    (OUT / "labels.json").write_text(json.dumps(LABELS, indent=1))
    (OUT / "manifest.json").write_text(json.dumps({
        "file": "scene.glb", "units": "metres", "title": "City street", "description": "A street with a zebra crossing, two traffic lights, a pedestrian signal, six cars, five buildings, trees and street furniture.",
        "spawn": {"node": "fp_camera_spawn", "position": SPAWN, "yaw_deg": SPAWN_YAW}}, indent=1))
    tris = sum(len(g.i) for _, g, _ in MESHES)
    print(f"{len(MESHES)} meshes, {tris} triangles, {len(MATS)} materials, {(OUT / 'scene.glb').stat().st_size / 1e6:.2f} MB; {len(LABELS)} labelled")
    for k in list(LABELS)[:10]: print(" ", k, LABELS[k])
    unl = [n for n, _, _ in MESHES if n not in LABELS]
    print(f"authored {len(LABELS)}, left to name matching/uncertain {len(unl)} (windows, trees, car parts ...); e.g. {unl[:6]}")
