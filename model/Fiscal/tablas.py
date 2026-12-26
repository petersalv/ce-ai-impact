import json
from pathlib import Path
src=Path(__file__).parent/'fuentes'
class T:
 def __init__(self,k):
    d=json.loads((src/k).read_bytes())
    self.v=d['value'];self.dt=d['updated'];self.f=d.get('status',{})
    self.ix={k:d['dimension'][k]['category']['index'] for k in d['id']}
    self.s=d['size']
 def get(self,g,**kw):
    kw['geo']=g
    p=0
    for (k,v),n in zip(self.ix.items(),self.s):
        if k not in kw:
            assert n==1,k
            p*=n
        else:
            if kw[k] not in v:return None
            p=p*n+v[kw[k]]
    return self.v.get(str(p))
net=T('net.json')
w=T('cuña.json')
ses=T('ses.json')
sal=T('sal2024.json')
R=src.parents[1]
D=json.loads((R/'Composicion'/'datos.json').read_bytes())
countries={k:v for k,v in D['countries'].items() if k!='EU27_2020'}
def fiscal(g,n):
 return [net.get(g,estruct=k,ecase='P1_NCH_AW'+str(n)) for k in ['TOTAL','GRS','TAX','SOC','NET','FAM']]
def s(g,k):
 return ses.get(g,indic_se='ERN',isco08=k,sizeclas='GE10',unit='EUR')
def x(t,g,c):
 if c=='S':
    v=[x(t,g,i) for i in ['S95','S96']]
    return sum(v) if None not in v else None
 return t.get(g,nace_r2=c)

