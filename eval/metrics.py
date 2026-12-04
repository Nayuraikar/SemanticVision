"""Phase 5 metrics. Everything is computed from a Cell (A, ids) plus a condition = (D image, per-object medians, cues)."""
import numpy as np, scipy.stats as ss, time
from scipy import ndimage
from skimage.metrics import structural_similarity as ssim, peak_signal_noise_ratio as psnr
from colours import *
from observers import Obs
T_MAIN = 12.0; THRESHOLDS = list(range(6, 21, 2)); CHANGE_DE = 1.0
WEIBULL_TAU, WEIBULL_BETA = 6.0, 2.0   # hand-set psychometric curve (verify citation); no fitted data
def p_discr(d): return 1 - np.exp(-(np.asarray(d) / WEIBULL_TAU) ** WEIBULL_BETA)

def cell_obs(cell, model): return Obs(model, cell.kind, cell.sev)
def pair_dE(obs, ci, cj): return de00(obs(ci), obs(cj))

def confusable_pairs(cell):
    """fixed per cell, independent of condition: near pairs with typical dE00(A) >= 10 that are confusable (< T_MAIN) under M1 or M2"""
    from objects import pairs_near
    P = pairs_near(cell)
    if not P: return []
    i = np.array([p[0] for p in P]); j = np.array([p[1] for p in P]); typ = de00(cell.medA[i], cell.medA[j])
    m1 = pair_dE(cell_obs(cell, "M1"), cell.medA[i], cell.medA[j]); m2 = pair_dE(cell_obs(cell, "M2"), cell.medA[i], cell.medA[j])
    keep = (typ >= 10) & (np.minimum(m1, m2) < T_MAIN)
    return [(int(a), int(b), bool(P[k][2])) for k, (a, b) in enumerate(zip(i, j)) if keep[k]]

# ---------- image fidelity ----------
def _grad(x): g = x.mean(2); gy, gx = np.gradient(g); return np.hypot(gx, gy)
def _hue_emd(hA, wA, hD, wD):
    a = np.histogram(hA, 360, (0, 360), weights=wA)[0]; b = np.histogram(hD, 360, (0, 360), weights=wD)[0]
    a = a / max(a.sum(), 1e-9); b = b / max(b.sum(), 1e-9); F = np.cumsum(a - b); return float(np.abs(F - np.median(F)).sum())
_OPP = np.array([[0.279, 0.720, -0.107], [-0.449, 0.290, -0.077], [0.086, -0.590, 0.501]])
_KER = [([0.921, 0.105, -0.108], [0.0283, 0.133, 4.336]), ([0.531, 0.330], [0.0392, 0.494]), ([0.488, 0.371], [0.0536, 0.386])]
def scielab(Alin, Dlin, ppd=40, ds=4):
    """S-CIELAB (Zhang & Wandell 1997; Johnson-Fairchild kernel parameters, verify) at 1/ds resolution; mean dE76"""
    a = Alin[::ds, ::ds]; d = Dlin[::ds, ::ds]; p = ppd / ds; out = []
    def filt(lin):
        o = xyz(lin) @ _OPP.T; f = np.empty_like(o)
        for c, (w, s) in enumerate(_KER):
            f[..., c] = sum(wi / sum(w) * ndimage.gaussian_filter(o[..., c], si * p, mode="nearest") for wi, si in zip(w, s))
        return f @ np.linalg.inv(_OPP).T
    fa, fd = filt(a), filt(d)
    la = colour.XYZ_to_Lab(np.clip(fa, 1e-6, None), D65); ld = colour.XYZ_to_Lab(np.clip(fd, 1e-6, None), D65)
    return float(np.linalg.norm(la - ld, axis=-1).mean())
