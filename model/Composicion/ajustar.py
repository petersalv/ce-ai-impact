"""Ajusta las ocupaciones de cada país a los asalariados publicados por Eurostat.

El motor reparte cada sección entre ocupaciones de cuatro dígitos con un patrón británico. Aquí se
calcula, para cada país, el factor de cada subgrupo CIUO (dos dígitos) que hace que el total de su
economía coincida con Eurostat, sin alterar los nueve grandes grupos de cada sección. Los ocupados se
pasan a asalariados con el cociente de la OIT. Los factores se guardan en datos.json, clave adjust.
Orden: referencias.py, preparar.py, extraer_asalariados.py, semilla.cjs, ajustar.py.
"""
import collections,csv,hashlib,json
from pathlib import Path
import numpy as np
root=Path(__file__).parent
src=root/'fuentes'
EU='EU27_2020'
D=json.loads((root/'datos.json').read_bytes())
seed=json.loads((root/'semilla.json').read_bytes())
G=[g for g in D['countries'] if g!=EU]
SUB=sorted(D['sub'])
nj=len(D['jobs'])
jobs=D['jobs']+[f'{i}xx' for i in range(1,10)]
fam=np.array([int(j[0])-1 for j in jobs]);sub=np.array([j[:2] for j in jobs]);known=np.arange(len(jobs))<nj
# Secciones fuera de SBS: divisiones que las describen en las tablas de ONS.
OUTSIDE=[{'A':['01','02','03'],'O':['84'],'T':['97','98'],'U':['99']},{'A':['01','02','03'],'P':['84'],'U':['97','98'],'V':['99']}]
# Sección ISIC 4 (la única que publica la OIT) de cada sección NACE 2.1.
ISIC=[{},{'J':'J','K':'J','L':'K','M':'L','N':'M','O':'N','P':'O','Q':'P','R':'Q','S':'R','T':'S','U':'T','V':'U'}]
OTHER=['S','T']
norm=lambda a:a/a.sum() if a.sum() else a

class Table:
    def __init__(self,name):
        d=json.loads((src/name).read_bytes());self.v=d['value'];self.id=d['id'];self.size=d['size']
        self.ix={k:d['dimension'][k]['category']['index'] for k in d['id']}
    def get(self,**w):
        i=0
        for k,n in zip(self.id,self.size):i=i*n+(self.ix[k][w[k]] if k in w else 0)
        return self.v.get(str(i))
def period(y):
    """Media de trimestres en la vista 2025, igual que preparar.py."""
    if not y:
        t=Table('cruce24.json');return lambda g,s,o:t.get(geo=g,nace_r2=s,isco08=o)
    t=Table('n26.json')
    def value(g,s,o):
        q=[t.get(geo=g,nace_r2_1=s,isco08=o,time=k) for k in t.ix['time']]
        return round(sum(q)/len(q),5) if None not in q else None
    return value

def ilo():
    """Cociente asalariados / ocupados por subgrupo y por sección y gran grupo. Año 2024."""
    v=collections.defaultdict(dict)
    with (src/'ilo_asalariados.csv').open(encoding='utf8') as f:
        for r in csv.DictReader(f,delimiter=';'):v[r['serie'][:-5],r['periodo']][r['geo'],r['seccion_isic4'],r['ciuo']]=float(r['miles'])
    for s in ('EES_TEES_SEX_OC2','EMP_TEMP_SEX_OC2'):v[s,'2024'].update({k:x for k,x in v[s,'2023'].items() if k[0]=='SK'})
    e2,o2=v['EES_TEES_SEX_OC2','2024'],v['EMP_TEMP_SEX_OC2','2024']
    e3,o3=v['EES_TEES_ECO_OCU','2024'],v['EMP_TEMP_ECO_OCU','2024']
    def pool(e,o,s,k,default):
        both=[g for g in G if (g,s,k) in e and (g,s,k) in o]
        base=sum(o[g,s,k] for g in both)
        return sum(e[g,s,k] for g in both)/base if base else default
    def ratio(e,o,default):
        cache={}
        def value(g,s,k):
            a,b=e.get((g,s,k)),o.get((g,s,k))
            if a is None or not b:
                if (s,k) not in cache:cache[s,k]=pool(e,o,s,k,default)
                return min(1,cache[s,k]),False
            return min(1,a/b),True
        return value
    return ratio(e2,o2,0),ratio(e3,o3,.9)

