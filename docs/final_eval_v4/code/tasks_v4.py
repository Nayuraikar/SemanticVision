"""V4 computational task observers. EVERY result: simulated observer, not human.
Task A (separation-dependent): colour-only segmenter on the simulated-CVD render: SLIC superpixels (Lab) + single-linkage merge of adjacent superpixels whose mean-colour dE00 < TAU; score = adjusted Rand index vs the id buffer (foreground pixels), plus pair-separation fraction over given pairs.
Task B (colour-semantics-dependent): legend matching. A coded object (label family+state, not legend) is assigned the state of the nearest legend swatch (same family, same image) by dE00 on the simulated render median colours. A method that changes meaning (object recoloured, legend not) fails.
Task B-CLIP (secondary): zero-shot CLIP ViT-B/32 (cached openai/clip-vit-base-patch32) on object crops with prompts '<state> <noun>'.
sim: callable linear-sRGB -> linear-sRGB, or None (normal vision)."""
import sys, pathlib, numpy as np
from skimage.segmentation import slic
from skimage.color import rgb2lab
from sklearn.metrics import adjusted_rand_score
from scipy.ndimage import binary_erosion
ROOT = pathlib.Path(__file__).resolve().parents[3]; sys.path.insert(0, str(ROOT / "eval"))
from colours import de00
TAU = 12.0   # dE00: the project's existing discriminability threshold M.T_MAIN (eval_v2/metrics2.py); NOT tuned (a ARI-based tuning rule on v3_2 originals gave 2, which merges nothing; logs/tune_tau_v32.log)
N_SLIC, COMPACT, MIN_PX = 500, 10.0, 60
def to_srgb(x):
    x = np.clip(x, 0, 1); return np.where(x <= 0.0031308, 12.92 * x, 1.055 * x ** (1 / 2.4) - 0.055)
