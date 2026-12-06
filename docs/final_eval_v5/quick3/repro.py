import pickle,json,numpy as np,pathlib,sys
R=pathlib.Path('../../final_eval_v4/data/rescored/v33/rows'); sc=sys.argv[1]; mx=0; n=0; bad=[]; conds=set()
for kind in ("protan","deutan","tritan"):
    st=json.load(open(R/f"conf33__{sc}_{kind}1.json")); d=pickle.load(open(f"data/{sc}_{kind}1.pkl","rb"))
    for cam,cell in d.items():
        for cond,s in cell["score"].items():
            rows=[r for r in st if r.get("cam")==cam and r.get("cond")==cond]
            if not rows: continue
            r=rows[0]; conds.add(cond)
            for a,b in ((np.mean([s["R_M2"],s["R_M3"]]),np.mean([r["R_M2"],r["R_M3"]])),(s["kendall_sub"],r["kendall_sub"])):
                if np.isnan(a) and (b is None or np.isnan(b)): continue
                df=abs(a-b); n+=1; mx=max(mx,df)
                if df>1e-3: bad.append((kind,cam,cond,a,b))
import collections; print("compared",n,"max|diff|",mx,"fails",len(bad),dict(collections.Counter(b[2] for b in bad)))
