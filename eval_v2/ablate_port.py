"""COPY of eval/enh.py with configurable target floor/ceiling (tmin, tmax) for the Phase 3 threshold ablation; otherwise identical. Original docstring: Eval-side reimplementation (port) of the Enhanced Tier-2 pass (viewer/src/live/paletteCorrectorEnhanced.ts, enhanceEntries) for ablations.
APPROXIMATIONS (stated in docs/EVALUATION.md): no object clustering; v2's colours come from the app's Standard (C2) capture at the same camera;
priority is an eval-side proxy (Tier 1 = 1.0, else 0.3 + 0.7 * min(1, pixels / 5% of object pixels)); 'near' = centroid distance < 0.5 x diagonal;
hidden objects for A5 are objects visible in other cameras of the same scene/observer."""
import numpy as np
from colours import *
from observers import Obs
CFG = dict(dl=0.25, hue=90.0, rng=0.3, step=0.02, order=True, lock=True, cap=True, vis=True, tmin=12.0, tmax=25.0)
HUELESS, GREY_C, MIN_GAIN, MAX_PAIRS, SWEEPS, MARGIN, PAIR_TYP, PROTECT_DE, PROTECT_CAP, EPS = 0.02, 0.08, 0.5, 80, 6, 1.0, 10.0, 8.0, 12.0, 1e-6
VEG_HUE = (85, 175)
def _lch(o): return o[..., 0], np.hypot(o[..., 1], o[..., 2]), (np.degrees(np.arctan2(o[..., 2], o[..., 1])) + 360) % 360

