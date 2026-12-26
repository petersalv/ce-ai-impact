"""Extrae las magnitudes observadas. No rellena observaciones confidenciales."""
from lectura import *
from descargar import files
from referencias import jobs,profiles
import json, csv, hashlib, collections
from functools import lru_cache
from tramos import sizes_ilo,validate,more
old=root.parent/'Datos y metodología Eurostat'
EU='EU27_2020'
class Table:
    def __init__(self,path):
        d=json.loads(path.read_bytes())
        self.ix={k:d['dimension'][k]['category']['index'] for k in d['id']}
        self.weights={}
        n=1
        for k in reversed(d['id']):
            self.weights[k]=n
            n*=len(self.ix[k])
        self.val=d['value'];self.flag=d.get('status',{})
        self.dt=d['updated'][:10]
        self.activity=next((k for k in self.ix if k.startswith('nace')),None)
    def get(self,g,c=None,**what):
        what['geo']=g
        if c:what[self.activity]=c
        try:i=str(sum(self.ix[k][v]*self.weights[k] for k,v in what.items()))
        except KeyError:return [None,'']
        return [self.val.get(i),self.flag.get(i,'')]
def join(pairs):
    return [sum(x for x,f in pairs) if all(x!=None for x,f in pairs) else None,''.join(sorted(set(''.join(f for x,f in pairs))))]
def vect(t,g,c=None,**kwargs):
    return [t.get(g,c,isco08='OC'+str(i),**kwargs) for i in range(1,10)]
def sbs(t,g,c,**kwargs):
    if (t.activity=='nace_r2_1' and c=='T') or (t.activity=='nace_r2' and c=='S'):
        return join([t.get(g,c+a,**kwargs) for a in ('95','96')])
    return t.get(g,c,**kwargs)
def annual(year):
    y=str(year)[2:]
    nam={}
    for r in csv.DictReader(open(old/('Empresas_'+str(year)+'.csv'),encoding='utf-8-sig'),delimiter=';'):
        if r['nivel']!='Total' and r['geo']==EU:nam[r['codigo']]=r['actividad']
        if r['ambito']!='Otros':countries[r['geo']]=r['territorio']
    assert len(countries)==28
    A=Table(src/('cruce24.json' if year==2024 else 'n26.json'))
    B=Table(src/('ocu'+y+'.json'))
    T=Table(src/('tam'+y+'.json'))
    N=Table(old/'fuentes'/('empresas'+str(year)+'.json'))
    E=Table(old/'fuentes'/('sbs'+y+'oc.json'))
    P=Table(more/f'propia{year}.json')
    W=Table(more/f'estado{year}.json')
    Bdem=Table(more/'demo2024.json') if year==2024 else None
    geos={}
    for g in countries:
        act={};size={};lfs={};totals={};small={};demo={}
        own=[vect(P,g,wstatus='SELF_NS'),vect(W,g,wstatus='EMP')]
        for c in nam:
            act[c]=[sbs(N,g,c),sbs(E,g,c)]
            if len(c)<=4:
                size[c]=[[join([sbs(T,g,c,indic_sbs=ind,size_emp=tt) for tt in cat]) for ind in ['ENT_NR','EMP_NR']] for cat in [['0-9'],['10-19','20-49'],['50-249'],['GE250']]]
                small[c]=[[sbs(T,g,c,indic_sbs=ind,size_emp=tt) for ind in ['ENT_NR','EMP_NR']] for tt in ['10-19','20-49']]
                if Bdem and c in Bdem.ix[Bdem.activity]:
                    demo[c]=[[Bdem.get(g,c,indic_sbs=ind,sizeclas=tt) for ind in ['ENT_NR','EMP_NR','SAL_NR']] for tt in ['0','1-4','5-9','GE10']]
            if len(c)==1:
                if year==2024:lfs[c]=vect(A,g,c);totals[c]=A.get(g,c,isco08='TOTAL')[0]
                else:
                    samples=[vect(A,g,c,time=t) for t in A.ix['time']]
                    tx=join([A.get(g,c,isco08='TOTAL',time=t) for t in A.ix['time']])[0]
                    totals[c]=round(tx/3,5) if tx!=None else None
                    lfs[c]=[]
                    for v in zip(*samples):
                        x,flag=join(list(v))
                        lfs[c].append([round(x/3,5) if x!=None else None,flag])
        sub={s:B.get(g,isco08='OC'+s) for s in profiles['sub']}
        first=next(iter(T.ix[T.activity]))
        econ=[join([T.get(g,first,indic_sbs='EMP_NR',size_emp=tt) for tt in cat])[0] for cat in [['0-9'],['10-19','20-49'],['50-249'],['GE250']]]
        geos[g]=dict(own=own,small=small,demo=demo,econ=econ,act=act,size=size,lfs=lfs,sub=sub,totals=totals)
    print(year,len(nam),len(geos),sum(1 for c in nam if len(c)==(5 if year==2024 else 4)))
    return dict(names=nam,geo=geos)