def margin(value,g,s):
    """Nueve grandes grupos de una sección y total de ocupados (miles). Huecos con el patrón de la UE."""
    row=lambda k:np.array([np.nan if (x:=value(k,s,f'OC{i}')) is None else x for i in range(1,10)],float)
    europe=norm(np.nan_to_num(row(EU)));own=row(g);total=value(g,s,'TOTAL')
    missing=np.isnan(own);own=np.nan_to_num(own);available=own.sum()
    if total is None or available<=0:return europe,total or 0
    own=own+norm(np.where(missing,europe,0))*max(0,total-available)
    w=min(1,available/max(1,total))
    return (1-w)*europe+w*norm(own),total

def subgroups(y,g,ratio):
    """Asalariados de cada subgrupo dentro de su gran grupo. Huecos con el patrón de la UE."""
    local,europe=D['years'][y]['geo'][g]['sub'],D['years'][y]['geo'][EU]['sub'];out={}
    for f in '123456789':
        ks=[k for k in SUB if k[0]==f];v=[local[k][0] for k in ks];e=[europe[k][0] or 0 for k in ks]
        seen=sum(x or 0 for x in v);base=sum(b for a,b in zip(v,e) if a is not None)
        scale=seen/base if seen and base else 1
        p=norm(np.array([x if x is not None else b*scale for x,b in zip(v,e)],float))
        out.update(zip(ks,norm(p*[ratio(g,'',k)[0] for k in ks])))
    return out

def outside(uk,divisions,p):
    v=np.zeros(len(jobs))
    for d in divisions:
        if 'D'+d in uk:
            for i,n in uk['D'+d][0]:v[i]+=n
    x=np.zeros(len(jobs))
    for f in range(9):
        k=fam==f;t=v[k].sum()
        if t:x[k]=v[k]/t*p[f]
        else:x[nj+f]=p[f]
    return x

def calibrate(y,g,r2,r3,value):
    covered=list(seed[y][g]);uk=D['uk'][y];rows=[];names=[];major={}
    for s in sorted(covered+list(OUTSIDE[y])):
        p,total=margin(value,g,s)
        e=p*[r3(g,ISIC[y].get(s,s),str(f))[0] for f in range(1,10)]
        # Sin total publicado la sección conserva el patrón de la UE y no pesa en el ajuste.
        p,total=norm(e),max(e.sum()*total,1e-6)
        if s not in covered:rows.append(outside(uk,OUTSIDE[y][s],p)*total);names.append(s);continue
        base=np.array(seed[y][g][s]);x=np.zeros(len(jobs));major[s]=p
        for f in range(9):
            k=fam==f;t=base[k].sum()
            if t>0:x[k]=base[k]/t*p[f]
            else:x[nj+f]=p[f]
        if s==OTHER[y]:
            # SBS solo cubre las divisiones 95 y 96. El resto son asociaciones (94).
            people=(D['years'][y]['geo'][g]['act'][s][1][0] or 0)/1000
            part=min(total,people) if people else total/2
            rows.append(outside(uk,['94'],p)*(total-part));names.append('94');total=part
        rows.append(x*total);names.append(s)
    X=np.array(rows);target=subgroups(y,g,r2);factor={k:1. for k in SUB};worst=0
    for f in range(9):
        K=np.flatnonzero((fam==f)&known);ks=[k for k in SUB if k[0]==str(f+1)]
        M=X[:,K];r=M.sum(1);total=r.sum()
        if total<=0:continue
        where={k:sub[K]==k for k in ks};start={k:M[:,where[k]].sum() for k in ks}
        want=norm(np.array([target[k] if start[k]>0 else 0 for k in ks]))*total
        for _ in range(20000):
            have=np.array([M[:,where[k]].sum() for k in ks]);error=np.abs(have-want).max()/total
            if error<1e-11:break
            for k,a,b in zip(ks,have,want):
                if a>0:M[:,where[k]]*=b/a;factor[k]*=b/a
            t=M.sum(1);M*=np.where(t>0,r/np.where(t>0,t,1),0)[:,None]
        else:raise RuntimeError(f'Sin converger {g} {f+1} {error}')
        # Factor 1 = patrón británico medio del gran grupo.
        mean=sum(factor[k]*start[k] for k in ks)/total
        for k in ks:factor[k]/=mean
        X[:,K]=M;worst=max(worst,error)
    return dict(factor=factor,major={s:list(p) for s,p in major.items()}),{s:norm(x) for s,x in zip(names,X) if s in major},worst

