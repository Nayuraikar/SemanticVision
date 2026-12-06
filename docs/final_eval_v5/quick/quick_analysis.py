import json,glob,csv,os,numpy as np,pandas as pd
R='../../final_eval_v4/data/rescored/'
rng=np.random.default_rng(20270300)
rows=pd.concat([pd.DataFrame(json.load(open(f))) for f in sorted(glob.glob(R+'v33/rows/*.json'))])
rows['RHO']=rows[['R_M2','R_M3']].mean(axis=1)  # held-out for M1-optimised arms
def cboot(df,col,B=10000):
    m=df.groupby('scene')[col].mean().values; n=len(m)
    bs=[m[rng.integers(0,n,n)].mean() for _ in range(B)]
    return m.mean(),*np.percentile(bs,[2.5,97.5])
def w(name,df): df.to_csv(name,index=False); return name
# 1 negative controls: proxy only
g=rows.groupby('cond')[['tier1_changed','tier1_n','nat_rate','viol_nat','viol_cap']].mean().reset_index()
w('q1_tier1_proxy.csv',g)
print('Q1 tier1_changed nonzero conds:',g[g.tier1_changed>0].cond.tolist())
# 3 ablation
base=rows[rows.cond=='B1'].set_index(['scene','cam','kind','sev'])
out=[]
for c in ['B1']+[c for c in rows.cond.unique() if c=='B6' or c.startswith('B1_lam') or c.startswith('B1_A')]:
    x=rows[rows.cond==c].set_index(['scene','cam','kind','sev'])
    for kinds,lab in (('protan,deutan','PD'),('tritan','TRI')):
        ks=kinds.split(',')
        xs=x[x.index.get_level_values('kind').isin(ks)]; bs=base.loc[xs.index]
        for col in ['RHO','R_M1','kendall_sub','de_M1']:
            if col=='RHO': xs=xs.assign(RHO=xs[['R_M2','R_M3']].mean(axis=1)); bs=bs.assign(RHO=bs[['R_M2','R_M3']].mean(axis=1))
            d=(xs[col]-bs[col]).reset_index().assign(v=lambda t:t[col] if False else t[col])
            dd=pd.DataFrame({'scene':xs.reset_index().scene,'v':(xs[col].values-bs[col].values)})
            m,lo,hi=cboot(dd,'v'); mm=xs[col].mean()
            out.append(dict(arm=c,stratum=lab,metric=col,mean=mm,diff_vs_B1=m,lo=lo,hi=hi,n_cells=len(xs),n_scenes=xs.reset_index().scene.nunique()))
a=pd.DataFrame(out); w('q3_ablation.csv',a)
print('Q3 rows',len(a))
# 4 severity x kind: B1 and B6 by sev; scene cluster
o=[]
for c in ['B1','B6','KUHN08','MO10','C3']:
    x=rows[rows.cond==c]
    for k in ['protan','deutan','tritan']:
        for s in sorted(x.sev.unique()):
            y=x[(x.kind==k)&(x.sev==s)]
            if len(y)==0: continue
            m,lo,hi=cboot(y,'RHO'); m1,l1,h1=cboot(y,'R_M1')
            o.append(dict(cond=c,kind=k,sev=s,R_HO=m,lo=lo,hi=hi,R_M1=m1,lo1=l1,hi1=h1,n=len(y)))
w('q4_severity_rows.csv',pd.DataFrame(o))
n3=pd.read_csv(R+'v33_analysis/n3_ratios.csv'); n3['group']=np.where(n3.kind=='tritan','tritan','protan+deutan')
n3['pass_ratio_lo_ge_0.5']=n3.lo>=0.5; w('q4_transfer_ratios.csv',n3)
n3m=pd.read_csv(R+'v33_analysis/n3_matrix.csv'); n3m['group']=np.where(n3m.kind=='tritan','tritan','protan+deutan'); w('q4_matrix_copy.csv',n3m)
print(n3.groupby(['group','set']).ratio.agg(['mean','min','max']))
# 2 matched
m=pd.read_csv(R+'v33_analysis/n2_matched.csv'); w('q2_matched_copy.csv',m)
p=pd.read_csv(R+'v33_analysis/n2_points.csv')
rng_rows=[]
for (st,rg,ax),d in p.groupby(['stratum','regime','axis']):
    d=d.set_index('method')
    for me in ['B1','B3','B6','random']:
        pass
    pub=d.loc[[i for i in ['Kuhn08','M&O10'] if i in d.index]]
    for me in ['B3','B6','random']:
        if me in d.index:
            x=d.loc[me,'x']; lo,hi=pub.x.min(),pub.x.max()
            rng_rows.append(dict(stratum=st,regime=rg,axis=ax,method=me,x=x,rcc=d.loc[me,'rcc'],pub_x_min=lo,pub_x_max=hi,x_in_published_range=bool(lo<=x<=hi)))
rg=pd.DataFrame(rng_rows); w('q2_B3_B6_random_range.csv',rg)
print(rg[rg.stratum=='PD'][['axis','method','x','x_in_published_range']])