def ses():
    S=Table(src/'ses03.json')
    result={}
    for g in countries:
        result[g]=[]
        for cat in [['1-9'],['10-49'],['50-249'],['250-499','500-999','GE1000'],['250-499'],['500-999'],['GE1000']]:
            result[g].append([join(list(x))[0] for x in zip(*(vect(S,g,sizeclas=s) for s in cat))])
    return result
countries={}
years=[annual(y) for y in [2024,2025]]
ref=json.loads((root/'ref.json').read_bytes())
bridge={k:a[4] for k,a in ref['uk'][1].items() if k.isdigit()}
iloSizes=sizes_ilo()
tests=[[validate(rows) for rows in yr] for yr in iloSizes]
riskfile=root.parent/'Perfiles2027'/'escenarios.json'
risk=json.loads(riskfile.read_bytes())
assert risk['version']=='4.1' and len(risk['runs'][1]['by'])==436
score={k:[a['risk'],a['kind']] for k,a in risk['runs'][1]['by'].items() if a.get('risk') is not None}
assert len(score)==433
data=dict(score=score,iloSizes=iloSizes,bridge=bridge,countries=countries,years=years,ses=ses(),jobs=jobs,names=[profiles['profs'][j]['name'] for j in jobs],
    sub={k:v['name'] for k,v in profiles['sub'].items()},
    fam=[profiles['families'][str(i)]['name'] for i in range(1,10)],**ref)
def save(p,d):
    (root/p).write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'),allow_nan=False),encoding='utf8',newline='\n')
save('datos.json',data)
save('calibracion_familias.json',data['validation']['within'])
save('validacion_tramos.json',tests)
sha=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
used=['cruce24.json','n26.json','ocu24.json','ocu25.json','tam24.json','tam25.json','ses03.json','ilo2.gz','ilosize.gz','uk24.xlsx','uk26.xlsx','ons.xlsx','onsisco.xlsx','nace.xlsx']
sources={k:dict(url=files[k],sha256=sha(src/k)) for k in used}
for y in [24,25]:
    for k,i in [('sbs'+str(y)+'oc.json','EMP_NR'),('empresas20'+str(y)+'.json','ENT_NR')]:
        url='https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/sbs_ovw_act'+('n21' if y==25 else '')+'?indic_sbs='+i+'&time=20'+str(y)
        sources[k]=dict(url=url,sha256=sha(old/'fuentes'/k))
revision=json.loads((more/'revision.json').read_bytes())
for k in ['propia2024.json','estado2024.json','propia2025.json','estado2025.json','demo2024.json']:
    assert revision[k]['sha256']==sha(more/k)
    sources['revision_20261217/'+k]=revision[k]
for path in [riskfile,old/'Empresas_2024.csv',old/'Empresas_2025.csv',root.parent/'Perfiles2027'/'datos.json',root/'ref.json',root/'datos.json']:
    sources[path.relative_to(root.parent).as_posix()]=dict(sha256=sha(path))
save('procedencia.json',sources)
print('Cobertura SES en microempresas', [g for g,v in data['ses'].items() if all(x!=None for x in v[0])])