def weights(y):
    """Asalariados SBS por sección para la media de la UE. En 2025, ocupados."""
    if y:return {(g,s):D['years'][1]['geo'][g]['act'][s][1][0] or 0 for g in G for s in seed[1][g]}
    d=json.loads((root.parent/'Fiscal/fuentes/sal2024.json').read_bytes());t=Table.__new__(Table)
    t.v,t.id,t.size=d['value'],d['id'],d['size'];t.ix={k:d['dimension'][k]['category']['index'] for k in d['id']}
    def get(g,s):
        if s=='S':a=[t.get(geo=g,nace_r2=k) for k in ('S95','S96')];return sum(a) if None not in a else 0
        return t.get(geo=g,nace_r2=s) or 0
    return {(g,s):get(g,s) for g in G for s in seed[0][g]}

def main():
    r2,r3=ilo();result=[];check=[]
    for y in (0,1):
        value=period(y);ad={};shares={}
        for g in G:ad[g],shares[g],error=calibrate(y,g,r2,r3,value);check.append(error)
        n=weights(y);europe={}
        for s in shares[G[0]]:
            t=sum(n[g,s]*shares[g][s] for g in G)/sum(n[g,s] for g in G)
            europe[s]=[[int(i),float(t[i])] for i in np.flatnonzero(t>1e-15)]
        ad[EU]=dict(shares=europe);result.append(ad)
        if not y:
            selected=[i for i,k in enumerate(D['jobs']) if k in D['score'] and D['score'][k][0]>.6]
            total=sum(n[g,s]*shares[g][s][selected].sum() for g in G for s in shares[g])
            print('UE 2024',round(total,3),'de',sum(n.values()),round(100*total/sum(n.values()),6),'%')
    own=sum(r3(g,s,str(f))[1] for g in G for s in 'ABCDEFGHIJKLMNOPQRSTU' for f in range(1,10))
    print('Error máximo por subgrupo',max(check),'· celdas con cociente propio',own,'de',27*21*9)
    D['adjust']=result
    (root/'datos.json').write_text(json.dumps(D,ensure_ascii=False,separators=(',',':'),allow_nan=False),encoding='utf8',newline='\n')
    # La huella de datos.json cambia al incorporar los factores.
    path=root/'procedencia.json';p=json.loads(path.read_bytes());sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
    p['Composicion/datos.json']=dict(sha256=sha(root/'datos.json'))
    p['ilo_asalariados.csv']=dict(url='https://ilostat.ilo.org/data/bulk/',sha256=sha(src/'ilo_asalariados.csv'))
    path.write_text(json.dumps(p,ensure_ascii=False,separators=(',',':'),allow_nan=False),encoding='utf8',newline='\n')
if __name__=='__main__':main()
