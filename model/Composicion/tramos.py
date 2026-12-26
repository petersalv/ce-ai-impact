"""Calibración jerárquica de la composición por tamaño."""
import csv,gzip,collections
from pathlib import Path
import numpy as np
root=Path(__file__).parent
src=root/'fuentes'
more=src/'revision_20261217'
def sizes_ilo():
    d=collections.defaultdict(dict)
    keys={'AUT':('AT','BA:103'),'POL':('PL','BA:432'),'SVK':('SK','BA:398')}
    with gzip.open(src/'ilosize.gz','rt',encoding='utf-8-sig') as f:
        for r in csv.DictReader(f):
            k=r['ref_area']
            if k not in keys or r['sex']!='SEX_T' or r['time']<'2023' or r['source']!=keys[k][1] or r['obs_status'] or not r['obs_value']:continue
            if r['classif1'].startswith('OCU_SKILL_') and r['classif2'].startswith('EST_DETAILS_S'):
                d[keys[k][0],int(r['time'])][r['classif2'][13:],r['classif1'][10:]]=float(r['obs_value'])
    out=[]
    for year in (2024,2025):
        sets=[]
        for names in [['1','2-4','5-9'],['10-19','20-49']]:
            comp={}
            for (g,t),v in sorted(d.items()):
                if t>year:continue
                try:a=[[v[i,j] for j in ('L34','L2','L1')] for i in names]
                except KeyError:continue
                comp[g]=[t,a]
            assert len(comp)>=2, (names,comp)
            sets.append(comp)
        out.append(sets)
    return out
def validate(rows):
    test=[]
    for g,(t,a) in rows.items():
        a=np.array(a); a=a/a.sum()
        w=a.sum(axis=1,keepdims=True)
        col=a.sum(axis=0)
        ref=np.mean([np.array(b)/np.sum(b,axis=1,keepdims=True) for h,(_,b) in rows.items() if h!=g],axis=0)
        fit=ref*w
        for _ in range(100):
            fit*=col/fit.sum(axis=0)
            fit*=w/fit.sum(axis=1,keepdims=True)
        err=lambda x:float(50*np.abs(a-x).sum())
        test.append(dict(geo=g,year=t,flat=err(w*col),adjusted=err(fit)))
    return test
if __name__=='__main__':
    for yr in sizes_ilo():
        for rows in yr:print(validate(rows))

