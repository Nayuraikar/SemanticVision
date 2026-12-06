"""QUICK2 (plan sha in QUICK2_PLAN.sha256). Run: ../../../.venv/bin/python quick2.py   (cwd quick2/). Read-only on frozen data; Standard/Enhanced only."""
import sys, pathlib, itertools, json, numpy as np, pandas as pd
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]
sys.path.insert(0, str(ROOT/"docs/final_eval_v4/code")); import fliploader; fliploader.install()
for p in ("docs/final_eval_v3/v3_3/code","docs/final_eval_v3/v3_2/code","docs/final_eval_v3/code"): sys.path.insert(0, str(ROOT/p))
import cells, metrics2 as M, sims_v3 as S
from observers2 import Obs
from colours import de00
V33 = ROOT/"docs/final_eval_v3/v3_3"; cells.ROOTS.insert(0, V33/"data/captures")
SCENES=["g28","g29","g30","g31","g32","g33"]; KINDS=["protan","deutan","tritan"]; SEVS=[0.4,0.7,1.0]
TH=[2.0,5.0]; B=10000; rng=np.random.default_rng(20270301)
def obs_all(kind,sev):
    o=[Obs(n,kind,sev) for n in ("M1","M2","M3")]; o+=[S.SimObs(n,kind,sev) for n in (("S_BRE","S_MAC") if kind=="tritan" else ("S_BRE","S_VIE","S_MAC"))]; return o
def confusable(view,obs):
    c=np.zeros(view.n,bool)
    if not view.pairs: return c
    P=np.array([(p[0],p[1]) for p in view.pairs]); typ=de00(view.medA[P[:,0]],view.medA[P[:,1]])
    sim=np.stack([de00(o(view.medA[P[:,0]]),o(view.medA[P[:,1]])) for o in obs]); keep=(typ>=M.PAIR_TYP)&(sim.min(0)<M.T_MAIN)
    c[P[keep].ravel()]=True; return c
fcr=[]; cv={}   # cv[(scene,kind,sev,variant)] = {obj: [colours per cam]}
for sc in SCENES:
  for kind in KINDS:
    for sev in SEVS:
      obs=obs_all(kind,sev)
      cams=[c for c in cells.cams_of(sc) if c in cells.avail(sc,kind,sev,"enhanced") and c in cells.avail(sc,kind,sev,"standard")]
      for cam in cams:
        E=cells.load(sc,kind,sev,"enhanced",cam); St=cells.load(sc,kind,sev,"standard",cam); view=M.View(E)
        assert np.allclose(np.nan_to_num(E.medA),np.nan_to_num(St.medA)),"A differs"
        conf=confusable(view,obs); vis=np.zeros(view.n,bool); vis[view.vis]=True
        for var,cell in (("standard",St),("enhanced",E),("identity",E)):
            D=E.medA if var=="identity" else cell.medD
            d=np.full(view.n,np.nan); ok=vis&~np.isnan(D[:,0]); d[ok]=de00(E.medA[ok],D[ok])
            for neg,tier in ((vis&~conf,"all"),(vis&~conf&E.tier1,"tier1")):
                n=int(neg.sum()); r=dict(scene=sc,cam=cam,kind=kind,sev=sev,method=var,subset=tier,n_neg=n,n_nan=int(np.isnan(d[neg]).sum()),n_vis=int(vis.sum()),n_conf=int((vis&conf).sum()))
                for t in TH: r[f"moved{t:g}"]=int((d[neg]>t).sum())
                r["mean_dE_neg"]=float(np.nanmean(d[neg])) if n else np.nan
                fcr.append(r)
            col=cv.setdefault((sc,kind,sev,var),{})
            for k in view.vis:
                if not np.isnan(D[k,0]): col.setdefault(int(k),[]).append((cam,D[k].copy(),E.names[k]))
F=pd.DataFrame(fcr); F.to_csv("fcr_cells.csv",index=False)
def cboot(per_scene):
    m=np.array(list(per_scene.values()),float); m=m[~np.isnan(m)]; n=len(m)
    if n==0: return np.nan,np.nan,np.nan,0
    bs=[m[rng.integers(0,n,n)].mean() for _ in range(B)]; return m.mean(),*np.percentile(bs,[2.5,97.5]),n
out=[]
strata={"all":KINDS,"protan+deutan":["protan","deutan"],"tritan":["tritan"]}
for var in ("identity","standard","enhanced"):
  for tier in ("all","tier1"):
    for st,ks in strata.items():
      for t in TH:
        x=F[(F.method==var)&(F.subset==tier)&F.kind.isin(ks)&(F.n_neg>0)].copy(); x["fcr"]=x[f"moved{t:g}"]/x.n_neg
        ps=x.groupby("scene").fcr.mean().to_dict(); m,lo,hi,ns=cboot(ps)
        out.append(dict(method=var,subset=tier,stratum=st,thr=t,FCR=m,lo=lo,hi=hi,n_scenes=ns,n_cells=len(x),neg_objs=int(x.n_neg.sum()),moved=int(x[f"moved{t:g}"].sum()),cells_excluded_0neg=int(((F.method==var)&(F.subset==tier)&F.kind.isin(ks)&(F.n_neg==0)).sum())))
R=pd.DataFrame(out); R.to_csv("fcr_summary.csv",index=False)
# CVC
cr=[]
for (sc,kind,sev,var),objs in cv.items():
    for k,l in objs.items():
        if len(l)<2: continue
        c=np.array([v for _,v,_ in l]); ii,jj=np.triu_indices(len(c),1)
        cr.append(dict(scene=sc,kind=kind,sev=sev,method=var,obj=l[0][2],n_cams=len(c),cvc=float(de00(c[ii],c[jj]).mean())))
C=pd.DataFrame(cr); C.to_csv("cvc_objects.csv",index=False)
Cw=C.pivot_table(index=["scene","kind","sev","obj"],columns="method",values="cvc").reset_index()
cs=[]
for st,ks in strata.items():
    y=Cw[Cw.kind.isin(ks)]
    for var in ("identity","standard","enhanced"):
        m,lo,hi,ns=cboot(y.groupby("scene")[var].mean().to_dict()); cs.append(dict(stratum=st,method=var,measure="CVC",mean=m,lo=lo,hi=hi,n_scenes=ns,n_obj_obs=int(y[var].notna().sum())))
        if var!="identity":
            m,lo,hi,ns=cboot((y[var]-y.identity).groupby(y.scene).mean().to_dict()); cs.append(dict(stratum=st,method=var,measure="CVC minus identity",mean=m,lo=lo,hi=hi,n_scenes=ns,n_obj_obs=int(y[var].notna().sum())))
pd.DataFrame(cs).to_csv("cvc_summary.csv",index=False)
print(R.to_string()); print(pd.DataFrame(cs).to_string())
print("cells",F[(F.method=='identity')&(F.subset=='all')].shape[0],"neg objs total (all cells)",int(F[(F.method=='identity')&(F.subset=='all')].n_neg.sum()),"conf",int(F[(F.method=='identity')&(F.subset=='all')].n_conf.sum()))
