"""Model-observer tasks (pre-reg section 6). Task 1 boundary detection, 2-AFC: a 24x24 patch centred on the boundary of a TOUCHING movable confusable pair vs a null patch inside one of its
objects, both taken from the observer-simulated image (simulator M3 = independent of tuning). Noise sweep, 5 levels: luminance/chroma jitter, blur, viewing distance (downsample), occlusion.
Three model observers trained on DEV scenes only, on no-correction (C0) and random-recolour (C6) images only (never on any method's output): template matcher (LDA-weighted step-edge matched
filter), logistic classifier on simulated colour features, small CNN. Difficulty (noise scale per observer) calibrated on C0, DEV only: mid-level (2) accuracy -> closest to 0.70 within [0.55,0.85]."""
import sys, pathlib, json, numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
from scipy import ndimage
from colours import lab
P = 24; H = P // 2
LEVELS = 5
SCHED = dict(jit=(0, 2, 4, 7, 11), blur=(0, 0.6, 1.2, 2.0, 3.0), down=(1, 1, 2, 2, 3), occ=(0, 0, 0.1, 0.2, 0.3))   # nominal (scale 1); scale multiplies jit/blur/occ; down is integer
def noisy(patch_lab, level, scale, rng):
    x = patch_lab.copy()
    if SCHED["down"][level] > 1:
        d = SCHED["down"][level]; sm = x[: P // d * d, : P // d * d].reshape(P // d, d, P // d, d, 3).mean((1, 3)); x = np.repeat(np.repeat(sm, d, 0), d, 1); x = np.pad(x, ((0, P - x.shape[0]), (0, P - x.shape[1]), (0, 0)), mode="edge")
    s = SCHED["blur"][level] * scale
    if s > 0: x = ndimage.gaussian_filter(x, (s, s, 0), mode="nearest")
    j = SCHED["jit"][level] * scale
    if j > 0: x = x + rng.normal(0, 1, x.shape) * np.array([j, 0.6 * j, 0.6 * j])
    f = min(0.8, SCHED["occ"][level] * scale)
    if f > 0:
        a = int(round(np.sqrt(f) * P)); y0, x0 = rng.integers(0, P - a + 1, 2); x[y0:y0 + a, x0:x0 + a] = x.mean((0, 1))
    return x

def sites(view, rng, n=6):
    """per touching movable confusable pair id (i,j): boundary sites and null sites (y,x) fixed from the A geometry. Cached on the view"""
    if hasattr(view, "_sites"): return view._sites
    ids = view.ids; Hh, W = ids.shape; out = {}
    bd = {}
    for a, b, dy, dx in ((ids[:, :-1], ids[:, 1:], 0, 0), (ids[:-1, :], ids[1:, :], 0, 0)):
        pass
    A, B = ids[:, :-1], ids[:, 1:]; m = (A != B) & (A > 0) & (B > 0); ys, xs = np.where(m)
    for y, x in zip(ys, xs): bd.setdefault((min(A[y, x], B[y, x]) - 1, max(A[y, x], B[y, x]) - 1), []).append((y, x))
    A, B = ids[:-1, :], ids[1:, :]; m = (A != B) & (A > 0) & (B > 0); ys, xs = np.where(m)
    for y, x in zip(ys, xs): bd.setdefault((min(A[y, x], B[y, x]) - 1, max(A[y, x], B[y, x]) - 1), []).append((y, x))
    for (i, j), pts in bd.items():
        pts = [p for p in pts if H <= p[0] < Hh - H and H <= p[1] < W - H]
        if len(pts) < 4: continue
        sel = [pts[k] for k in rng.choice(len(pts), min(n, len(pts)), replace=False)]
        nulls = []
        for k in (i, j):
            mk = ndimage.binary_erosion(ids == k + 1, iterations=H)
            yy, xx = np.where(mk); yy2 = [(a, b) for a, b in zip(yy, xx) if H <= a < Hh - H and H <= b < W - H]
            if yy2: nulls += [yy2[q] for q in rng.choice(len(yy2), min(n, len(yy2)), replace=False)]
        if len(nulls) >= 2: out[(i, j)] = (sel, nulls)
    view._sites = out; return out

def patch_lab(sim_lin, y, x): return lab(sim_lin[y - H:y + H, x - H:x + H])

def features(pl):
    """pl (24,24,3) Lab. -> 9 features: best-orientation half difference |dL,da,db|, patch std of L,a,b, mean gradient magnitude of L,a,b"""
    best = None
    for o in range(4):
        yy, xx = np.indices((P, P)); c = P / 2 - 0.5
        m = [(xx - c) > 0, (yy - c) > 0, (xx - c) + (yy - c) > 0, (xx - c) - (yy - c) > 0][o]
        d = np.abs(pl[m].mean(0) - pl[~m].mean(0)); sc = np.linalg.norm(d)
        if best is None or sc > best[0]: best = (sc, d)
    gy, gx = np.gradient(pl, axis=(0, 1)); return np.concatenate([best[1], pl.reshape(-1, 3).std(0), np.hypot(gx, gy).reshape(-1, 3).mean(0)])

def draw(view, sim_lin, level, scale, rng, reps=3, only=None):
    """returns lists of (feature, Lab patch) for boundary and null patches (reps noise draws per site) for all pairs; plus pair id per row"""
    S = sites(view, np.random.default_rng(7)); rows = []
    for pid, (bs, ns) in S.items():
        if only is not None and pid not in only: continue
        for _ in range(reps):
            b = bs[rng.integers(len(bs))]; n = ns[rng.integers(len(ns))]
            rows.append((pid, noisy(patch_lab(sim_lin, *b), level, scale, rng), noisy(patch_lab(sim_lin, *n), level, scale, rng)))
    return rows

class Template:
    name = "template"
    def fit(s, Xb, Xn):
        d = Xb[:, :3] - Xn[:, :3]; s.w = np.maximum(d.mean(0) / (Xb[:, :3].std(0) + Xn[:, :3].std(0) + 1e-6), 1e-3); return s
    def score(s, F, pl): return F[:, :3] @ s.w
class Logistic:
    name = "logistic"
    def fit(s, Xb, Xn):
        from sklearn.linear_model import LogisticRegression; from sklearn.preprocessing import StandardScaler
        X = np.vstack([Xb, Xn]); y = np.r_[np.ones(len(Xb)), np.zeros(len(Xn))]; s.sc = StandardScaler().fit(X); s.m = LogisticRegression(max_iter=500).fit(s.sc.transform(X), y); return s
    def score(s, F, pl): return s.m.decision_function(s.sc.transform(F))
class CNN:
    name = "cnn"
    def fit(s, Xb, Xn, PLb=None, PLn=None, epochs=12, seed=0):
        import torch, torch.nn as nn
        torch.manual_seed(seed); np.random.seed(seed)
        s.net = nn.Sequential(nn.Conv2d(3, 12, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2), nn.Conv2d(12, 24, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2), nn.Flatten(), nn.Linear(24 * 6 * 6, 32), nn.ReLU(), nn.Linear(32, 1))
        X = torch.tensor(np.concatenate([PLb, PLn]).transpose(0, 3, 1, 2) / 50.0, dtype=torch.float32); y = torch.tensor(np.r_[np.ones(len(PLb)), np.zeros(len(PLn))], dtype=torch.float32)[:, None]
        opt = torch.optim.Adam(s.net.parameters(), 2e-3); lossf = nn.BCEWithLogitsLoss(); n = len(X)
        for ep in range(epochs):
            perm = torch.randperm(n)
            for q in range(0, n, 128):
                ix = perm[q:q + 128]; opt.zero_grad(); l = lossf(s.net(X[ix]), y[ix]); l.backward(); opt.step()
        s.net.eval(); return s
    def score(s, F, pl):
        import torch
        with torch.no_grad(): return s.net(torch.tensor(np.asarray(pl).transpose(0, 3, 1, 2) / 50.0, dtype=torch.float32)).numpy().ravel()

def afc_accuracy(model, rows):
    """rows: list of (pid, boundary Lab patch, null Lab patch) -> 2AFC accuracy (ties 0.5)"""
    if not rows: return np.nan
    pb = np.array([r[1] for r in rows]); pn = np.array([r[2] for r in rows]); fb = np.array([features(p) for p in pb]); fn = np.array([features(p) for p in pn])
    sb, sn = model.score(fb, pb), model.score(fn, pn); return float(np.mean((sb > sn) + 0.5 * (sb == sn)))
def feats_labels(rows):
    pb = np.array([r[1] for r in rows]); pn = np.array([r[2] for r in rows]); return np.array([features(p) for p in pb]), np.array([features(p) for p in pn]), pb, pn
def train_all(train_rows, seed=0):
    Xb, Xn, PLb, PLn = feats_labels(train_rows)
    return {"template": Template().fit(Xb, Xn), "logistic": Logistic().fit(Xb, Xn), "cnn": CNN().fit(Xb, Xn, PLb, PLn, seed=seed)}
def accuracy_curve(models, view, sim_lin, scales, rng, reps=3, only=None):
    """per model: accuracy at each of the 5 levels + AUC (mean of levels, trapezoid on level index normalised) for one (view, image, simulator)"""
    out = {}
    for name, m in models.items():
        acc = [afc_accuracy(m, draw(view, sim_lin, lv, scales[name], rng, reps, only)) for lv in range(LEVELS)]
        out[name] = dict(acc=acc, auc=float(np.trapezoid(acc, dx=1) / (LEVELS - 1)) if not np.isnan(acc).any() else np.nan)
    return out
