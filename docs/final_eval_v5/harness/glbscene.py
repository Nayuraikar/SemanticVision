"""Minimal GLB reader + CPU raycaster (numpy only; no engine import). Scene units are glTF metres, Y up."""
import json, struct, pathlib, numpy as np
_CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
_NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}

def _node_matrix(n):
    if "matrix" in n: return np.array(n["matrix"], float).reshape(4, 4).T
    T = np.eye(4); S = np.eye(4); R = np.eye(4)
    if "translation" in n: T[:3, 3] = n["translation"]
    if "scale" in n: S[:3, :3] = np.diag(n["scale"])
    if "rotation" in n:
        x, y, z, w = n["rotation"]
        R[:3, :3] = [[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]]
    return T @ R @ S

def srgb(l):
    l = np.clip(np.asarray(l, float), 0, 1)
    return np.where(l <= 0.0031308, 12.92 * l, 1.055 * l ** (1 / 2.4) - 0.055) * 255

class Scene:
    """objs: name -> dict(tris (n,3,3) world, colour_srgb (3,), bmin, bmax). Registry = names of mesh nodes."""
    def __init__(self, path):
        b = pathlib.Path(path).read_bytes(); L = struct.unpack("<I", b[12:16])[0]
        j = json.loads(b[20:20 + L]); off = 20 + L + 8; binb = b[off:]
        def acc(i):
            a = j["accessors"][i]; bv = j["bufferViews"][a["bufferView"]]; n = _NC[a["type"]]; dt = _CT[a["componentType"]]
            s = bv.get("byteOffset", 0) + a.get("byteOffset", 0); st = bv.get("byteStride")
            if st and st != n * np.dtype(dt).itemsize:
                raw = np.frombuffer(binb, np.uint8, count=st * a["count"], offset=s).reshape(a["count"], st)
                return raw[:, :n * np.dtype(dt).itemsize].copy().view(dt).reshape(a["count"], n)
            return np.frombuffer(binb, dt, count=a["count"] * n, offset=s).reshape(a["count"], n)
        self.names, self.objs = [], {}
        for n in j["nodes"]:
            if "mesh" not in n: continue
            m = j["meshes"][n["mesh"]]; pr = m["primitives"][0]
            P = acc(pr["attributes"]["POSITION"]).astype(float)
            I = acc(pr["indices"]).reshape(-1, 3).astype(int) if "indices" in pr else np.arange(len(P)).reshape(-1, 3)
            M = _node_matrix(n); Pw = (np.c_[P, np.ones(len(P))] @ M.T)[:, :3]; tris = Pw[I]
            mj = j["materials"][pr["material"]] if "material" in pr else {"pbrMetallicRoughness": {"baseColorFactor": [.8, .8, .8]}}
            mat = mj["pbrMetallicRoughness"]["baseColorFactor"][:3]; state_dep = "emissiveFactor" in mj or sum(mat) < 0.1   # emissive / very dark: lit colour is runtime state
            nm = n.get("name", f"node{len(self.names)}")
            self.names.append(nm); self.objs[nm] = dict(tris=tris, colour=srgb(mat), state_dep=state_dep, bmin=tris.reshape(-1, 3).min(0), bmax=tris.reshape(-1, 3).max(0))
        allp = np.concatenate([o["tris"].reshape(-1, 3) for o in self.objs.values()])
        self.bmin, self.bmax = allp.min(0), allp.max(0)

    def default_camera(self, az_deg, elev=0.349, fov=45.0, size=(746, 621)):
        """Viewer orbit model (viewer/src/live/controls.ts startOrbit/orbitCamera): target = scene bbox centre, radius = 0.65*diag, fov 45 (fitFov passes aspect>=safe)."""
        t = (self.bmin + self.bmax) / 2; diag = np.linalg.norm(self.bmax - self.bmin); a = np.radians(az_deg); c = np.cos(elev)
        pos = t + 0.65 * diag * np.array([np.sin(a) * c, np.sin(elev), np.cos(a) * c])
        return dict(pos=pos.tolist(), target=t.tolist(), fov=fov, size=list(size))

def _basis(cam):
    pos = np.array(cam["pos"], float); f = np.array(cam["target"], float) - pos; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f); return pos, f, r, u

def pixel_rays(cam, px, py):
    """px,py: pixel-centre coordinates (x right, y DOWN, top-down image). Returns origin, dirs (n,3)."""
    w, h = cam["size"]; pos, f, r, u = _basis(cam); th = np.tan(np.radians(cam["fov"]) / 2)
    ndx = (np.asarray(px, float) + 0.5) / w * 2 - 1; ndy = 1 - (np.asarray(py, float) + 0.5) / h * 2
    d = f[None] + (ndx * th * w / h)[:, None] * r[None] + (ndy * th)[:, None] * u[None]
    return pos, d / np.linalg.norm(d, axis=1, keepdims=True)

def raycast(scene, cam, px, py, with_t=False, only=None):
    """Nearest-hit object index into scene.names (-1 = none) for each pixel. Moller-Trumbore, per object, slab-culled."""
    o, D = pixel_rays(cam, px, py); n = len(D); best = np.full(n, np.inf); who = np.full(n, -1)
    for k, nm in enumerate(scene.names):
        if only is not None and k != only: continue
        ob = scene.objs[nm]; inv = 1 / np.where(np.abs(D) < 1e-12, 1e-12, D)
        t1 = (ob["bmin"] - o) * inv; t2 = (ob["bmax"] - o) * inv
        tn = np.minimum(t1, t2).max(1); tf = np.maximum(t1, t2).min(1); cand = np.where((tf >= np.maximum(tn, 0)) & (tn < best))[0]
        if not len(cand): continue
        Dc = D[cand]; tmin = np.full(len(cand), np.inf)
        for tri in ob["tris"]:
            e1, e2 = tri[1] - tri[0], tri[2] - tri[0]; p = np.cross(Dc, e2); det = p @ e1
            ok = np.abs(det) > 1e-12; idet = np.where(ok, 1 / np.where(ok, det, 1), 0); s = o - tri[0]
            uu = (p @ s.T if False else (p * s).sum(1)) * idet; q = np.cross(s, e1); vv = (Dc @ q.T if False else (Dc * q).sum(1)) * idet
            t = (e2 @ q) * idet; hit = ok & (uu >= 0) & (vv >= 0) & (uu + vv <= 1) & (t > 1e-6); tmin = np.where(hit & (t < tmin), t, tmin)
        upd = tmin < best[cand]; best[cand[upd]] = tmin[upd]; who[cand[upd]] = k
    return (who, best) if with_t else who
