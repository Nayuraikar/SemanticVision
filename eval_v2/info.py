"""Information metrics: mutual information between object class and simulated colour bin (12 hue x 3 lightness bins, Oklab), hue entropy of simulated colours, and a logistic classifier (train DEV, test TEST)
predicting the object class (classes with >= 6 DEV objects) from the simulated Lab colour: accuracy and macro one-vs-rest AUC. Per condition. usage: info.py --conds C0,C3,B2 --tag info"""
import sys, json, pathlib, argparse, warnings, numpy as np, pandas as pd
warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
import cells, metrics2 as M, run_eval as RE, splits
from colours import lab, oklab
from sklearn.linear_model import LogisticRegression; from sklearn.metrics import roc_auc_score
def H(p): p = p[p > 0]; return float(-(p * np.log2(p)).sum())
def colour_bins(sim):
    o = oklab(sim); h = (np.degrees(np.arctan2(o[:, 2], o[:, 1])) + 360) % 360; c = np.hypot(o[:, 1], o[:, 2]); hb = np.where(c < 0.02, 12, (h // 30).astype(int)); lb = np.clip((o[:, 0] * 3).astype(int), 0, 2); return hb * 3 + lb, h, c
def cell_info(view, medD, obs):
    v = view.vis; sim = obs(np.where(np.isnan(medD[v]), view.medA[v], medD[v])); b, h, c = colour_bins(sim); cls = np.array([view.cls[k] for k in v])
    pc = pd.Series(cls).value_counts(normalize=True).values; hc = H(pc); cond = 0.0
    for bb in np.unique(b): m = b == bb; cond += m.mean() * H(pd.Series(cls[m]).value_counts(normalize=True).values)
    hh = np.histogram(h[c >= 0.02], bins=36, range=(0, 360))[0]; return dict(mi_class_colour=hc - cond, hue_entropy=H(hh / max(hh.sum(), 1))), sim, cls
def gather(scenes, conds, kinds, sevs, cams_per=3):
    R = []
    for sc in scenes:
        for cam in cells.cams_of(sc)[:cams_per]:
            for kind in kinds:
                for sev in sevs:
                    try:
                        for view, cond, medD, img, cues, t in RE.outputs(sc, cam, kind, sev, conds):
                            obs = RE.Obs("M3", kind, sev); mi, sim, cls = cell_info(view, medD, obs); R.append((sc, cam, kind, sev, cond, mi, sim, cls))
                    except Exception: continue
    return R
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--conds", required=True); ap.add_argument("--tag", default="info"); a = ap.parse_args(); conds = a.conds.split(",")
    dev = gather(splits.DEV, conds, ("deutan", "protan"), (0.5, 0.7)); test = gather(splits.TEST, conds, ("deutan", "protan"), (0.5, 0.7)); rows = []
    for c in conds:
        d = [r for r in dev if r[4] == c]; t = [r for r in test if r[4] == c]
        for r in t: rows.append(dict(scene=r[0], cam=r[1], kind=r[2], sev=r[3], cond=c, split="test", **r[5]))
        if not d or not t: continue
        X = lab(np.vstack([r[6] for r in d])); y = np.concatenate([r[7] for r in d]); keep = pd.Series(y).value_counts(); keep = set(keep[keep >= 6].index); m = np.array([v in keep for v in y])
        clf = LogisticRegression(max_iter=1000).fit(X[m], y[m]); Xt = lab(np.vstack([r[6] for r in t])); yt = np.concatenate([r[7] for r in t]); mt = np.array([v in keep for v in yt])
        if mt.sum() < 5: continue
        pr = clf.predict_proba(Xt[mt]); acc = float((clf.classes_[pr.argmax(1)] == yt[mt]).mean()); aucs = []
        for i, k in enumerate(clf.classes_):
            z = (yt[mt] == k)
            if 0 < z.sum() < len(z): aucs.append(roc_auc_score(z, pr[:, i]))
        rows.append(dict(scene="ALL", cam=-1, kind="-", sev=-1, cond=c, split="test", clf_acc=acc, clf_auc=float(np.mean(aucs)) if aucs else np.nan, n_test=int(mt.sum()), n_classes=len(keep)))
    pd.DataFrame(rows).to_csv(ROOT / "eval_v2" / "results" / f"{a.tag}.csv", index=False); print(pd.DataFrame(rows).groupby("cond")[["mi_class_colour", "hue_entropy", "clf_acc", "clf_auc"]].mean().round(3))
