"""Track B metrics (pre-reg section 4). Object-level separability and relationship metrics under M1/M2/M3, movable-pair headline, composite J.
Image fidelity reuses eval/metrics.py (Track A eval code: colour-science, scikit-image, scipy; not corrector code) on a Cell whose tier1/nat are the corrector's rules."""
import sys, pathlib, numpy as np, scipy.stats as ss
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
from colours import de00, to8
from observers2 import Obs, MODELS
import cells, constraints
T_MAIN, PAIR_TYP = 12.0, 10.0
def p_discr(d): return 1 - np.exp(-(np.asarray(d) / 6.0) ** 2)

class View:
    """one scene x camera (observer independent)"""
    def __init__(s, cell):
        s.cell = cell; s.scene, s.cam = cell.scene, cell.cam; s.names = cell.names; s.n = len(cell.names); s.medA = cell.medA; s.cnt = cell.cnt; s.vis = np.asarray(cell.vis)
        s.tier1 = cell.tier1; s.nat = cell.nat; s.labels = cell.labels; s.cls = cell.cls; s.A = cell.A; s.ids = cell.ids
        s.pairs = pairs_with_boundary(cell)    # (i, j, touch, boundary_px)
        s.t1_mismatch = [cell.names[k] for k in cell.vis if cell.tier1[k] != cell.tier1_eval[k]]
        s.movable = ~s.tier1
        s.pure = np.zeros(s.n, bool)     # purity gate for pixel-based Tier-1 readback: >= 150 eroded px and A std <= 0.15 (diagnose_h2)
        for k in s.vis:
            m = cell.eroded == k + 1
            s.pure[k] = m.sum() >= 150 and float(cell.A[m].std(0).mean()) <= 0.15
    def conf_pairs(s, obs3):
        """confusable pairs for this observer triple: near, typical dE00 >= 10, simulated dE00 < 12 under >= 1 model. returns (P, typ, sims(3,len))"""
        if not s.pairs: return np.zeros((0, 2), int), np.zeros(0), np.zeros((3, 0))
        P = np.array([(p[0], p[1]) for p in s.pairs]); typ = de00(s.medA[P[:, 0]], s.medA[P[:, 1]])
        sims = np.stack([de00(o(s.medA[P[:, 0]]), o(s.medA[P[:, 1]])) for o in obs3]); keep = (typ >= PAIR_TYP) & (sims.min(0) < T_MAIN)
        return P[keep], typ[keep], sims[:, keep]

def pairs_with_boundary(cell, frac=0.25):
    """near pairs (eval/objects.pairs_near rule) with shared-boundary pixel count"""
    base = pairs_near(cell, frac); ids = cell.ids; cnt = {}
    for a, b in ((ids[:, :-1], ids[:, 1:]), (ids[:-1, :], ids[1:, :])):
        m = (a != b) & (a > 0) & (b > 0); lo, hi = np.minimum(a[m], b[m]), np.maximum(a[m], b[m])
        for x, y in zip(lo.tolist(), hi.tolist()): cnt[(x, y)] = cnt.get((x, y), 0) + 1
    return [(i, j, t, cnt.get((i + 1, j + 1), 0)) for i, j, t in base]
from objects import pairs_near

def sim_pair_de(obs, medX, P): return de00(obs(medX[P[:, 0]]), obs(medX[P[:, 1]]))

def separability(view, medD, obs3, P=None, movable_only=True):
    P, typ, simA = view.conf_pairs(obs3) if P is None else P
    if movable_only and len(P): mv = ~(view.tier1[P[:, 0]] & view.tier1[P[:, 1]]); P, typ, simA = P[mv], typ[mv], simA[:, mv]
    r = dict(n_pairs=len(P))
    if not len(P): return r
    simD = np.stack([sim_pair_de(o, medD, P) for o in obs3])
    for k, m in enumerate(MODELS): r[f"R_{m}"] = float((simD[k] >= T_MAIN).mean()); r[f"gain_{m}"] = float((simD[k] - simA[k]).mean()); r[f"de_{m}"] = float(simD[k].mean()); r[f"disc_{m}"] = float(p_discr(simD[k]).mean())
    r["R_all"] = float((simD >= T_MAIN).all(0).mean()); r["R_any"] = float((simD >= T_MAIN).any(0).mean()); r["min_de_all"] = float(simD.min(0).mean())
    for T in (6, 8, 10, 14, 16, 18, 20): r[f"R_M2_T{T}"] = float((simD[1] >= T).mean())
    return r

