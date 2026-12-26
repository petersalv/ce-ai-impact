"""Contraste temporal de la redistribución de familias dentro de cada división."""
import numpy as np
from collections import defaultdict

def contrast(raw,divs,jobs,tau):
    ix=np.array([int(k[0])-1 for k in jobs])
    def families(v):return np.bincount(ix,weights=v,minlength=9)
    def norm(a):return a/a.sum()
    def rake(x,w,total):
        a=np.maximum(x,1e-10)
        for _ in range(1200):
            a/=a.sum(1,keepdims=True)
            z=w@a
            if np.max(abs(z-total))<1e-9:return a
            a*=total/np.maximum(z,1e-30)
        raise ValueError('Sin convergencia temporal')
    groups=defaultdict(list)
    for k,v in raw[0][0].items():
        other=raw[1][0].get(k)
        parent=divs[0][0].get(k[:2])
        if other is None or min(v.sum(),other.sum())<1000 or parent is None or parent.sum()==0:continue
        parent=norm(families(parent))
        alpha=v.sum()/(v.sum()+tau)
        direct=norm(families(v))
        q=alpha*direct+(1-alpha)*parent
        base=(1-.55*alpha)*parent+.55*alpha*q
        groups[k[:2]].append((v.sum(),base,direct,alpha,norm(families(other))))
    result=[]
    for fold in [0,1]:
        scores={}
        for shrink in [0,.25,.5,.75,1]:
            sq=[];tv=[]
            for div,rows in groups.items():
                if int(div)%2!=fold or len(rows)<2:continue
                n,base,direct,alpha,obs=[np.array(a) for a in zip(*rows)]
                w=norm(n);b=(shrink*alpha)[:,None]
                est=rake(base*(1-b)+direct*b,w,w@base)
                sq.extend(np.sum((est-obs)**2,axis=1))
                tv.extend(.5*np.abs(est-obs).sum(axis=1))
            scores[shrink]=dict(n=len(sq),mse=float(np.mean(sq)),tv=float(np.mean(tv)))
        result.append(scores)
    best=min(result[0],key=lambda t:result[0][t]['mse'])
    print('Contraste en familias',best,result,flush=True)
    return dict(extra=best,train=result[0],validation=result[1])