def enhance(names, medA, med_v2, tier1, nat, cls, prio, obs, kind, cfg, visible_mask=None, near=None, hidden=None):
    """names..prio: arrays over entries (n). med_v2: v2 colours (n,3) (NaN -> use medA). returns final colours (n,3): changed Tier-2 (or all when lock off) else v2 colour."""
    n = len(names); c = {**CFG, **cfg}
    mov = ~tier1 if c["lock"] else np.ones(n, bool)
    mode = np.where(nat == "free", 0, np.where(nat == "veg", 2, 1)); mode = mode if c["cap"] else np.zeros(n, int)
    v2 = np.where(np.isnan(med_v2), medA, med_v2)
    ok0 = oklab(medA); L0, C0, H0 = _lch(ok0)
    lab0 = lab(medA); sim0 = lab(obs(medA)); 
    def dE(a, b): return colour.delta_E(a, b, method="CIE 2000")
    before0 = np.array([dE(np.repeat(sim0[i:i+1], n, 0), sim0) for i in range(n)])
    typ = np.array([dE(np.repeat(lab0[i:i+1], n, 0), lab0) for i in range(n)])
    def valid(i, x):
        L, C, H = _lch(x)
        ok = (np.abs(L - ok0[i, 0]) <= c["dl"] + EPS)
        lin_ = oklab_to_lin(x); ok &= ((lin_ >= -1e-6) & (lin_ <= 1 + 1e-6)).all(1)
        if C0[i] < HUELESS: ok &= C <= GREY_C
        else: ok &= ~((C >= HUELESS) & (hue_apart(H, H0[i]) > c["hue"] + EPS))
        if mode[i] == 2 and C0[i] >= 0: ok &= ~((C >= HUELESS) & ((H < VEG_HUE[0]) | (H > VEG_HUE[1])) & ~((C0[i] >= HUELESS) & (hue_apart(H, H0[i]) < 5)))
        return ok, lin_
    cur_lin = np.array([ (v2[i] if (not mov[i]) else (v2[i] if (de00(v2[i], medA[i]) > 1e-3 and valid(i, oklab(v2[i])[None])[0][0]) else medA[i])) for i in range(n)])
    cur_sim = lab(obs(cur_lin))
    # pairs
    pairs = []
    for i in range(n):
        for j in range(i + 1, n):
            if cls[i] == cls[j] or (typ[i, j] < PAIR_TYP): continue
            if not mov[i] and not mov[j] and not (tier1[i] or tier1[j]): continue
            if c["vis"] and near is not None and not near[i, j]: continue
            target = min(max(c["tmax"], c["tmin"]), max(c["tmin"], typ[i, j])); pairs.append(dict(i=i, j=j, rank=min(prio[i], prio[j]) if c["order"] else 0.0, typ=typ[i, j], target=target, need=target + MARGIN, before=before0[i, j]))
    conf = [p for p in pairs if p["before"] < p["target"] and (mov[p["i"]] or mov[p["j"]])]
    conf.sort(key=lambda p: (-p["rank"], p["before"], names[p["i"]]))
    work = conf[:MAX_PAIRS]
    pair_of = [[p for p in pairs if p["i"] == i or p["j"] == i] for i in range(n)]
    apart = lambda p: float(dE(cur_sim[p["i"]:p["i"]+1], cur_sim[p["j"]:p["j"]+1])[0])
    second = 1 if kind == "tritan" else 2; nL = int(round(c["dl"] / c["step"])); nD = int(round(c["rng"] / c["step"]))
    def grid(i):
        ls = np.arange(-nL, nL + 1) * c["step"]; ds = np.arange(0 if mode[i] == 1 else -nD, 1 if mode[i] == 1 else nD + 1) * c["step"]
        X = np.repeat(ok0[i][None], len(ls) * len(ds), 0); X[:, 0] += np.repeat(ls, len(ds)); X[:, second] += np.tile(ds, len(ls)); return X
    def allowed(i, s_sim):  # s_sim (K,3) Lab of candidate sims -> bool (K,)
        K = len(s_sim); d = np.stack([dE(s_sim, np.repeat(cur_sim[j:j+1], K, 0)) for j in range(n)], 1); d[:, i] = np.inf
        okm = np.ones(K, bool)
        prot = (before0[i] >= PROTECT_DE); prot[i] = False
        floor = np.minimum(before0[i], PROTECT_CAP)
        okm &= ~((d < floor[None] - EPS) & prot[None]).any(1)
        for p in pair_of[i]:
            j = p["j"] if p["i"] == i else p["i"]; a = apart(p)
            if a >= p["need"] - EPS: okm &= d[:, j] >= p["need"] - EPS
            if tier1[j] and c["lock"]: okm &= ~((d[:, j] < min(p["before"], p["need"]) - EPS) & (d[:, j] < a - EPS))
        return okm
    def move(i, p):
        j = p["j"] if p["i"] == i else p["i"]; start = apart(p)
        X = grid(i); ok, lin_ = valid(i, X); X, lin_ = X[ok], lin_[ok]
        if len(X) == 0: return False
        ssim_ = lab(obs(lin_)); d = dE(ssim_, np.repeat(cur_sim[j:j+1], len(X), 0)); gain = d >= start + MIN_GAIN
        cost = np.linalg.norm(X - ok0[i], axis=1); reach = gain & (d >= p["need"] - EPS)
        order = np.argsort(np.where(reach, cost, np.inf + 0 * cost))
        cand = np.where(gain)[0]
        if len(cand) == 0: return False
        okm = np.zeros(len(X), bool); okm[cand] = allowed(i, ssim_[cand])
        r = np.where(reach & okm)[0]
        if len(r): k = r[np.argmin(cost[r])]; res = "met"
        else:
            b = np.where(gain & okm & ~reach)[0]
            if not len(b): return False
            k = b[np.argmax(d[b])]; res = "partial"
        cur_lin[i] = lin_[k]; cur_sim[i] = ssim_[k]; return res
    failed = set()
    for sweep in range(SWEEPS):
        changed = False
        for pi, p in enumerate(work):
            if apart(p) >= p["need"] - EPS or (pi in failed and sweep > 0 and not changed): continue
            i, j = p["i"], p["j"]
            lo_hi = ([i, j] if (prio[i] < prio[j] or (prio[i] == prio[j] and names[i] > names[j])) else [j, i]) if c["order"] else [i, j]
            did = False
            for k in lo_hi:
                if not mov[k] or apart(p) >= p["need"] - EPS: continue
                if move(k, p): did = True
            if did: changed = True
            else: failed.add(pi)
        if not changed: break
    final = np.where((de00(cur_lin, medA) > 1e-3)[:, None] & mov[:, None], cur_lin, np.where(mov[:, None], medA, v2))
    return final, dict(pairs=len(work), met=sum(apart(p) >= p["need"] - EPS for p in work), dropped=max(0, len(conf) - MAX_PAIRS))