def relationship(view, medD, obs, P):
    """confusable-subset relationship preservation: typical-vision distances of the ORIGINAL colours vs simulated distances of the corrected colours,
    over all pairs inside the subset of objects that take part in a confusable pair. Spearman, Kendall tau, Kruskal stress-1, neighbour rank preservation"""
    S = sorted({int(k) for p in P for k in p}) if len(P) else []
    if len(S) < 3: return {}
    iu = np.triu_indices(len(S), 1); a = medA = view.medA[S]; dA = de00(a[iu[0]], a[iu[1]]) if False else None
    A = view.medA[S]; X = obs(medD[S]); dA = de00(A[:, None, :].repeat(len(S), 1), A[None].repeat(len(S), 0))
    dD = de00(X[:, None, :].repeat(len(S), 1), X[None].repeat(len(S), 0)); u, v = dA[iu], dD[iu]
    r = dict(spearman_sub=float(ss.spearmanr(u, v)[0]), kendall_sub=float(ss.kendalltau(u, v)[0]))
    s_ = (u * v).sum() / max((u * u).sum(), 1e-9); r["stress_sub"] = float(np.sqrt(((v - s_ * u) ** 2).sum() / max((v * v).sum(), 1e-9)))
    nn = []
    for i in range(len(S)):
        idx = [j for j in range(len(S)) if j != i]
        if len(idx) >= 3: nn.append(ss.spearmanr(dA[i, idx], dD[i, idx])[0])
    r["nn_rank_sub"] = float(np.nanmean(nn)) if nn else np.nan
    return r

def recolour(view, medD, shape=None):
    """image from per-object target colours: A pixels scaled per channel by new/old median (keeps shading); unchanged where medD == medA; shape: optional (A, idx) override"""
    A, ids = (view.A, view.ids) if shape is None else shape
    ratio = np.ones((view.n + 1, 3))
    for k in view.vis:
        ratio[k + 1] = medD[k] / np.maximum(view.medA[k], 1e-4)
    return np.clip(A * ratio[ids.astype(int)], 0, 1)

def ssim_ab(A, D):
    from skimage.metrics import structural_similarity as ssim
    return float(ssim(to8(A), to8(D), channel_axis=2, data_range=255))

def composite(R, F, K, N, T): return 0.35 * R + 0.25 * F + 0.20 * max(0.0, K) + 0.10 * N + 0.10 * T

def tier1_changed(view, medD, mode):
    ks = [k for k in view.vis if view.tier1[k]]
    if mode == 'exact': ch = [k for k in ks if np.abs(medD[k] - view.medA[k]).max() > 1e-6]; return len(ch), len(ks)
    ks = [k for k in ks if view.pure[k]]; ch = [k for k in ks if float(de00(view.medA[k], medD[k])) > 1.0]; return len(ch), len(ks)

def cell_scores(view, medD, obs3, F=None, t1mode='exact'):
    """object-level scores + composite for one observer triple. F = SSIM (given) else 1.0 placeholder is NOT used: caller supplies"""
    P = view.conf_pairs(obs3); sep = separability(view, medD, obs3, P); v = constraints.violations(view.medA, medD, view.nat, view.tier1, view.vis)
    rel = relationship(view, medD, obs3[0], P[0]); n_t2 = max(v["n_t2"], 1); t1c, t1n = tier1_changed(view, medD, t1mode)
    out = {**sep, **rel, "viol_nat": v["nat"], "viol_cap": v["cap"], "viol_nan": v["nan"], "tier1_changed": t1c, "tier1_n": t1n, "nat_rate": v["nat"] / n_t2}
    out["tier1_share"] = t1c / t1n if t1n else 0.0
    if F is not None and "R_M1" in out:
        out["F"] = F; out["J_M1M2"] = composite(0.5 * (out["R_M1"] + out["R_M2"]), F, out.get("kendall_sub", 0.0) or 0.0, 1 - out["nat_rate"], 1 - out["tier1_share"])
        out["J_all"] = composite(out["R_all"], F, out.get("kendall_sub", 0.0) or 0.0, 1 - out["nat_rate"], 1 - out["tier1_share"])
    return out
