"""Object-level metrics from data/objcolours (g28-g33, severity 1.0): FCR, selectivity, CVC (cross-view consistency), CAM16-UCS vs dE2000 on confusable-object pairs.
Object-level (per-object median linear-sRGB colours from rendered captures), NOT pixel-level. B3 collected but excluded (non-reproducible)."""
import sys, pickle, glob, pathlib, itertools, numpy as np, pandas as pd
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]; D = HERE.parent / "data"; sys.path.insert(0, str(HERE)); sys.path.insert(0, str(ROOT))
import quick3_nanfix as Q   # sets sys.path for colours/sims, installs D27 loader
import stats_lib as SL
from colours import de00
from core.perception.color import linear_to_xyz, xyz_to_cam16ucs, cam16ucs_distance
MAP = {"C0": "identity", "C2": "standard", "C3": "enhanced", "KUHN08": "kuhn08", "MO10": "mo10", "DALT_ER": "error_shift", "B1": "b1", "B6": "b6"}
RAND = [f"C6s{31001 + i}" for i in range(10)]; ORDER = ["identity", "random", "kuhn08", "mo10", "error_shift", "standard", "enhanced", "b1", "b6"]
def cam(rgb): return xyz_to_cam16ucs(linear_to_xyz(np.clip(rgb, 0, 1)), L_A=20.0, Y_b=20.0)
def methods_of(cell):
    md = cell["medD"]; out = {MAP[k]: md[k] for k in MAP if k in md}; out["random"] = [md[k] for k in RAND if k in md]; return out
rows, cvc_rows = [], []
for f in sorted(glob.glob(str(D / "objcolours/*.pkl"))):
    name = pathlib.Path(f).stem; scene, kk = name.split("_"); kind = kk.rstrip("0123456789."); sev = 1.0; data = pickle.load(open(f, "rb"))
    sims = [Q.S.SimObs(s, kind, sev) for s in (("S_BRE",) if kind == "tritan" else ("S_BRE", "S_VIE"))]
    per_obj = {}   # name -> {method -> [(cam, colour)]}
    for camid, cell in sorted(data.items()):
        vis = np.asarray(cell["vis"]); A = cell["medA"]; t1 = np.asarray(cell["tier1"]); conf = np.asarray(cell["conf"]); names = cell["names"]
        neg = np.zeros(len(A), bool); neg[vis] = True; neg &= ~conf; cf = np.zeros(len(A), bool); cf[vis] = True; cf &= conf; allv = np.zeros(len(A), bool); allv[vis] = True
        # P*: all visible pairs, typ>=10, simulated(medA) < 12 under the simulator (object-level pair set; differs from the adjacency-based pair set of the rendered-pixel metrics)
        iu = np.array([(i, j) for i, j in itertools.combinations(vis.tolist(), 2) if not (t1[i] and t1[j])]); 
        Pst = {}
        if len(iu):
            typ = de00(A[iu[:, 0]], A[iu[:, 1]])
            for si, o in enumerate(sims):
                sa = o(np.clip(A, 0, 1)); d0 = de00(sa[iu[:, 0]], sa[iu[:, 1]]); k = (typ >= 10) & (d0 < 12); Pst[si] = (iu[k], d0[k], cam(sa)[...] )
        for meth, D_ in methods_of(cell).items():
            lst = D_ if isinstance(D_, list) else [D_]; recs = []
            for Dm in lst:
                dE = de00(A, Dm); r = dict()
                for thr in (2.0, 5.0):
                    r[f"FCR{thr:g}"] = float((dE[neg] > thr).mean()) if neg.sum() else np.nan
                    r[f"FCR_t1_{thr:g}"] = float((dE[neg & t1] > thr).mean()) if (neg & t1).sum() else np.nan
                r["n_neg"] = int(neg.sum()); r["n_vis"] = int(allv.sum()); r["n_conf"] = int(cf.sum())
                r["selectivity"] = float(dE[cf].sum() / dE[allv].sum()) if dE[allv].sum() > 1e-9 else np.nan
                r["mean_move_all"] = float(dE[allv].mean()); r["mean_move_conf"] = float(dE[cf].mean()) if cf.sum() else np.nan
                g_de, g_cam, rs = [], [], []
                for si, o in enumerate(sims):
                    if si not in Pst or not len(Pst[si][0]): continue
                    P, d0, camA = Pst[si]; sd = o(np.clip(Dm, 0, 1)); d1 = de00(sd[P[:, 0]], sd[P[:, 1]]); c1 = cam16ucs_distance(cam(sd)[P[:, 0]], cam(sd)[P[:, 1]]); c0 = cam16ucs_distance(camA[P[:, 0]], camA[P[:, 1]])
                    g_de.append((d1 - d0).mean()); g_cam.append((c1 - c0).mean()); rs.append((d1 >= 12).mean())
                r["objpairs_n"] = int(max([len(Pst[s][0]) for s in Pst] or [0])); r["objR_dE00"] = float(np.mean(rs)) if rs else np.nan
                r["gain_dE00"] = float(np.mean(g_de)) if g_de else np.nan; r["gain_CAM16UCS"] = float(np.mean(g_cam)) if g_cam else np.nan
                recs.append(r)
            row = {k: float(np.nanmean([x[k] for x in recs])) if not all(np.isnan(x[k]) for x in recs) else np.nan for k in recs[0]}
            rows.append(dict(scene=scene, kind=kind, sev=sev, cam=camid, method=meth, **row))
            for i in np.where(allv)[0]:
                for Dm in (D_ if isinstance(D_, list) else [D_]): per_obj.setdefault((names[i], meth), []).append((camid, Dm[i]))
    for (nm, meth), lst in per_obj.items():
        # lst has (cam, colour) entries; for random several seeds per cam: compute per seed index
        by = {}
        for camid, c in lst: by.setdefault(camid, []).append(c)
        ncam = len(by)
        if ncam < 2: continue
        ns = min(len(v) for v in by.values()); vals = []; worst = []
        for s in range(ns):
            cs = np.array([by[c][s] for c in by]); pr = [de00(cs[a], cs[b]) for a, b in itertools.combinations(range(len(cs)), 2)]; vals.append(np.mean(pr)); worst.append(np.max(pr))
        cvc_rows.append(dict(scene=scene, kind=kind, sev=sev, obj=nm, method=meth, n_cams=ncam, cvc_mean=float(np.mean(vals)), cvc_worst=float(np.mean(worst))))