def simulate(img_lin, sim): return img_lin if sim is None else np.clip(sim(img_lin.reshape(-1, 3)).reshape(img_lin.shape), 0, 1)
def segment(img_lin, sim, tau=TAU, seed=0):
    s = simulate(img_lin, sim); sp = slic(to_srgb(s), n_segments=N_SLIC, compactness=COMPACT, start_label=0, convert2lab=True, channel_axis=-1, enforce_connectivity=True)
    k = int(sp.max()) + 1; cnt = np.bincount(sp.ravel(), minlength=k).astype(float); mean = np.stack([np.bincount(sp.ravel(), s[..., c].ravel(), k) / np.maximum(cnt, 1) for c in range(3)], 1)   # linear mean colour
    par = list(range(k))
    def f(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    ed = set()
    for a, b in ((sp[:, :-1], sp[:, 1:]), (sp[:-1, :], sp[1:, :])):
        m = a != b; ed |= set(zip(np.minimum(a[m], b[m]).tolist(), np.maximum(a[m], b[m]).tolist()))
    ed = np.array(sorted(ed)); dd = de00(mean[ed[:, 0]], mean[ed[:, 1]])
    for (a, b), d in zip(ed.tolist(), dd.tolist()):
        if d < tau: par[f(a)] = f(b)
    root = np.array([f(i) for i in range(k)]); return root[sp]
def task_a(img_lin, ids, sim, pairs=None, tau=TAU):
    seg = segment(img_lin, sim, tau); fg = ids > 0; ari = float(adjusted_rand_score(ids[fg], seg[fg])); out = dict(ari=ari)
    if pairs is not None and len(pairs):
        sep = []
        for i, j in pairs:
            mi, mj = ids == i + 1, ids == j + 1
            if mi.sum() < MIN_PX or mj.sum() < MIN_PX: continue
            si, sj = np.bincount(seg[mi]).argmax(), np.bincount(seg[mj]).argmax(); sep.append(float(si != sj))
        out["pair_sep"] = float(np.mean(sep)) if sep else np.nan; out["n_pair_sep"] = len(sep)
    return out
def obj_median_lab(img_lin, ids, k):
    m = binary_erosion(ids == k + 1, iterations=1)
    if m.sum() < MIN_PX: m = ids == k + 1
    if m.sum() < MIN_PX: return None
    return np.median(img_lin[m], 0)
def task_b(img_lin, ids, sim, labels, names):
    """labels: list of label dicts aligned with names (object index k -> id k+1). Returns dict(acc, n, per_family)"""
    s = simulate(img_lin, sim); med = {}
    for k, l in enumerate(labels):
        if l.get("family") and l.get("state"):
            c = obj_median_lab(s, ids, k)
            if c is not None: med[k] = c
    fam = {}
    for k, c in med.items(): fam.setdefault(labels[k]["family"], []).append(k)
    credit, nobj, per = [], 0, {}
    for f, ks in fam.items():
        leg = [k for k in ks if labels[k].get("legend")]; obj = [k for k in ks if not labels[k].get("legend")]
        if len(leg) < 2: continue
        L = np.array([med[k] for k in leg]); st = [labels[k]["state"] for k in leg]
        for k in obj:
            if labels[k]["state"] not in st: continue
            d = np.array([float(de00(med[k][None], L[q][None])[0]) for q in range(len(leg))]); best = d.min(); tied = [st[q] for q in range(len(leg)) if d[q] <= best + 1.0]
            c = (1.0 / len(tied)) if labels[k]["state"] in tied else 0.0; credit.append(c); per.setdefault(f, []).append(c)
    return dict(acc=float(np.mean(credit)) if credit else np.nan, n=len(credit), per_family={f: float(np.mean(v)) for f, v in per.items()})
NOUN = {"signal": "traffic signal light", "led": "status LED", "region": "map region", "sign": "sign", "cable": "electrical cable", "fruit": "fruit"}
_CLIP = {}
def clip_model():
    if not _CLIP:
        import torch; from transformers import CLIPModel, CLIPProcessor
        torch.set_num_threads(2); _CLIP["m"] = CLIPModel.from_pretrained("openai/clip-vit-base-patch32", local_files_only=True).eval(); _CLIP["p"] = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32", local_files_only=True)
    return _CLIP["m"], _CLIP["p"]
STATES = {"signal": ["red", "amber", "green"], "led": ["red", "green", "blue"], "region": ["blue", "green", "red", "yellow"], "sign": ["blue", "white", "green", "red"], "cable": ["red", "blue", "green", "yellow"], "fruit": ["red", "green", "yellow"]}
CLIPNAME = {"fault": "red", "ok": "green", "standby": "blue", "water": "blue", "forest": "green", "urban": "red", "desert": "yellow", "ripe": "red", "unripe": "green", "overripe": "yellow"}
def task_b_clip(img_lin, ids, sim, labels):
    import torch; from PIL import Image
    m, p = clip_model(); s = (to_srgb(simulate(img_lin, sim)) * 255 + .5).astype(np.uint8); crops, truth, fams = [], [], []
    for k, l in enumerate(labels):
        if l.get("family") and not l.get("legend") and l["family"] in NOUN:
            mk = ids == k + 1
            if mk.sum() < MIN_PX: continue
            ys, xs = np.where(mk); pad = 6; y0, y1, x0, x1 = max(ys.min() - pad, 0), ys.max() + pad, max(xs.min() - pad, 0), xs.max() + pad; crops.append(Image.fromarray(s[y0:y1, x0:x1]).resize((224, 224)))
            truth.append(CLIPNAME.get(l["state"], l["state"])); fams.append(l["family"])
    if not crops: return dict(acc=np.nan, n=0)
    ok = []
    with torch.no_grad():
        for f in set(fams):
            idx = [i for i, x in enumerate(fams) if x == f]; texts = [f"a photo of a {c} {NOUN[f]}" for c in STATES[f]]
            inp = p(text=texts, images=[crops[i] for i in idx], return_tensors="pt", padding=True); lg = m(**inp).logits_per_image; pred = lg.argmax(1).tolist()
            ok += [float(STATES[f][pr] == truth[i]) for i, pr in zip(idx, pred)]
    return dict(acc=float(np.mean(ok)), n=len(ok))
