# COPY of docs/final_eval_v5/quick3/quick3.py; ONLY change: float(s[k]) -> float(s.get(k,nan)) (RE.score omits kendall_sub for cells with <3 pair objects; original raised KeyError, DEVIATION E-D1)
"""QUICK3 collector (plan sha in QUICK3_PLAN.sha256). Re-runs frozen methods unchanged, call sequence copied from v3_3/code/run_v33.py job(); saves per-object colours.
usage (cwd quick3/, .venv python): quick3.py collect --scenes g28 [--workers 4] | quick3.py repro --scene g28 | analyze quick3_an.py"""
import sys, pathlib, json, pickle, argparse, importlib, numpy as np
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]  # HERE=docs/final_eval_ieee/code -> ROOT=repo
sys.path.insert(0, str(ROOT/"docs/final_eval_v4/code")); import fliploader; fliploader.install()
for p in ("docs/final_eval_v3/v3_3/code","docs/final_eval_v3/v3_2/code","docs/final_eval_v3/code"): sys.path.insert(0, str(ROOT/p))
import run_v33 as R33   # imports frozen helpers; its module-level code only sets paths
X=R33.X; cells=R33.cells; M=R33.M; RE=R33.RE; B=R33.B; eo=R33.eo; b1=R33.b1; Obs=R33.Obs; S=R33.S
DATA=HERE/"data"; KINDS=["protan","deutan","tritan"]; SEV=1.0
def conf_mask(view, kind, sev):
    obs=[Obs(n,kind,sev) for n in ("M1","M2","M3")]+[S.SimObs(n,kind,sev) for n in (("S_BRE","S_MAC") if kind=="tritan" else ("S_BRE","S_VIE","S_MAC"))]
    from colours import de00
    c=np.zeros(view.n,bool)
    if not view.pairs: return c
    P=np.array([(p[0],p[1]) for p in view.pairs]); typ=de00(view.medA[P[:,0]],view.medA[P[:,1]])
    sim=np.stack([de00(o(view.medA[P[:,0]]),o(view.medA[P[:,1]])) for o in obs]); keep=(typ>=M.PAIR_TYP)&(sim.min(0)<M.T_MAIN)
    c[P[keep].ravel()]=True; return c
def collect(a):
    scene,kind,sev=a; f=DATA/f"{scene}_{kind}{sev:g}.pkl"
    if f.exists(): return str(f),"cached"
    obs3=RE.tri(kind,sev); params=RE.load_best(); params["X6"]={"seed":X.SEED}; M1=Obs("M1",kind,sev)
    cams=[c for c in cells.cams_of(scene) if c in cells.avail(scene,kind,sev,"enhanced") and c in cells.avail(scene,kind,sev,"standard")]
    prev_v,pairs=None,None; out={}
    for cam in sorted(cams):
        outs={}
        for view,cond,medD,img,cues,t in RE.outputs(scene,cam,kind,sev,["C0","C2","C3","X1"]+R33.RAND,params): outs[cond]=(medD,img)
        Ecell=cells.load(scene,kind,sev,"enhanced",cam); view=M.View(Ecell); n=len(Ecell.names)
        def tm(name,fn): D=fn(); outs[name]=(D,M.recolour(view,np.where(np.isnan(D),view.medA,D)))
        tm("B1",lambda: b1.run(view,M1,R33.PB1))
        for nm in ("B3","B6"):
            mod=importlib.import_module(f"methods.{nm.lower()}"); tm(nm,lambda mod=mod,nm=nm: mod.run(view,M1,params[nm]))
        Dk,info=B.kuhn08(view.medA,view.vis,kind,True); outs["KUHN08"]=(Dk,M.recolour(view,Dk))
        img,prev_v,pairs=B.mo10(view.A,kind,prev_v,X.SEED,pairs); outs["MO10"]=(eo.medians(img,Ecell.ids,n)[0],img)
        r=B.dalt_er(view.A,kind,sev)
        if r is not None: outs["DALT_ER"]=(eo.medians(r,Ecell.ids,n)[0],r)
        cell=dict(names=list(Ecell.names),medA=view.medA.copy(),vis=np.asarray(view.vis),tier1=np.asarray(view.tier1),conf=conf_mask(view,kind,sev),medD={},score={})
        for cond,(D,img) in outs.items():
            D=np.where(np.isnan(D),view.medA,D); cell["medD"][cond]=D
            t1="de1" if cond in ("C2","C3","DALT_ER","MO10") else "exact"
            s=RE.score(view,D,img,obs3,None,cond,0.0,False,t1mode=t1); cell["score"][cond]={k:float(s.get(k,float('nan'))) for k in ("R_M2","R_M3","kendall_sub")}
        out[cam]=cell
    pickle.dump(out,open(f,"wb")); return str(f),f"ok {len(cams)} cams"
if __name__=="__main__":
    ap=argparse.ArgumentParser(); ap.add_argument("--scenes",required=True); ap.add_argument("--workers",type=int,default=4); a=ap.parse_args()
    jobs=[(s,k,SEV) for s in a.scenes.split(",") for k in KINDS]
    from multiprocessing import Pool
    with Pool(a.workers) as p:
        for r in p.imap_unordered(collect,jobs): print(r,flush=True)