C = pd.DataFrame(rows); V = pd.DataFrame(cvc_rows)
C.to_csv(D / "objectlevel_cells.csv", index=False); V.to_csv(D / "cvc_objects.csv", index=False)
cov = V[V.method == "identity"].groupby(["scene", "kind"]).size().rename("n_multi_cam_objects").reset_index(); cov.to_csv(D / "cvc_coverage.csv", index=False)
def agg(df, metrics, byscene):
    out = []
    for strat, kinds in (("PD", ["protan", "deutan"]), ("TRI", ["tritan"])):
        x = df[df.kind.isin(kinds)]; st = x.groupby(["method", "scene"])[metrics].mean()
        for (m, mt), v in st.stack().groupby(level=[0, 2]):
            v = v.values; lo, hi = SL.boot_ci(v); out.append(dict(stratum=strat, severity=1.0, method=m, metric=mt, n_scenes=len(v), n_cells_or_objects=int(len(x[x.method == m])), mean=v.mean(), sd=v.std(ddof=1), median=np.median(v), ci_lo=lo, ci_hi=hi))
    return pd.DataFrame(out)
A = agg(C, ["FCR2", "FCR5", "FCR_t1_2", "selectivity", "mean_move_all", "mean_move_conf", "objR_dE00", "gain_dE00", "gain_CAM16UCS"], True)
B = agg(V.rename(columns={"cvc_mean": "CVC_mean_dE00", "cvc_worst": "CVC_worst_dE00"}), ["CVC_mean_dE00", "CVC_worst_dE00"], True)
R = pd.concat([A, B]); R["source"] = "object-level median colours from rendered captures; B3 excluded"; R.to_csv(D / "RESULTS_OBJECTLEVEL.csv", index=False)
# metric agreement dE2000 vs CAM16-UCS (object-level, per cell x method, excluding identity)
from scipy.stats import spearmanr
ag = C[(C.method != "identity")].dropna(subset=["gain_dE00", "gain_CAM16UCS"])
rho = spearmanr(ag.gain_dE00, ag.gain_CAM16UCS)[0]
ms = ag.groupby("method")[["gain_dE00", "gain_CAM16UCS"]].mean(); rho_m = spearmanr(ms.gain_dE00, ms.gain_CAM16UCS)[0]
pd.DataFrame([dict(level="cell x method", n=len(ag), spearman=rho), dict(level="method means", n=len(ms), spearman=rho_m)]).to_csv(D / "cam16_vs_de00_agreement.csv", index=False)
print(R[(R.stratum == "PD") & (R.metric.isin(["FCR2", "selectivity", "CVC_mean_dE00", "gain_dE00", "gain_CAM16UCS"]))].pivot(index="method", columns="metric", values="mean").round(3)); print(rho, rho_m)