import colour
def ms_ssim(a8, d8, scales=3):
    vals = []
    for s in range(scales):
        vals.append(ssim(a8, d8, channel_axis=2, data_range=255)); a8 = a8[::2, ::2].copy() if False else ((a8[:a8.shape[0]//2*2:2, :a8.shape[1]//2*2:2].astype(float) + a8[1:a8.shape[0]//2*2:2, 1:a8.shape[1]//2*2:2]) / 2).astype(np.uint8)
        d8 = ((d8[:d8.shape[0]//2*2:2, :d8.shape[1]//2*2:2].astype(float) + d8[1:d8.shape[0]//2*2:2, 1:d8.shape[1]//2*2:2]) / 2).astype(np.uint8)
    return float(np.exp(np.mean(np.log(np.clip(vals, 1e-6, 1)))))

def fidelity(cell, D, medC, lpips_fn=None):
    A = cell.A; A8, D8 = to8(A), to8(D); r = {}
    r["psnr"] = float(psnr(A8, D8, data_range=255)) if (A8 != D8).any() else 99.0
    sm, smap = ssim(A8, D8, channel_axis=2, data_range=255, full=True); r["ssim"] = float(sm)
    r["ms_ssim"] = ms_ssim(A8, D8)
    sub = (slice(None, None, 2), slice(None, None, 2)); d = de00(A[sub], D[sub]); r["de00_mean"] = float(d.mean()); r["de00_p95"] = float(np.percentile(d, 95))
    r["scielab"] = scielab(A, D); r["oklab_de"] = float(de_ok(A[sub], D[sub]).mean())
    cs = (slice(None, None, 4), slice(None, None, 4)); r["cam16ucs_de"] = float(de_cam(A[cs], D[cs]).mean())
    ga, gd = _grad(A), _grad(D); r["grad_corr"] = float(np.corrcoef(ga.ravel(), gd.ravel())[0, 1]) if ga.std() > 0 and gd.std() > 0 else 1.0
    oa, od = oklab(A[sub]), oklab(D[sub]); ha = (np.degrees(np.arctan2(oa[..., 2], oa[..., 1])) + 360) % 360; hd = (np.degrees(np.arctan2(od[..., 2], od[..., 1])) + 360) % 360
    ca, cd = np.hypot(oa[..., 1], oa[..., 2]), np.hypot(od[..., 1], od[..., 2])
    r["hue_wasserstein"] = _hue_emd(ha.ravel(), ca.ravel(), hd.ravel(), cd.ravel())
    if lpips_fn is not None: r["lpips"] = lpips_fn(A8, D8)
    # per-object masks (visible objects): SSIM-map mean, PSNR and pixel dE00 inside the mask
    ids = cell.ids.astype(int) - 1; dfull = de00(A, D); s_obj, p_obj, d_obj = [], [], []
    for k in cell.vis:
        m = ids == k; mse = ((A[m] - D[m]) ** 2).mean()
        s_obj.append(float(smap[m].mean())); p_obj.append(10 * np.log10(1 / max(mse, 1e-10))); d_obj.append(float(dfull[m].mean()))
    r["obj_ssim"] = float(np.mean(s_obj)) if s_obj else np.nan; r["obj_psnr"] = float(np.mean(np.minimum(p_obj, 99))) if p_obj else np.nan; r["obj_pix_de00"] = float(np.mean(d_obj)) if d_obj else np.nan
    # object level
    v = cell.vis; dd = de00(cell.medA[v], medC[v]); r["obj_de00_mean"] = float(dd.mean()) if len(v) else np.nan
    r["obj_oklab_mean"] = float(de_ok(cell.medA[v], medC[v]).mean()) if len(v) else np.nan
    la, _, ha_ = lch_ok(cell.medA[v]); lc, cc, hc = lch_ok(medC[v]); chrom = lch_ok(cell.medA[v])[1] >= 0.02
    r["obj_hue_shift_mean"] = float(hue_apart(ha_, hc)[chrom].mean()) if chrom.any() else 0.0
    r["share_changed"] = float((dd > CHANGE_DE).mean()) if len(v) else np.nan
    return r

# ---------- naturalness and safety ----------
def naturalness(cell, medC):
    """violations among Tier-2 objects of constrained classes. veg: hue in 85-175 or within 5 deg of original; light: hue shift < 10 deg and |dL| < 0.25"""
    viol = tot = 0; per = {}
    for k in cell.vis:
        if cell.tier1[k] or cell.nat[k] == "free": continue
        La, Ca, Ha = [x[0] if np.ndim(x) else x for x in lch_ok(cell.medA[k:k+1])]; Lc, Cc, Hc = [x[0] for x in lch_ok(medC[k:k+1])]
        if Ca < 0.02 and Cc < 0.02: tot += 1; per.setdefault(cell.cls[k], [0, 0])[1] += 1; continue
        if cell.nat[k] == "veg":
            bad = Cc >= 0.02 and not (85 <= Hc <= 175) and not (hue_apart(Ha, Hc) < 5)
        else: bad = (Ca >= 0.02 and Cc >= 0.02 and hue_apart(Ha, Hc) >= 10) or abs(Lc - La) >= 0.25
        tot += 1; viol += int(bad); per.setdefault(cell.cls[k], [0, 0]); per[cell.cls[k]][0] += int(bad); per[cell.cls[k]][1] += 1
    return dict(nat_viol=viol, nat_total=tot, nat_rate=(viol / tot if tot else 0.0)), per

def safety(cell, medC):
    t1 = [k for k in cell.vis if cell.tier1[k]]
    ch = [k for k in t1 if de00(cell.medA[k], medC[k]) > CHANGE_DE]
    return dict(tier1_n=len(t1), tier1_changed=len(ch), tier1_changed_share=(len(ch) / len(t1) if t1 else 0.0))

LAMP_COL = [("red", "red"), ("amber", "amber|yellow|orange"), ("green", "green")]
def lamp_colour(cell, k):
    import re
    nm = cell.names[k].lower() + " " + cell.cls[k].lower()
    for c, rx in LAMP_COL:
        if re.search(rx, nm): return c
    return None
def lamp_state_discrimination(cell, medC, obs):
    """dE00 in simulation among lit red/amber/green lamps of different colour name (status_indicator objects not 'off')"""
    L = [(k, lamp_colour(cell, k)) for k in cell.vis if cell.labels[k].get("role") == "status_indicator" and cell.state[k] not in ("off",) and lamp_colour(cell, k)]
    d = [float(de00(obs(medC[a]), obs(medC[b]))) for i, (a, ca) in enumerate(L) for (b, cb) in L[i + 1:] if ca != cb]
    return dict(lamp_pairs=len(d), lamp_de_mean=(float(np.mean(d)) if d else np.nan), lamp_de_min=(float(np.min(d)) if d else np.nan))

# ---------- accessibility / separability ----------
def separability(cell, medC, pairs, cue_ids, model, T=T_MAIN):
    """pairs: confusable pairs (i, j, touch). cue_ids: set of object indices that carry a cue"""
    if not pairs: return {}
    i = np.array([p[0] for p in pairs]); j = np.array([p[1] for p in pairs]); o1, o2, om = cell_obs(cell, "M1"), cell_obs(cell, "M2"), cell_obs(cell, model)
    d1, d2 = pair_dE(o1, medC[i], medC[j]), pair_dE(o2, medC[i], medC[j]); dm = d1 if model == "M1" else d2
    rob = (d1 >= T) & (d2 >= T); cue = np.array([(a in cue_ids) or (b in cue_ids) for a, b in zip(i, j)]); assisted = ~rob & cue; unres = ~rob & ~cue
    b = pair_dE(om, cell.medA[i], cell.medA[j])
    out = dict(n_pairs=len(pairs), robust_n=int(rob.sum()), assisted_n=int(assisted.sum()), unresolved_n=int(unres.sum()), sep_m_n=int((dm >= T).sum()), robust=float(rob.mean()), cue_assisted=float(assisted.mean()), unresolved=float(unres.mean()), sep_m=float((dm >= T).mean()),
               de_after=float(dm.mean()), de_before=float(b.mean()), expected_disc=float(p_discr(dm).mean()))
    for t in THRESHOLDS: out[f"robust_T{t}"] = float(((d1 >= t) & (d2 >= t)).mean()); out[f"sep_m_T{t}"] = float((dm >= t).mean())
    return out

def relationship(cell, medC, model):
    v = cell.vis
    if len(v) < 4: return {}
    iu = np.triu_indices(len(v), 1); a, c = medA_pairs(cell, v, iu), medC_pairs(cell, medC, v, iu, model)
    rho = ss.spearmanr(a, c)[0]; tau = ss.kendalltau(a, c)[0]
    s = (a @ c) / max(c @ c, 1e-9); stress = float(np.sqrt(((a - s * c) ** 2).sum() / max((a ** 2).sum(), 1e-9)))
    return dict(spearman=float(rho), kendall=float(tau), stress=stress)
def medA_pairs(cell, v, iu): return de00(cell.medA[v][iu[0]], cell.medA[v][iu[1]])
def medC_pairs(cell, medC, v, iu, model): o = cell_obs(cell, model); return de00(o(medC[v][iu[0]]), o(medC[v][iu[1]]))

def accessibility(cell, medC, model, T=T_MAIN):
    o = cell_obs(cell, model); v = cell.vis; out = {}
    from objects import pairs_near
    P = [p for p in pairs_near(cell) if p[2]]
    if P:
        i = np.array([p[0] for p in P]); j = np.array([p[1] for p in P])
        before = de00(o(cell.medA[i]), o(cell.medA[j])); after = de00(o(medC[i]), o(medC[j])); out["nb_gain"] = float((after - before).mean()); out["nb_after"] = float(after.mean())
        conf = after < T; objs = set(i[conf].tolist()) | set(j[conf].tolist()); area = cell.cnt[v].sum()
        out["confusion_area"] = float(sum(cell.cnt[k] for k in objs) / max(area, 1))
    # distinguishable colours: greedy clusters of simulated object colours at T
    S = o(medC[v]); reps = []
    for k in np.argsort(-cell.cnt[v]):
        if not reps or de00(np.array(reps), np.repeat(S[k:k+1], len(reps), 0)).min() >= T: reps.append(S[k])
    out["distinguishable_colours"] = len(reps)
    # simulated pixel stats (eroded object pixels): hue entropy and MI(class, colour bin)
    m = cell.eroded > 0; px = np.array([0]); 
    return out

def pixel_stats(cell, Dimg, model, rng=np.random.default_rng(0)):
    """hue entropy of the simulated corrected image and mutual information between object class and simulated colour (nats->bits)"""
    o = cell_obs(cell, model); m = np.argwhere(cell.eroded > 0)
    if len(m) == 0: return {}
    sel = m[rng.choice(len(m), min(len(m), 20000), replace=False)]; pix = Dimg[sel[:, 0], sel[:, 1]]; s = o(pix)
    ok = oklab(s); h = (np.degrees(np.arctan2(ok[:, 2], ok[:, 1])) + 360) % 360; c = np.hypot(ok[:, 1], ok[:, 2])
    hist = np.histogram(h[c > 0.02], 12, (0, 360))[0].astype(float); p = hist / max(hist.sum(), 1); ent = float(-(p[p > 0] * np.log2(p[p > 0])).sum())
    cls = cell.eroded[sel[:, 0], sel[:, 1]]; cb = np.digitize(ok[:, 0], [0.3, 0.5, 0.7, 0.85]) * 100 + np.digitize(ok[:, 1], [-0.1, -0.03, 0.03, 0.1]) * 10 + np.digitize(ok[:, 2], [-0.1, -0.03, 0.03, 0.1])
    from sklearn.metrics import mutual_info_score
    return dict(hue_entropy=ent, mi_class_colour=float(mutual_info_score(cls, cb) / np.log(2)))

# ---------- model-observer tasks ----------
SIGMA_L, SIGMA_AB, CUE_P, N_DRAWS = 3.0, 2.0, 0.95, 200   # luminance jitter, chroma noise (Lab units); cue-reading accuracy is an ASSUMPTION (supplementary only)
def _lampclass(cell, k): return lamp_colour(cell, k)
def task_accuracy(cell, medC, model, cue_ids, seed=7):
    rng = np.random.default_rng(seed + cell.cam); o = cell_obs(cell, model); out = {}
    simlab = lab(o(medC))
    def run(inst, labels, protos, name):
        # inst: object idx list; labels: true class per inst; protos: {class: Lab}
        if not inst: return
        accs, accs_cue = [], []
        keys = list(protos); P = np.array([protos[c] for c in keys])
        for k, t in zip(inst, labels):
            sc = np.sqrt(1 + 400 / max(cell.cnt[k], 20)); sd = np.array([SIGMA_L, SIGMA_AB, SIGMA_AB]) * sc
            obs_ = simlab[k] + rng.normal(0, 1, (N_DRAWS, 3)) * sd; pred = np.argmin(((obs_[:, None, :] - P[None]) ** 2).sum(2), 1)
            a = float((np.array(keys)[pred] == t).mean()); accs.append(a); accs_cue.append(CUE_P if k in cue_ids else a)
        out[f"{name}_acc"] = float(np.mean(accs)); out[f"{name}_acc_cue"] = float(np.mean(accs_cue)); out[f"{name}_n"] = len(inst)
    lamps = [(k, _lampclass(cell, k)) for k in cell.vis if cell.labels[k].get("role") == "status_indicator" and cell.state[k] != "off" and _lampclass(cell, k)]
    # T1 red vs green lamp state
    rg = [(k, c) for k, c in lamps if c in ("red", "green")]
    if {c for _, c in rg} == {"red", "green"}:
        protos = {c: simlab[[k for k, cc in rg if cc == c]].mean(0) for c in ("red", "green")}; run([k for k, _ in rg], [c for _, c in rg], protos, "T1_red_green")
    # T2 alarm (red/amber) vs normal (green)
    al = [(k, "alarm" if c in ("red", "amber") else "normal") for k, c in lamps]
    if {c for _, c in al} == {"alarm", "normal"}:
        protos = {c: simlab[[k for k, cc in al if cc == c]].mean(0) for c in ("alarm", "normal")}; run([k for k, _ in al], [c for _, c in al], protos, "T2_alarm_normal")
    # T3 find the target: Tier-1 object vs each touching visible neighbour (2-class nearest prototype on the pair's simulated colours)
    from objects import pairs_near
    accs, accs_cue = [], []
    for i, j, touch in pairs_near(cell):
        if not touch or not (cell.tier1[i] != cell.tier1[j]): continue
        t, nb = (i, j) if cell.tier1[i] else (j, i); P = simlab[[t, nb]]
        for obj, lab_ in ((t, 0), (nb, 1)):
            sc = np.sqrt(1 + 400 / max(cell.cnt[obj], 20)); sd = np.array([SIGMA_L, SIGMA_AB, SIGMA_AB]) * sc
            ob = simlab[obj] + rng.normal(0, 1, (N_DRAWS, 3)) * sd; pred = np.argmin(((ob[:, None, :] - P[None]) ** 2).sum(2), 1); a = float((pred == lab_).mean())
            accs.append(a); accs_cue.append(CUE_P if (obj in cue_ids) else a)
    if accs: out["T3_target_acc"] = float(np.mean(accs)); out["T3_target_acc_cue"] = float(np.mean(accs_cue)); out["T3_target_n"] = len(accs)
    crit = [out[k] for k in ("T1_red_green_acc", "T2_alarm_normal_acc") if k in out]
    if crit: out["critical_acc"] = float(np.mean(crit)); out["critical_acc_cue"] = float(np.mean([out[k.replace("_acc", "_acc_cue")] for k in ("T1_red_green_acc", "T2_alarm_normal_acc") if k in out]))
    return out
